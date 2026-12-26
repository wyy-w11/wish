// 安全认证（scrypt 密码加盐哈希 + HS256 JWT）、163/QQ SMTP 与 Resend/Brevo 专业发信、Supabase Storage 拍照上传、新家庭分龄冷启动模板
const crypto = require('crypto');
const dns = require('dns').promises;
const nodemailer = require('nodemailer');

const JWT_SECRET = process.env.JWT_SECRET || 'starwish-bank-jwt-secret-key-2026-zstu';
const JWT_TTL_SECONDS = 7 * 24 * 3600; // 7 天有效期

const SUPABASE_URL = (process.env.SUPABASE_URL || 'https://aondxrbpfntcmxkqqqvv.supabase.co').replace(/\/$/, '');
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFvbmR4cmJwZm50Y214a3FxcXZ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc5NDY5MDMsImV4cCI6MjExMzUyMjkwM30.FBNpeskVd1UkLKgkYh6FaWnlnpRqgAnc7s0bwmt5u4U';
const STORAGE_BUCKET = 'starwish-uploads';

// ---------- 1. scrypt 密码加盐哈希 ----------
function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plain), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(plain, stored) {
  if (!stored) return { ok: false, needsUpgrade: false };
  const s = String(stored);
  if (s.startsWith('scrypt$')) {
    const parts = s.split('$');
    if (parts.length !== 3) return { ok: false, needsUpgrade: false };
    const [, salt, hex] = parts;
    const derived = crypto.scryptSync(String(plain), salt, 64);
    const expected = Buffer.from(hex, 'hex');
    if (derived.length !== expected.length) return { ok: false, needsUpgrade: false };
    return { ok: crypto.timingSafeEqual(derived, expected), needsUpgrade: false };
  }
  // 兼容历史明文演示账号，登录成功后由服务端静默升级为 scrypt 哈希
  return { ok: String(plain) === s, needsUpgrade: true };
}

// ---------- 2. 标准 HS256 JWT 签发与校验 ----------
function b64url(input) {
  return Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}
function unb64url(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  return Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64').toString('utf8');
}

function signJwt(payload) {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ ...payload, iat: nowSec, exp: nowSec + JWT_TTL_SECONDS }));
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64')
    .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${header}.${body}.${sig}`;
}

function verifyJwt(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64')
    .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(unb64url(body));
    if (data.exp && Math.floor(Date.now() / 1000) > data.exp) return null;
    return data;
  } catch (_) {
    return null;
  }
}

// ---------- 3. 专业发信服务（优先 163/QQ SMTP，其次 Resend / Brevo，未配置时自动走沙盒模式） ----------
function getSmtpConfig() {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const host = (process.env.SMTP_HOST || 'smtp.163.com').trim();
  const port = Number(process.env.SMTP_PORT || 465);
  return { user, pass, host, port, ready: Boolean(user && pass) };
}

function isSmtpReady() {
  return getSmtpConfig().ready;
}

async function getSmtpTransporter() {
  const cfg = getSmtpConfig();
  if (!cfg.ready) return null;
  // 使用系统 dns.lookup 解析 IPv4 并保留 TLS servername，兼容本机代理/TUN 与云端 Linux 环境
  let targetHost = cfg.host;
  try {
    const resolved = await dns.lookup(cfg.host, { family: 4 });
    if (resolved && resolved.address) targetHost = resolved.address;
  } catch (_) {}
  const transporter = nodemailer.createTransport({
    host: targetHost,
    port: cfg.port,
    secure: cfg.port === 465,
    tls: { servername: cfg.host },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    auth: { user: cfg.user, pass: cfg.pass },
  });
  return { transporter, cfg };
}

async function sendEmail({ to, subject, html, text }) {
  const smtp = await getSmtpTransporter();
  if (smtp) {
    try {
      await smtp.transporter.sendMail({
        from: `"星愿积分屋 StarWish Bank" <${smtp.cfg.user}>`,
        to,
        subject,
        text,
        html,
      });
      return { delivered: true, provider: smtp.cfg.host };
    } catch (e) {
      console.error('[mail][smtp] 发送失败:', e.message);
      throw new Error(`邮箱发信失败：${e.message}`);
    }
  }

  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  const brevoKey = (process.env.BREVO_API_KEY || '').trim();
  const fromEmail = process.env.MAIL_FROM || 'StarWish Bank <onboarding@resend.dev>';

  if (resendKey) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: fromEmail, to: [to], subject, html, text }),
    });
    if (!r.ok) {
      const errText = await r.text();
      console.error('[mail][resend] 发送失败:', errText);
      return { delivered: false, provider: 'resend', error: errText };
    }
    return { delivered: true, provider: 'resend' };
  }

  if (brevoKey) {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': brevoKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender: { name: '星愿积分屋 StarWish Bank', email: process.env.BREVO_SENDER || 'noreply@starwish.app' },
        to: [{ email: to }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
    });
    if (!r.ok) {
      const errText = await r.text();
      console.error('[mail][brevo] 发送失败:', errText);
      return { delivered: false, provider: 'brevo', error: errText };
    }
    return { delivered: true, provider: 'Brevo' };
  }

  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();
  if (smtpUser && smtpPass) {
    try {
      const nodemailer = require('nodemailer');
      const smtpHost = (process.env.SMTP_HOST || 'smtp.163.com').trim();
      const smtpPort = Number(process.env.SMTP_PORT || 465);
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({
        from: `"星愿积分屋 StarWish Bank" <${smtpUser}>`,
        to,
        subject,
        text,
        html,
      });
      return { delivered: true, provider: `SMTP (${smtpHost})` };
    } catch (err) {
      console.error('[mail][smtp] 发送失败:', err.message);
      return { delivered: false, provider: 'smtp', error: err.message };
    }
  }

  console.log(`[mail][sandbox] 收件人=${to} | 主题=${subject} | 内容=${text}`);
  return { delivered: false, provider: 'sandbox' };
}

// ---------- 4. Supabase Storage 真实图片上传 ----------
async function uploadImageToStorage(dataUrl, folder = 'checkins') {
  const m = String(dataUrl || '').match(/^data:(image\/(jpeg|jpg|png|webp|gif));base64,(.+)$/i);
  if (!m) throw new Error('图片格式无效，请上传 JPG / PNG / WebP / GIF 格式图片');
  const mime = m[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : m[1].toLowerCase();
  const ext = mime.split('/')[1] === 'jpeg' ? 'jpg' : mime.split('/')[1];
  const buf = Buffer.from(m[3], 'base64');
  if (buf.length > 4 * 1024 * 1024) throw new Error('图片大小不能超过 4MB');

  const safeFolder = String(folder).replace(/[^a-z0-9_-]/gi, '') || 'misc';
  const fileName = `${safeFolder}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const uploadUrl = `${SUPABASE_URL}/storage/v1/object/${STORAGE_BUCKET}/${fileName}`;

  const r = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': mime,
      'x-upsert': 'true',
    },
    body: buf,
  });
  if (!r.ok) {
    const txt = await r.text();
    throw new Error(`云端图床上传失败 (${r.status}): ${txt.slice(0, 120)}`);
  }
  return `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/${fileName}`;
}

// ---------- 5. 新家庭冷启动分龄模板库 ----------
const AGE_TEMPLATES = {
  kindergarten: {
    id: 'kindergarten',
    name: '幼儿园启蒙版（3~6 岁）',
    icon: '🧸',
    desc: '聚焦生活自理、礼貌习惯与睡前故事，任务轻松有趣，免审阈值 ≤ 5 分',
    autoApproveThreshold: 5,
    tasks: [
      ['自己穿衣洗漱', '早睡早起', 4, '🪥', '早上自己刷牙洗脸穿衣服'],
      ['睡前收拾好玩具', '家务劳动', 5, '🧸', '玩完积木和绘本放回原位'],
      ['听绘本故事 15 分钟', '学习习惯', 5, '📖', '和爸爸妈妈一起亲子阅读'],
      ['光盘不挑食', '运动健康', 4, '🍚', '认真吃完蔬菜和主食'],
      ['户外散步玩耍 30 分钟', '运动健康', 6, '🛝', '去公园滑滑梯或骑平衡车'],
      ['21:00 前乖乖上床', '早睡早起', 5, '🌙', '按时熄灯讲晚安'],
    ],
    gifts: [
      ['贴纸绘本一本', 'toy', 40, '🎨', '', '挑选一本喜欢的趣味贴纸书', 10, 0],
      ['公园喂鸽子/坐旋转木马', 'privilege', 60, '🎠', '', '周末去公园玩最喜欢的项目', 20, 0],
      ['乐高大颗粒积木盒', 'toy', 150, '🧱', '/gifts/lego.jpg', '头号大心愿：创意大颗粒积木！', 3, 1],
      ['睡前故事加讲 2 个', 'privilege', 30, '📚', '', '爸爸妈妈多讲两个最爱的故事', 99, 0],
    ],
    coops: [
      ['和妈妈一起搭一座积木城堡', '亲子协力拼搭创意城堡', '🏰', 8, 16, '妈妈'],
      ['和爸爸去公园骑平衡车', '户外快乐运动 20 分钟', '🚲', 8, 16, '爸爸'],
    ],
  },
  lower_primary: {
    id: 'lower_primary',
    name: '小学低年级版（6~9 岁）',
    icon: '📚',
    desc: '培养作业专注、家务分担与阅读跳绳习惯，免审阈值 ≤ 6 分（人气推荐）',
    autoApproveThreshold: 6,
    tasks: [
      ['按时完成家庭作业', '学习习惯', 10, '📚', '放学后自觉完成作业，字迹工整'],
      ['课外阅读 25 分钟', '学习习惯', 8, '📖', '阅读课外书并分享一个有趣情节'],
      ['整理自己的书包和书桌', '家务劳动', 6, '🎒', '睡前备齐明天课本文具'],
      ['饭后帮忙摆碗筷/擦桌', '家务劳动', 5, '🍽️', '主动分担家庭小家务'],
      ['跳绳 300 下', '运动健康', 8, '🤸', '分组完成 300 下跳绳锻炼'],
      ['21:30 前上床睡觉', '早睡早起', 5, '🌙', '按时作息不赖床'],
    ],
    gifts: [
      ['免做一次家务卡', 'privilege', 80, '🎫', '', '可抵消任意一次家务任务', 99, 0],
      ['科幻绘本套装', 'toy', 150, '📚', '/gifts/books.jpg', '精装科普绘本套装', 5, 0],
      ['乐高星际战舰', 'toy', 300, '🚀', '/gifts/lego.jpg', '头号大心愿：1200+ 颗粒星际战舰！', 3, 1],
      ['周末挑选一部家庭电影', 'privilege', 100, '🎬', '', '全家一起看你挑的大片', 20, 0],
    ],
    coops: [
      ['和爸爸一起户外慢跑 20 分钟', '亲子结伴运动打卡', '🏃', 10, 20, '爸爸'],
      ['和妈妈一起做一顿暖心晚饭', '帮忙洗菜摆碗筷体验下厨', '🍳', 12, 24, '妈妈'],
    ],
  },
  upper_primary: {
    id: 'upper_primary',
    name: '小学高年级版（9~12 岁）',
    icon: '🚀',
    desc: '强化错题复盘、深度自律、独立家务与财商储蓄，免审阈值 ≤ 8 分',
    autoApproveThreshold: 8,
    tasks: [
      ['完成作业并自主订正错题', '学习习惯', 12, '📝', '不仅做完作业，还整理 3 道错题本'],
      ['自主预习与深度阅读 40 分钟', '学习习惯', 10, '📖', '阅读科普/文学书并写 50 字摘抄'],
      ['独立完成房间深度整理', '家务劳动', 8, '🧹', '叠被子、整理衣物书架与倒垃圾'],
      ['学做一道家常菜/洗碗', '家务劳动', 10, '🍳', '独立动手帮家里做饭或洗碗'],
      ['户外跑步/球类运动 40 分钟', '运动健康', 10, '⚽', '保持充沛体能与视力保护'],
      ['22:00 前放下电子设备休息', '早睡早起', 6, '🌙', '自觉远离手机平板按时休息'],
    ],
    gifts: [
      ['周末自由支配 2 小时', 'privilege', 120, '🎮', '', '自由安排游戏、手工或看动漫', 50, 0],
      ['遥控越野赛车', 'toy', 260, '🏎️', '/gifts/rc_car.jpg', '四驱高速遥控越野车', 4, 0],
      ['入门级天文望远镜', 'toy', 450, '🔭', '/gifts/telescope.jpg', '头号心愿：探索月球环形山！', 2, 1],
      ['家庭一日研学/游乐园之旅', 'privilege', 500, '🎡', '', '全家出游打卡科技馆或游乐园', 5, 0],
    ],
    coops: [
      ['全家 30 分钟无手机桌游夜', '下棋、拼图或头脑风暴', '🎲', 15, 30, '爸爸或妈妈'],
      ['教爷爷奶奶学一个手机新功能', '耐心陪伴长辈跨越数字鸿沟', '📱', 12, 24, '爷爷或奶奶'],
    ],
  },
};

module.exports = {
  hashPassword,
  verifyPassword,
  signJwt,
  verifyJwt,
  sendEmail,
  isSmtpReady,
  uploadImageToStorage,
  AGE_TEMPLATES,
  SUPABASE_URL,
  STORAGE_BUCKET,
};
