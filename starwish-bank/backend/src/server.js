// 星愿积分屋 后端 API 服务（支持 Supabase PostgreSQL 云端数据库与本地 SQLite 自动回退，生产环境同时托管前端页面）
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const db = require('./db');
const sec = require('./security');

const PORT = Number(process.env.PORT || 3001);
const CATEGORIES = ['学习习惯', '家务劳动', '运动健康', '早睡早起'];
const CHILD_ID = 2;
const ROLE_AVATARS = {
  admin: '🧑‍💼',
  child: '👦',
  parent: '👩',
  grandparent: '👵',
  friend: '👧',
};

const app = express();
app.use(cors());
app.use(express.json({ limit: '6mb' }));

// ---------- 工具函数 ----------
class HttpError extends Error {
  constructor(status, message, extra) { super(message); this.status = status; this.extra = extra; }
}
const wrap = (fn) => async (req, res, next) => {
  try {
    const r = await fn(req, res, next);
    if (r !== undefined) res.json(r);
  } catch (e) {
    next(e);
  }
};
const USER_FIELDS = 'id, uid_code, username, name, role, avatar, bio, email, family_id, relation, is_family_admin, senior_mode, show_buildings';
async function getUser(id) {
  return db.get(`SELECT ${USER_FIELDS} FROM users WHERE id = ?`, [Number(id)]);
}
function extractAuthUserId(req) {
  const authHeader = req && req.header ? req.header('authorization') : null;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const payload = sec.verifyJwt(authHeader.slice(7).trim());
    if (!payload || !payload.uid) throw new HttpError(401, '登录凭证无效或已过期，请重新登录');
    return Number(payload.uid);
  }
  const legacyId = req && req.header ? req.header('x-user-id') : null;
  return legacyId ? Number(legacyId) : null;
}
async function resolveFamilyId(req) {
  const uid = extractAuthUserId(req);
  if (!uid) return 1;
  const u = await getUser(uid);
  return u && u.family_id ? Number(u.family_id) : 1;
}
async function resolveChildId(req) {
  const uid = extractAuthUserId(req);
  if (!uid) return CHILD_ID;
  const u = await getUser(uid);
  if (!u) return CHILD_ID;
  if (u.role === 'child') return Number(u.id);
  const famId = u.family_id ? Number(u.family_id) : 1;
  const reqChildId = req && req.header ? Number(req.header('x-child-id') || 0) : 0;
  if (reqChildId > 0) {
    const target = await db.get(`SELECT id FROM users WHERE id = ? AND family_id = ? AND role = 'child'`, [reqChildId, famId]);
    if (target) return Number(target.id);
  }
  const famChild = await db.get(`SELECT id FROM users WHERE family_id = ? AND role = 'child' ORDER BY id LIMIT 1`, [famId]);
  if (famChild) return Number(famChild.id);
  return CHILD_ID;
}
function roleLabel(r) {
  return { admin: '管理员', child: '孩子', parent: '父母', grandparent: '爷爷奶奶', friend: '小伙伴' }[r] || r;
}
function isAdminUser(u) {
  return Boolean(u && (u.role === 'admin' || Number(u.is_family_admin) === 1));
}
async function actor(req, ...roles) {
  const id = extractAuthUserId(req);
  if (!id) throw new HttpError(401, '请先登录账号');
  const u = await getUser(id);
  if (!u) throw new HttpError(401, '用户不存在，请重新登录');
  if (roles.length) {
    const allowed = roles.includes(u.role) || (roles.includes('admin') && isAdminUser(u));
    if (!allowed) throw new HttpError(403, `当前身份（${u.name} / ${roleLabel(u.role)}）无权执行此操作`);
  }
  return u;
}
async function audit(u, action, type, detail = '') {
  await db.run(
    'INSERT INTO audit_logs (actor_id, actor_name, actor_role, action, type, detail, created_at) VALUES (?,?,?,?,?,?,?)',
    [u.id, u.name, u.role, action, type, detail, db.now()]
  );
}
async function setting(key, def, familyId = 1) {
  const fr = await db.get('SELECT value FROM family_settings WHERE family_id = ? AND key = ?', [Number(familyId || 1), key]);
  if (fr) return fr.value;
  const r = await db.get('SELECT value FROM settings WHERE key = ?', [key]);
  return r ? r.value : def;
}
function intIn(v, name, min, max) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new HttpError(400, `${name} 必须是 ${min}~${max} 之间的整数`);
  return n;
}
function str(v, name, max = 200) {
  if (typeof v !== 'string' || !v.trim()) throw new HttpError(400, `${name} 不能为空`);
  if (v.length > max) throw new HttpError(400, `${name} 不能超过 ${max} 字`);
  return v.trim();
}
async function genUniqueCode(table, col) {
  for (let i = 0; i < 50; i++) {
    const code = String(100000 + Math.floor(Math.random() * 900000));
    if (!(await db.get(`SELECT id FROM ${table} WHERE ${col} = ?`, [code]))) return code;
  }
  return String(Date.now()).slice(-6);
}

// ---------- 私聊辅助：确保两人私聊房间存在并推送互动消息 ----------
async function ensureDirectRoom(uid1, uid2) {
  const a = Math.min(Number(uid1), Number(uid2));
  const b = Math.max(Number(uid1), Number(uid2));
  const key = `dm:${a}:${b}`;
  let room = await db.get('SELECT * FROM chat_rooms WHERE direct_key = ?', [key]);
  if (!room) {
    const ua = await getUser(a);
    const ub = await getUser(b);
    const t = db.now();
    const rid = (await db.run(
      'INSERT INTO chat_rooms (type, name, family_id, creator_id, direct_key, created_at) VALUES (?,?,?,?,?,?)',
      ['direct', `${ua ? ua.name : a} & ${ub ? ub.name : b}`, ua?.family_id || ub?.family_id || null, a, key, t]
    )).lastInsertRowid;
    await db.run('INSERT INTO chat_room_members (room_id, user_id, joined_at) VALUES (?,?,?) ON CONFLICT DO NOTHING', [rid, a, t]);
    await db.run('INSERT INTO chat_room_members (room_id, user_id, joined_at) VALUES (?,?,?) ON CONFLICT DO NOTHING', [rid, b, t]);
    room = await db.get('SELECT * FROM chat_rooms WHERE id = ?', [rid]);
  }
  return room;
}
async function pushDirectEvent(fromUid, toUid, msgType, content, meta = null) {
  if (!fromUid || !toUid || Number(fromUid) === Number(toUid)) return;
  const room = await ensureDirectRoom(fromUid, toUid);
  await db.run(
    'INSERT INTO chat_messages (room_id, sender_id, msg_type, content, meta_json, created_at) VALUES (?,?,?,?,?,?)',
    [room.id, Number(fromUid), msgType, content, meta ? JSON.stringify(meta) : null, db.now()]
  );
}

async function pushFamilyBroadcast(senderId, content, msgType = 'system', meta = null) {
  const famGroup = await db.get(`SELECT id FROM chat_rooms WHERE type = 'family' ORDER BY id LIMIT 1`);
  if (!famGroup) return;
  await db.run(
    'INSERT INTO chat_messages (room_id, sender_id, msg_type, content, meta_json, created_at) VALUES (?,?,?,?,?,?)',
    [famGroup.id, Number(senderId), msgType, content, meta ? JSON.stringify(meta) : null, db.now()]
  );
}

// ---------- 积分计算（支持多孩子数据隔离） ----------
async function balance(cid = CHILD_ID) {
  const r = await db.get('SELECT COALESCE(SUM(delta),0) AS b FROM point_logs WHERE child_id = ?', [cid]);
  return Number(r ? r.b : 0);
}
async function totalEarned(cid = CHILD_ID) {
  const r = await db.get('SELECT COALESCE(SUM(delta),0) AS t FROM point_logs WHERE child_id = ? AND delta > 0', [cid]);
  return Number(r ? r.t : 0);
}
async function categoryTotals(cid = CHILD_ID) {
  const rows = await db.all(
    `SELECT category, SUM(delta) AS points, COUNT(*) AS count FROM point_logs
     WHERE child_id = ? AND type = 'task' GROUP BY category`,
    [cid]
  );
  return CATEGORIES.map((c) => {
    const r = rows.find((x) => x.category === c);
    return { category: c, points: r ? Number(r.points) : 0, count: r ? Number(r.count) : 0 };
  });
}
async function streakDays(cid = CHILD_ID) {
  const rows = await db.all(
    `SELECT DISTINCT substr(created_at,1,10) AS d FROM point_logs WHERE child_id = ? AND type = 'task'`,
    [cid]
  );
  const days = new Set(rows.map((r) => r.d));
  const d = new Date();
  const key = (x) => db.fmt(x).slice(0, 10);
  if (!days.has(key(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(key(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const LEVELS = [
  { min: 0, title: '星星萌新', icon: '✨' },
  { min: 200, title: '闪亮新星', icon: '⭐' },
  { min: 500, title: '银河探索者', icon: '🌌' },
  { min: 1000, title: '星际小队长', icon: '🚀' },
  { min: 2000, title: '宇宙守护者', icon: '🪐' },
];
function levelInfo(total) {
  let idx = 0;
  LEVELS.forEach((l, i) => { if (total >= l.min) idx = i; });
  const next = LEVELS[idx + 1];
  return {
    level: idx + 1, title: LEVELS[idx].title, icon: LEVELS[idx].icon,
    nextTitle: next ? next.title : null, nextMin: next ? next.min : null,
    progress: next ? Math.round(((total - LEVELS[idx].min) / (next.min - LEVELS[idx].min)) * 100) : 100,
  };
}
async function badges(cid = CHILD_ID) {
  const cats = Object.fromEntries((await categoryTotals(cid)).map((c) => [c.category, c.points]));
  const total = await totalEarned(cid);
  const streak = await streakDays(cid);
  const fulfilled = Number((await db.get(`SELECT COUNT(*) AS c FROM redemptions WHERE child_id = ? AND status = 'fulfilled'`, [cid])).c);
  const posts = Number((await db.get('SELECT COUNT(*) AS c FROM posts WHERE author_id = ?', [cid])).c);
  const mk = (id, name, icon, desc, value, target) => ({ id, name, icon, desc, unlocked: value >= target, value: Math.min(value, target), target });
  return [
    mk('first', '初露锋芒', '🌱', '获得第一笔积分', total > 0 ? 1 : 0, 1),
    mk('streak7', '坚持之星', '🔥', '连续打卡 7 天', streak, 7),
    mk('study', '学习达人', '📚', '学习习惯累计 150 分', cats['学习习惯'], 150),
    mk('chores', '家务小能手', '🧹', '家务劳动累计 60 分', cats['家务劳动'], 60),
    mk('sports', '运动健将', '🏃', '运动健康累计 100 分', cats['运动健康'], 100),
    mk('sleep', '早睡宝宝', '🌙', '早睡早起累计 60 分', cats['早睡早起'], 60),
    mk('wish', '心愿达成', '🎁', '成功兑现 3 个心愿', fulfilled, 3),
    mk('star', '人气小明星', '💖', '发布 10 条表现动态', posts, 10),
  ];
}
async function grandparentQuota() {
  const limit = Number(await setting('grandparent_daily_bonus_limit', '10'));
  const used = Number((await db.get(
    `SELECT COALESCE(SUM(delta),0) AS u FROM point_logs WHERE child_id = ? AND type = 'bonus' AND substr(created_at,1,10) = ?`,
    [CHILD_ID, db.today()]
  )).u);
  return { limit, used, remaining: Math.max(0, limit - used) };
}

// ---------- 邮箱 SMTP 验证码服务（163 / QQ 邮箱，统一走 sec.sendEmail） ----------
function maskEmail(email) {
  const [local, domain] = String(email || '').split('@');
  if (!local || !domain) return '***';
  if (local.length <= 2) return `${local[0]}***@${domain}`;
  return `${local.slice(0, 2)}***${local.slice(-2)}@${domain}`;
}

function validEmail(v) {
  const s = String(v || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) || s.length > 100) {
    throw new HttpError(400, '请输入有效的邮箱地址');
  }
  return s;
}

async function verifyEmailCode(email, code, purpose) {
  const c = String(code || '').trim();
  if (!/^\d{6}$/.test(c)) throw new HttpError(400, '请输入 6 位数字邮箱验证码');
  const row = await db.get(
    `SELECT * FROM email_verifications WHERE email = ? AND purpose = ? AND used = 0 ORDER BY id DESC LIMIT 1`,
    [email, purpose]
  );
  if (!row || row.code !== c) throw new HttpError(400, '邮箱验证码错误，请核对邮件中的 6 位数字');
  if (row.expires_at < db.now()) throw new HttpError(400, '验证码已过期（超过 5 分钟），请重新获取');
  await db.run('UPDATE email_verifications SET used = 1 WHERE id = ?', [row.id]);
}

// ---------- 认证、注册与老年模式 ----------
app.get('/api/health', wrap(async () => ({ ok: true, db: db.getMode(), smtp: sec.isSmtpReady(), time: db.now() })));

app.post('/api/auth/send-code', wrap(async (req) => {
  const b = req.body || {};
  const email = validEmail(b.email);
  const purpose = b.purpose === 'reset' ? 'reset' : 'register';

  const existingUser = await db.get('SELECT id FROM users WHERE lower(email) = ?', [email]);
  if (purpose === 'register' && existingUser) {
    throw new HttpError(409, '该邮箱已绑定过账号，请直接登录或使用找回密码');
  }
  if (purpose === 'reset' && !existingUser) {
    throw new HttpError(404, '未找到绑定该邮箱的账号，请核对邮箱地址');
  }

  // 60 秒防刷冷却
  const last = await db.get(
    `SELECT created_at FROM email_verifications WHERE email = ? AND purpose = ? ORDER BY id DESC LIMIT 1`,
    [email, purpose]
  );
  if (last) {
    const diffMs = Date.now() - new Date(last.created_at.replace(' ', 'T')).getTime();
    if (diffMs >= 0 && diffMs < 60 * 1000) {
      throw new HttpError(429, `发送过于频繁，请 ${Math.ceil((60000 - diffMs) / 1000)} 秒后再试`);
    }
  }

  const code = String(100000 + Math.floor(Math.random() * 900000));
  const nowDate = new Date();
  const expiresAt = db.fmt(new Date(nowDate.getTime() + 5 * 60 * 1000));
  await db.run(
    'INSERT INTO email_verifications (email, code, purpose, expires_at, used, created_at) VALUES (?,?,?,?,0,?)',
    [email, code, purpose, expiresAt, db.fmt(nowDate)]
  );

  const actionLabel = purpose === 'reset' ? '重置密码' : '新成员注册';
  const mailRes = await sec.sendEmail({
    to: email,
    subject: `【星愿积分屋】您的${actionLabel}验证码：${code}`,
    text: `您好！您正在进行星愿积分屋${actionLabel}，您的 6 位邮箱验证码为：${code}（5 分钟内有效，请勿泄露）。`,
    html: `
      <div style="font-family:'Microsoft YaHei',sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;background:#fafcff;">
        <h2 style="margin:0 0 8px;color:#0f172a;">✨ 星愿积分屋（StarWish Bank）</h2>
        <p style="color:#475569;font-size:14px;">您好！您正在进行<b>${actionLabel}</b>操作，您的 6 位邮箱验证码为：</p>
        <div style="margin:20px 0;padding:16px;text-align:center;font-size:32px;font-weight:900;letter-spacing:8px;color:#1e3a8a;background:#eff6ff;border-radius:12px;border:1px dashed #60a5fa;">
          ${code}
        </div>
        <p style="color:#64748b;font-size:12px;">验证码 <b>5 分钟内有效</b>，请勿泄露给他人。如非本人操作，请忽略此邮件。</p>
      </div>
    `,
  });
  if (!mailRes.delivered) {
    throw new HttpError(503, '服务器尚未配置邮箱发信环境变量（SMTP_USER / SMTP_PASS），暂无法发送验证码');
  }
  return {
    ok: true,
    delivered: true,
    provider: mailRes.provider,
    message: `验证码已发送至 ${maskEmail(email)}，5 分钟内有效`,
  };
}));

app.post('/api/auth/register', wrap(async (req, res) => {
  const b = req.body || {};
  const username = str(b.username, '登录账号', 30);
  const name = str(b.name || b.username, '昵称', 30);
  const password = str(b.password, '密码', 40);
  const email = b.email ? validEmail(b.email) : null;
  const role = b.role;
  if (!['child', 'parent', 'grandparent', 'friend'].includes(role)) {
    throw new HttpError(400, '请选择有效角色：child(孩子) / parent(父母) / grandparent(长辈) / friend(好友)');
  }
  if (password.length < 4) throw new HttpError(400, '密码长度至少为 4 位');
  if (await db.get('SELECT id FROM users WHERE username = ?', [username])) {
    throw new HttpError(409, '该登录账号已被注册，请换一个账号名');
  }
  if (email && (await db.get('SELECT id FROM users WHERE lower(email) = ?', [email]))) {
    throw new HttpError(409, '该邮箱已被其他账号绑定，请更换邮箱或直接登录');
  }
  if (email) {
    await verifyEmailCode(email, b.verifyCode, 'register');
  }
  const uidCode = await genUniqueCode('users', 'uid_code');
  const avatar = (b.avatar || ROLE_AVATARS[role] || '🙂').toString().slice(0, 4);
  const seniorMode = role === 'grandparent' ? 1 : 0;
  const hashedPwd = sec.hashPassword(password);
  const id = await db.transaction(async () => {
    const newId = (await db.run(
      `INSERT INTO users (uid_code, username, name, role, avatar, password, bio, email, family_id, relation, is_family_admin, senior_mode)
       VALUES (?,?,?,?,?,?,?,?,?,?,0,?)`,
      [uidCode, username, name, role, avatar, hashedPwd, `${roleLabel(role)}新成员`, email, null, roleLabel(role), seniorMode]
    )).lastInsertRowid;
    if (role === 'friend' || role === 'child') {
      await db.run(
        'INSERT INTO friend_stats (user_id, total, study, chores, sports, sleep, motto) VALUES (?,?,?,?,?,?,?) ON CONFLICT DO NOTHING',
        [newId, 120, 40, 30, 30, 20, '刚加入星愿积分屋，一起加油！']
      );
    }
    const u = await getUser(newId);
    await audit(u, `新用户注册：${u.name}（ID: ${uidCode}，scrypt 加密存储）`, 'register', roleLabel(role));
    return newId;
  });
  const user = await getUser(id);
  const token = sec.signJwt({ uid: user.id, role: user.role });
  res.status(201);
  return { ...user, token };
}));

app.post('/api/auth/login', wrap(async (req) => {
  const b = req.body || {};
  let u = null;
  if (b.account !== undefined && String(b.account).trim()) {
    const acc = String(b.account).trim();
    u = await db.get('SELECT * FROM users WHERE username = ? OR uid_code = ? OR name = ? OR email = ?', [acc, acc, acc, acc]);
  } else if (b.userId !== undefined) {
    u = await db.get('SELECT * FROM users WHERE id = ?', [Number(b.userId)]);
  }
  const check = u ? sec.verifyPassword(String(b.password || ''), u.password) : { ok: false, needsUpgrade: false };
  if (!u || !check.ok) {
    throw new HttpError(401, '账号或密码错误，请核对后重试');
  }
  if (check.needsUpgrade) {
    await db.run('UPDATE users SET password = ? WHERE id = ?', [sec.hashPassword(String(b.password || '')), u.id]);
  }
  await audit(u, `${u.name} 登录系统（JWT 鉴权）`, 'login', roleLabel(u.role));
  const safeUser = await getUser(u.id);
  const token = sec.signJwt({ uid: safeUser.id, role: safeUser.role });
  return { ...safeUser, token };
}));

app.get('/api/auth/me', wrap(async (req) => {
  const u = await actor(req);
  const family = u.family_id ? await db.get('SELECT * FROM families WHERE id = ?', [u.family_id]) : null;
  const familyChildren = u.family_id
    ? await db.all(`SELECT ${USER_FIELDS} FROM users WHERE family_id = ? AND role = 'child' ORDER BY id`, [u.family_id])
    : [];
  const pendingFriends = Number((await db.get(`SELECT COUNT(*) AS c FROM friendships WHERE addressee_id = ? AND status = 'pending'`, [u.id])).c);
  return { user: u, family, familyChildren, pendingFriends };
}));

// ---------- 邮箱验证码找回密码（强制核验已绑定邮箱 + 60 秒防刷 + 禁用明文回显） ----------
app.post('/api/auth/forgot-password', wrap(async (req) => {
  const b = req.body || {};
  const acc = str(b.account, '账号或邮箱', 100);
  const u = await db.get('SELECT * FROM users WHERE username = ? OR uid_code = ? OR lower(email) = ?', [acc, acc, acc.toLowerCase()]);
  if (!u) throw new HttpError(404, '未找到对应的用户账号');

  // 严禁未登录时临时绑定或覆盖邮箱：仅允许向账号原本已绑定的安全邮箱发信
  const boundEmail = String(u.email || '').trim().toLowerCase();
  if (!boundEmail) {
    throw new HttpError(400, '该账号尚未绑定安全邮箱，无法通过邮箱自助找回密码');
  }

  // 必须核验输入的邮箱与账号绑定邮箱完全一致（防止仅凭用户名越权重置或轰炸他人邮箱）
  const inputEmail = validEmail(b.email || (acc.includes('@') ? acc : ''));
  if (inputEmail !== boundEmail) {
    throw new HttpError(400, '输入的邮箱与该账号绑定的安全邮箱不一致，请核对后重试');
  }

  // 60 秒防刷冷却
  const last = await db.get(
    `SELECT created_at FROM email_codes WHERE email = ? AND purpose = 'reset_password' ORDER BY id DESC LIMIT 1`,
    [boundEmail]
  );
  if (last) {
    const diffMs = Date.now() - new Date(last.created_at.replace(' ', 'T')).getTime();
    if (diffMs >= 0 && diffMs < 60 * 1000) {
      throw new HttpError(429, `发送过于频繁，请 ${Math.ceil((60000 - diffMs) / 1000)} 秒后再试`);
    }
  }

  const code = String(100000 + Math.floor(Math.random() * 900000));
  const nowDate = new Date();
  const expiresAt = db.fmt(new Date(nowDate.getTime() + 10 * 60 * 1000));
  await db.run(
    'INSERT INTO email_codes (email, username, code, purpose, expires_at, used, created_at) VALUES (?,?,?,?,?,0,?)',
    [boundEmail, u.username, code, 'reset_password', expiresAt, db.fmt(nowDate)]
  );
  const mailRes = await sec.sendEmail({
    to: boundEmail,
    subject: '【星愿积分屋】找回密码验证码',
    text: `您好 ${u.name}，您的星愿积分屋找回密码验证码为：${code}（10 分钟内有效，请勿泄露）。`,
    html: `<div style="font-family:'Microsoft YaHei',sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;background:#fafcff;">
      <h2 style="margin:0 0 8px;color:#1e3a8a;">✦ 星愿积分屋 · 安全验证</h2>
      <p style="color:#475569;font-size:14px;">您好 <b>${u.name}</b>，您正在重置账号 <code>${u.username}</code> 的密码：</p>
      <div style="margin:20px 0;padding:16px;text-align:center;font-size:32px;font-weight:900;letter-spacing:8px;color:#d97706;background:#fffbeb;border-radius:12px;border:1px dashed #f59e0b;">${code}</div>
      <p style="color:#64748b;font-size:12px;">验证码 <b>10 分钟内有效</b>，如非本人操作请忽略本邮件。</p>
    </div>`,
  });
  if (!mailRes.delivered) {
    throw new HttpError(503, '服务器尚未配置邮箱发信服务（SMTP_USER / SMTP_PASS），暂无法发送找回密码邮件');
  }
  return {
    ok: true,
    provider: mailRes.provider,
    delivered: true,
    message: `验证码已发送至绑定邮箱 ${maskEmail(boundEmail)}，10 分钟内有效`,
  };
}));

app.post('/api/auth/reset-password', wrap(async (req) => {
  const b = req.body || {};
  const acc = String(b.account || b.email || '').trim();
  if (!acc) throw new HttpError(400, '请输入账号或邮箱');
  const code = str(b.code || b.verifyCode, '6 位验证码', 10);
  const newPassword = str(b.newPassword, '新密码', 40);
  if (newPassword.length < 4) throw new HttpError(400, '新密码长度至少为 4 位');
  let table = 'email_codes';
  let rec = await db.get(
    'SELECT * FROM email_codes WHERE (username = ? OR email = ?) AND code = ? AND used = 0 ORDER BY id DESC LIMIT 1',
    [acc, acc.toLowerCase(), code]
  );
  if (!rec) {
    table = 'email_verifications';
    rec = await db.get(
      `SELECT * FROM email_verifications WHERE lower(email) = ? AND purpose = 'reset' AND code = ? AND used = 0 ORDER BY id DESC LIMIT 1`,
      [acc.toLowerCase(), code]
    );
  }
  if (!rec) throw new HttpError(400, '验证码错误或已使用');
  if (rec.expires_at < db.now()) throw new HttpError(400, '验证码已过期，请重新获取');
  const u = await db.get(
    'SELECT * FROM users WHERE username = ? OR lower(email) = ? ORDER BY id DESC LIMIT 1',
    [rec.username || acc, String(rec.email || acc).toLowerCase()]
  );
  if (!u) throw new HttpError(404, '未找到对应账号');
  await db.transaction(async () => {
    await db.run('UPDATE users SET password = ? WHERE id = ?', [sec.hashPassword(newPassword), u.id]);
    await db.run(`UPDATE ${table} SET used = 1 WHERE id = ?`, [rec.id]);
    await audit(u, `${u.name} 通过邮箱验证码重置了密码`, 'config');
  });
  return { ok: true, message: '密码已重置并加密保存，请使用新密码登录' };
}));

// ---------- 儿童隐私合规：账号永久注销与个人数据一键清除 ----------
app.delete('/api/auth/me', wrap(async (req) => {
  const u = await actor(req);
  const raw = await db.get('SELECT * FROM users WHERE id = ?', [u.id]);
  const pwd = String((req.body || {}).password || '');
  const check = sec.verifyPassword(pwd, raw.password);
  if (!check.ok) throw new HttpError(401, '密码核验失败，无法注销账号');
  if (u.id <= 11) {
    throw new HttpError(400, '系统内置演示账号（ID 1~11）受保护不可注销；请使用新注册的个人账号测试一键注销与清除数据功能');
  }
  await db.transaction(async () => {
    await db.run('DELETE FROM audit_logs WHERE actor_id = ?', [u.id]);
    await db.run('DELETE FROM users WHERE id = ?', [u.id]);
  });
  return { ok: true, message: '账号及关联个人数据已永久清除' };
}));

// ---------- 真实拍照上传（Supabase Storage starwish-uploads） ----------
app.post('/api/upload', wrap(async (req) => {
  const u = await actor(req);
  const b = req.body || {};
  if (!b.dataUrl) throw new HttpError(400, '请选择要上传的图片');
  const url = await sec.uploadImageToStorage(b.dataUrl, b.folder || `family-${u.family_id || 1}`);
  return { ok: true, url };
}));

// ---------- 新家庭分龄冷启动模板（幼儿园 / 小学低年级 / 小学高年级） ----------
app.get('/api/family/templates', wrap(async () => Object.values(sec.AGE_TEMPLATES).map((t) => ({
  id: t.id, name: t.name, icon: t.icon, desc: t.desc,
  autoApproveThreshold: t.autoApproveThreshold,
  taskCount: t.tasks.length, giftCount: t.gifts.length, coopCount: t.coops.length,
}))));

app.post('/api/family/apply-template', wrap(async (req) => {
  const u = await actor(req);
  if (!u.family_id) throw new HttpError(400, '请先创建或加入一个家庭，再导入分龄成长模板');
  const tpl = sec.AGE_TEMPLATES[String((req.body || {}).templateId || '')];
  if (!tpl) throw new HttpError(400, '请选择有效的年龄段模板');
  const famId = Number(u.family_id);
  const t = db.now();
  await db.transaction(async () => {
    for (const tk of tpl.tasks) {
      await db.run(
        'INSERT INTO tasks (family_id, name, category, points, icon, description, active) VALUES (?,?,?,?,?,?,1)',
        [famId, ...tk]
      );
    }
    for (const g of tpl.gifts) {
      await db.run(
        'INSERT INTO gifts (family_id, name, type, cost, icon, image_url, description, stock, is_top_wish, active) VALUES (?,?,?,?,?,?,?,?,?,1)',
        [famId, ...g]
      );
    }
    for (const c of tpl.coops) {
      await db.run(
        `INSERT INTO coop_tasks (family_id, title, description, icon, base_points, double_points, partner_role, status) VALUES (?,?,?,?,?,?,?,'open')`,
        [famId, ...c]
      );
    }
    await db.run(
      `INSERT INTO family_settings (family_id, key, value, label, updated_at) VALUES (?,?,?,?,?)
       ON CONFLICT (family_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      [famId, 'auto_approve_threshold', String(tpl.autoApproveThreshold), '孩子主动打卡免审核最高分值（≤此分值秒入账）', t]
    );
    await audit(u, `为家庭导入分龄冷启动模板：${tpl.name}`, 'family', `${tpl.tasks.length}任务/${tpl.gifts.length}心愿`);
  });
  return { ok: true, template: tpl.name, message: `已为你的家庭一键导入「${tpl.name}」（${tpl.tasks.length} 项任务 + ${tpl.gifts.length} 个心愿 + ${tpl.coops.length} 项亲子协力）！` };
}));

app.put('/api/users/me/senior-mode', wrap(async (req) => {
  const u = await actor(req);
  const enabled = (req.body || {}).enabled ? 1 : 0;
  await db.run('UPDATE users SET senior_mode = ? WHERE id = ?', [enabled, u.id]);
  await audit(u, `${u.name}${enabled ? '开启' : '关闭'}了老年模式`, 'config');
  return getUser(u.id);
}));

app.put('/api/users/me/profile', wrap(async (req) => {
  const u = await actor(req);
  const b = req.body || {};
  const bio = b.bio !== undefined ? String(b.bio).trim().slice(0, 120) : (u.bio || '');
  const showBuildings = b.show_buildings !== undefined ? (b.show_buildings ? 1 : 0) : (Number(u.show_buildings) === 0 ? 0 : 1);
  await db.run('UPDATE users SET bio = ?, show_buildings = ? WHERE id = ?', [bio, showBuildings, u.id]);
  await audit(u, `${u.name}更新了个人介绍与建筑展示设置`, 'config');
  return getUser(u.id);
}));

// ---------- 家庭创建、绑定关系与管理员设置 ----------
app.get('/api/family/current', wrap(async (req) => {
  const u = await actor(req);
  if (!u.family_id) return { family: null, members: [] };
  const family = await db.get('SELECT * FROM families WHERE id = ?', [u.family_id]);
  const members = await db.all(`SELECT ${USER_FIELDS} FROM users WHERE family_id = ? ORDER BY is_family_admin DESC, id`, [u.family_id]);
  return { family, members };
}));

app.post('/api/family/create', wrap(async (req, res) => {
  const u = await actor(req);
  const b = req.body || {};
  const famName = str(b.name, '家庭名称', 30);
  const relation = (b.relation || roleLabel(u.role)).toString().trim().slice(0, 20);
  const inviteCode = await genUniqueCode('families', 'invite_code');
  const fam = await db.transaction(async () => {
    const t = db.now();
    const fid = (await db.run('INSERT INTO families (name, invite_code, creator_id, created_at) VALUES (?,?,?,?)', [famName, inviteCode, u.id, t])).lastInsertRowid;
    await db.run('UPDATE users SET family_id = ?, relation = ?, is_family_admin = 1 WHERE id = ?', [fid, relation, u.id]);
    const rid = (await db.run(
      'INSERT INTO chat_rooms (type, name, family_id, creator_id, created_at) VALUES (?,?,?,?,?)',
      ['family', `🏡 ${famName}群`, fid, u.id, t]
    )).lastInsertRowid;
    await db.run('INSERT INTO chat_room_members (room_id, user_id, joined_at) VALUES (?,?,?) ON CONFLICT DO NOTHING', [rid, u.id, t]);
    await db.run(
      'INSERT INTO chat_messages (room_id, sender_id, msg_type, content, created_at) VALUES (?,?,?,?,?)',
      [rid, u.id, 'system', `${u.name} 创建了家庭「${famName}」（邀请码 ${inviteCode}）并成为默认管理员`, t]
    );
    await audit(u, `创建家庭「${famName}」`, 'family', `邀请码 ${inviteCode}`);
    return db.get('SELECT * FROM families WHERE id = ?', [fid]);
  });
  res.status(201);
  return {
    family: fam,
    user: await getUser(u.id),
    members: await db.all(`SELECT ${USER_FIELDS} FROM users WHERE family_id = ?`, [fam.id]),
  };
}));

app.post('/api/family/join', wrap(async (req) => {
  const u = await actor(req);
  const b = req.body || {};
  const code = str(b.inviteCode, '家庭邀请码或成员 6 位 ID', 20);
  const relation = (b.relation || roleLabel(u.role)).toString().trim().slice(0, 20);
  let fam = await db.get('SELECT * FROM families WHERE invite_code = ?', [code]);
  if (!fam) {
    const inviter = await db.get('SELECT family_id FROM users WHERE uid_code = ? AND family_id IS NOT NULL', [code]);
    if (inviter) fam = await db.get('SELECT * FROM families WHERE id = ?', [inviter.family_id]);
  }
  if (!fam) throw new HttpError(404, '未找到对应家庭，请检查 6 位家庭邀请码或家庭成员 ID');
  await db.transaction(async () => {
    const t = db.now();
    await db.run('UPDATE users SET family_id = ?, relation = ? WHERE id = ?', [fam.id, relation, u.id]);
    const famGroup = await db.get(`SELECT id FROM chat_rooms WHERE type = 'family' AND family_id = ? ORDER BY id LIMIT 1`, [fam.id]);
    if (famGroup) {
      await db.run('INSERT INTO chat_room_members (room_id, user_id, joined_at) VALUES (?,?,?) ON CONFLICT DO NOTHING', [famGroup.id, u.id, t]);
      await db.run(
        'INSERT INTO chat_messages (room_id, sender_id, msg_type, content, created_at) VALUES (?,?,?,?,?)',
        [famGroup.id, u.id, 'system', `${u.name}（${relation}）已加入家庭！`, t]
      );
    }
    await audit(u, `${u.name} 加入家庭「${fam.name}」`, 'family', `关系：${relation}`);
  });
  return {
    family: fam,
    user: await getUser(u.id),
    members: await db.all(`SELECT ${USER_FIELDS} FROM users WHERE family_id = ? ORDER BY is_family_admin DESC, id`, [fam.id]),
  };
}));

app.put('/api/family/members/:memberId/admin', wrap(async (req) => {
  const u = await actor(req);
  if (!isAdminUser(u)) throw new HttpError(403, '仅家庭管理员可设置管理员权限');
  const target = await getUser(req.params.memberId);
  if (!target || target.family_id !== u.family_id) throw new HttpError(404, '该成员不在当前家庭中');
  const grant = (req.body || {}).isAdmin ? 1 : 0;
  if (!grant) {
    const adminCnt = Number((await db.get(`SELECT COUNT(*) AS c FROM users WHERE family_id = ? AND (is_family_admin = 1 OR role = 'admin')`, [u.family_id])).c);
    if (adminCnt <= 1 && isAdminUser(target)) throw new HttpError(400, '家庭至少需要保留 1 位管理员');
  }
  await db.run('UPDATE users SET is_family_admin = ? WHERE id = ?', [grant, target.id]);
  await audit(u, `${grant ? '设置' : '取消'} ${target.name} 为家庭管理员`, 'family');
  return {
    member: await getUser(target.id),
    members: await db.all(`SELECT ${USER_FIELDS} FROM users WHERE family_id = ? ORDER BY is_family_admin DESC, id`, [u.family_id]),
  };
}));

// ---------- 孩子通过 6 位 ID 加好友与审批 ----------
async function getAcceptedFriendIds(uid) {
  const rows = await db.all(
    `SELECT requester_id, addressee_id FROM friendships WHERE status = 'accepted' AND (requester_id = ? OR addressee_id = ?)`,
    [uid, uid]
  );
  return rows.map((r) => (r.requester_id === uid ? r.addressee_id : r.requester_id));
}

app.get('/api/friends/requests', wrap(async (req) => {
  const u = await actor(req);
  const incoming = await db.all(
    `SELECT f.*, u.uid_code, u.name, u.avatar, u.role FROM friendships f
     JOIN users u ON u.id = f.requester_id
     WHERE f.addressee_id = ? AND f.status = 'pending' ORDER BY f.created_at DESC`,
    [u.id]
  );
  const outgoing = await db.all(
    `SELECT f.*, u.uid_code, u.name, u.avatar, u.role FROM friendships f
     JOIN users u ON u.id = f.addressee_id
     WHERE f.requester_id = ? ORDER BY f.created_at DESC`,
    [u.id]
  );
  const friendIds = await getAcceptedFriendIds(u.id);
  const friends = friendIds.length
    ? await db.all(`SELECT ${USER_FIELDS} FROM users WHERE id IN (${friendIds.map(() => '?').join(',')})`, friendIds)
    : [];
  return { incoming, outgoing, friends };
}));

app.post('/api/friends/request', wrap(async (req, res) => {
  const u = await actor(req, 'child', 'friend');
  const b = req.body || {};
  const targetCode = str(b.targetUidCode, '对方 6 位 ID', 12);
  if (!/^\d{6}$/.test(targetCode)) throw new HttpError(400, '请输入正确的 6 位数字用户 ID');
  const target = await db.get(`SELECT ${USER_FIELDS} FROM users WHERE uid_code = ?`, [targetCode]);
  if (!target) throw new HttpError(404, `未找到 ID 为 ${targetCode} 的用户`);
  if (target.id === u.id) throw new HttpError(400, '不能添加自己为好友');
  if (!['child', 'friend'].includes(target.role)) throw new HttpError(400, '只能向孩子/小伙伴角色发起好友申请');
  const ex = await db.get(
    `SELECT * FROM friendships WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)`,
    [u.id, target.id, target.id, u.id]
  );
  if (ex) {
    if (ex.status === 'accepted') throw new HttpError(409, `你和 ${target.name} 已经是好友啦`);
    if (ex.status === 'pending') throw new HttpError(409, '已有待处理的好友申请，请等待对方同意');
    await db.run('DELETE FROM friendships WHERE id = ?', [ex.id]);
  }
  const msg = (b.message || `你好，我是${u.name}（ID:${u.uid_code}），想和你加个好友一起打卡！`).toString().slice(0, 120);
  const t = db.now();
  const id = (await db.run(
    'INSERT INTO friendships (requester_id, addressee_id, status, message, created_at, updated_at) VALUES (?,?,?,?,?,?)',
    [u.id, target.id, 'pending', msg, t, t]
  )).lastInsertRowid;
  await audit(u, `向 ${target.name}（ID:${targetCode}）发起好友申请`, 'friend');
  res.status(201);
  return { id, target, status: 'pending' };
}));

app.post('/api/friends/requests/:id/respond', wrap(async (req) => {
  const u = await actor(req);
  const f = await db.get('SELECT * FROM friendships WHERE id = ?', [Number(req.params.id)]);
  if (!f) throw new HttpError(404, '好友申请不存在');
  if (f.addressee_id !== u.id) throw new HttpError(403, '只能处理发给自己的好友申请');
  if (f.status !== 'pending') throw new HttpError(409, '该好友申请已处理');
  const action = (req.body || {}).action;
  if (!['accept', 'reject'].includes(action)) throw new HttpError(400, 'action 必须为 accept 或 reject');
  const nextStatus = action === 'accept' ? 'accepted' : 'rejected';
  await db.transaction(async () => {
    await db.run('UPDATE friendships SET status = ?, updated_at = ? WHERE id = ?', [nextStatus, db.now(), f.id]);
    const reqUser = await getUser(f.requester_id);
    if (nextStatus === 'accepted') {
      await pushDirectEvent(u.id, f.requester_id, 'system', `${u.name} 同意了你的好友申请，现在可以私聊和 PK 啦！`);
      await audit(u, `同意了 ${reqUser?.name} 的好友申请`, 'friend');
    } else {
      await audit(u, `拒绝了 ${reqUser?.name} 的好友申请`, 'friend');
    }
  });
  return { ok: true, status: nextStatus };
}));

// ---------- 私聊与群聊（家庭群 / 伙伴群） ----------
app.get('/api/chat/contacts', wrap(async (req) => {
  const u = await actor(req);
  const familyMembers = u.family_id
    ? await db.all(`SELECT ${USER_FIELDS} FROM users WHERE family_id = ? AND id <> ? ORDER BY id`, [u.family_id, u.id])
    : [];
  const friendIds = await getAcceptedFriendIds(u.id);
  const friends = friendIds.length
    ? await db.all(`SELECT ${USER_FIELDS} FROM users WHERE id IN (${friendIds.map(() => '?').join(',')})`, friendIds)
    : [];
  return { familyMembers, friends };
}));

app.get('/api/chat/rooms', wrap(async (req) => {
  const u = await actor(req);
  const rooms = await db.all(
    `SELECT r.* FROM chat_rooms r
     JOIN chat_room_members m ON m.room_id = r.id
     WHERE m.user_id = ? ORDER BY r.id DESC`,
    [u.id]
  );
  const out = [];
  for (const r of rooms) {
    const members = await db.all(
      `SELECT ${USER_FIELDS} FROM users u JOIN chat_room_members m ON m.user_id = u.id WHERE m.room_id = ? ORDER BY u.id`,
      [r.id]
    );
    const last = await db.get(
      `SELECT cm.*, u.name AS sender_name, u.avatar AS sender_avatar FROM chat_messages cm
       LEFT JOIN users u ON u.id = cm.sender_id WHERE cm.room_id = ? ORDER BY cm.id DESC LIMIT 1`,
      [r.id]
    );
    let displayName = r.name;
    let displayAvatar = r.type === 'family' ? '🏡' : r.type === 'friends' ? '🚀' : '💬';
    if (r.type === 'direct') {
      const peer = members.find((m) => m.id !== u.id) || members[0];
      if (peer) {
        displayName = `${peer.name}（${peer.relation || roleLabel(peer.role)}）`;
        displayAvatar = peer.avatar;
      }
    }
    out.push({ ...r, displayName, displayAvatar, members, lastMessage: last || null });
  }
  return out;
}));

app.post('/api/chat/direct', wrap(async (req) => {
  const u = await actor(req);
  const targetId = Number((req.body || {}).targetUserId);
  const target = await getUser(targetId);
  if (!target || target.id === u.id) throw new HttpError(400, '目标成员无效');
  const sameFamily = u.family_id && u.family_id === target.family_id;
  const isFriend = (await getAcceptedFriendIds(u.id)).includes(target.id);
  if (!sameFamily && !isFriend) throw new HttpError(403, '仅支持与同家庭成员或已同意的好友私聊');
  return ensureDirectRoom(u.id, target.id);
}));

app.post('/api/chat/groups', wrap(async (req, res) => {
  const u = await actor(req);
  const b = req.body || {};
  const name = str(b.name, '群聊名称', 30);
  const type = b.type === 'friends' ? 'friends' : 'family';
  const rawIds = Array.isArray(b.memberIds) ? b.memberIds.map(Number) : [];
  const memberSet = new Set([u.id, ...rawIds]);
  if (memberSet.size < 2) throw new HttpError(400, '请至少选择 1 位其他成员一起建群');
  const room = await db.transaction(async () => {
    const t = db.now();
    const rid = (await db.run(
      'INSERT INTO chat_rooms (type, name, family_id, creator_id, created_at) VALUES (?,?,?,?,?)',
      [type, name, type === 'family' ? u.family_id : null, u.id, t]
    )).lastInsertRowid;
    for (const uid of [...memberSet]) {
      await db.run('INSERT INTO chat_room_members (room_id, user_id, joined_at) VALUES (?,?,?) ON CONFLICT DO NOTHING', [rid, uid, t]);
    }
    await db.run(
      'INSERT INTO chat_messages (room_id, sender_id, msg_type, content, created_at) VALUES (?,?,?,?,?)',
      [rid, u.id, 'system', `${u.name} 创建了${type === 'family' ? '家庭' : '伙伴'}群聊「${name}」`, t]
    );
    await audit(u, `创建群聊「${name}」`, 'chat', `${memberSet.size} 人`);
    return db.get('SELECT * FROM chat_rooms WHERE id = ?', [rid]);
  });
  res.status(201);
  return room;
}));

app.get('/api/chat/rooms/:roomId/messages', wrap(async (req) => {
  const u = await actor(req);
  const rid = Number(req.params.roomId);
  const mem = await db.get('SELECT 1 AS ok FROM chat_room_members WHERE room_id = ? AND user_id = ?', [rid, u.id]);
  if (!mem) throw new HttpError(403, '你不在该聊天室中');
  const rows = await db.all(
    `SELECT cm.*, u.name AS sender_name, u.avatar AS sender_avatar, u.role AS sender_role
     FROM chat_messages cm LEFT JOIN users u ON u.id = cm.sender_id
     WHERE cm.room_id = ? ORDER BY cm.id ASC`,
    [rid]
  );
  return rows.map((m) => ({ ...m, meta: m.meta_json ? JSON.parse(m.meta_json) : null }));
}));

app.post('/api/chat/rooms/:roomId/messages', wrap(async (req, res) => {
  const u = await actor(req);
  const rid = Number(req.params.roomId);
  const mem = await db.get('SELECT 1 AS ok FROM chat_room_members WHERE room_id = ? AND user_id = ?', [rid, u.id]);
  if (!mem) throw new HttpError(403, '你不在该聊天室中');
  const content = str((req.body || {}).content, '消息内容', 300);
  const id = (await db.run(
    'INSERT INTO chat_messages (room_id, sender_id, msg_type, content, created_at) VALUES (?,?,?,?,?)',
    [rid, u.id, 'text', content, db.now()]
  )).lastInsertRowid;
  res.status(201);
  return db.get(
    `SELECT cm.*, u.name AS sender_name, u.avatar AS sender_avatar, u.role AS sender_role
     FROM chat_messages cm LEFT JOIN users u ON u.id = cm.sender_id WHERE cm.id = ?`,
    [id]
  );
}));

// ---------- 孩子成长概览与流水（按当前登录孩子动态隔离） ----------
app.get('/api/child/summary', wrap(async (req) => {
  const cid = await resolveChildId(req);
  const fid = await resolveFamilyId(req);
  const child = await getUser(cid);
  const total = await totalEarned(cid);
  const bal = await balance(cid);
  const top = (await db.get('SELECT * FROM gifts WHERE family_id = ? AND is_top_wish = 1 AND active = 1 ORDER BY id LIMIT 1', [fid])) ||
    (await db.get('SELECT * FROM gifts WHERE family_id = ? AND active = 1 ORDER BY cost DESC LIMIT 1', [fid]));
  const todayEarned = Number((await db.get(
    `SELECT COALESCE(SUM(delta),0) AS t FROM point_logs WHERE child_id = ? AND delta > 0 AND substr(created_at,1,10) = ?`,
    [cid, db.today()]
  )).t);
  const totalSpent = Number((await db.get(
    `SELECT COALESCE(-SUM(delta),0) AS s FROM point_logs WHERE child_id = ? AND type = 'redeem'`,
    [cid]
  )).s);
  const savingsTotal = Number((await db.get(
    `SELECT COALESCE(SUM(principal),0) AS s FROM savings_deposits WHERE child_id = ? AND status = 'active'`,
    [cid]
  )).s);
  const crowdfundTotal = top
    ? Number((await db.get(`SELECT COALESCE(SUM(points),0) AS s FROM wish_crowdfunds WHERE child_id = ? AND gift_id = ?`, [cid, top.id])).s)
    : 0;
  return {
    child, balance: bal, totalEarned: total, todayEarned, totalSpent,
    savingsTotal, crowdfundTotal,
    streak: await streakDays(cid), level: levelInfo(total),
    topWish: top ? { ...top, progress: Math.min(100, Math.round((bal / top.cost) * 100)) } : null,
    badges: await badges(cid), categories: await categoryTotals(cid),
  };
}));

app.get('/api/logs', wrap(async (req) => {
  const cid = await resolveChildId(req);
  const limit = Math.min(Number(req.query.limit) || 50, 500);
  const where = [];
  const params = [cid];
  if (req.query.type) { where.push('l.type = ?'); params.push(req.query.type); }
  return db.all(
    `SELECT l.*, u.name AS operator_name, u.avatar AS operator_avatar, u.role AS operator_role
     FROM point_logs l LEFT JOIN users u ON u.id = l.operator_id
     WHERE l.child_id = ? ${where.length ? 'AND ' + where.join(' AND ') : ''}
     ORDER BY l.created_at DESC, l.id DESC LIMIT ?`,
    [...params, limit]
  );
}));

app.get('/api/stats/trend', wrap(async (req) => {
  const cid = await resolveChildId(req);
  const days = Math.min(Number(req.query.days) || 14, 60);
  const rows = await db.all(
    `SELECT substr(created_at,1,10) AS d,
            SUM(CASE WHEN delta > 0 THEN delta ELSE 0 END) AS earned,
            SUM(CASE WHEN delta < 0 THEN -delta ELSE 0 END) AS spent
     FROM point_logs WHERE child_id = ? GROUP BY substr(created_at,1,10)`,
    [cid]
  );
  const map = Object.fromEntries(rows.map((r) => [r.d, { earned: Number(r.earned), spent: Number(r.spent) }]));
  const out = [];
  const start = new Date();
  start.setDate(start.getDate() - (days - 1));
  const startKey = db.fmt(start).slice(0, 10);
  let running = Number((await db.get(
    'SELECT COALESCE(SUM(delta),0) AS b FROM point_logs WHERE child_id = ? AND substr(created_at,1,10) < ?',
    [cid, startKey]
  )).b);
  for (let i = 0; i < days; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const k = db.fmt(d).slice(0, 10);
    const r = map[k] || { earned: 0, spent: 0 };
    running += r.earned - r.spent;
    out.push({ date: k, label: k.slice(5), earned: r.earned, spent: r.spent, balance: running });
  }
  return out;
}));
app.get('/api/stats/categories', wrap(async (req) => categoryTotals(await resolveChildId(req))));

// ---------- 任务 CRUD（按 family_id 强隔离） ----------
app.get('/api/tasks', wrap(async (req) => {
  const fid = await resolveFamilyId(req);
  return db.all(
    `SELECT * FROM tasks WHERE family_id = ? ${req.query.all ? '' : 'AND active = 1'} ORDER BY category, id`,
    [fid]
  );
}));
function validTask(b) {
  const category = str(b.category, '分类', 20);
  if (!CATEGORIES.includes(category)) throw new HttpError(400, `分类必须是：${CATEGORIES.join('/')}`);
  return [str(b.name, '任务名称', 40), category, intIn(b.points, '分值', 1, 100), (b.icon || '⭐').toString().slice(0, 4), (b.description || '').toString().slice(0, 200), b.active === 0 || b.active === false ? 0 : 1];
}
app.post('/api/tasks', wrap(async (req, res) => {
  const u = await actor(req, 'admin');
  const fid = u.family_id || 1;
  const v = validTask(req.body || {});
  const id = (await db.run('INSERT INTO tasks (name, category, points, icon, description, active, family_id) VALUES (?,?,?,?,?,?,?)', [...v, fid])).lastInsertRowid;
  await audit(u, `新增任务：${v[0]}（${v[1]} ${v[2]} 分）`, 'task');
  res.status(201);
  return db.get('SELECT * FROM tasks WHERE id = ?', [id]);
}));
app.put('/api/tasks/:id', wrap(async (req) => {
  const u = await actor(req, 'admin');
  const fid = u.family_id || 1;
  const old = await db.get('SELECT * FROM tasks WHERE id = ? AND family_id = ?', [Number(req.params.id), fid]);
  if (!old) throw new HttpError(404, '任务不存在或无权修改');
  const v = validTask({ ...old, ...req.body });
  await db.run('UPDATE tasks SET name=?, category=?, points=?, icon=?, description=?, active=? WHERE id=?', [...v, old.id]);
  await audit(u, `修改任务：${v[0]}（${old.points} → ${v[2]} 分）`, 'task');
  return db.get('SELECT * FROM tasks WHERE id = ?', [old.id]);
}));
app.delete('/api/tasks/:id', wrap(async (req) => {
  const u = await actor(req, 'admin');
  const fid = u.family_id || 1;
  const old = await db.get('SELECT * FROM tasks WHERE id = ? AND family_id = ?', [Number(req.params.id), fid]);
  if (!old) throw new HttpError(404, '任务不存在或无权删除');
  await db.run('DELETE FROM tasks WHERE id = ?', [old.id]);
  await audit(u, `删除任务：${old.name}`, 'task');
  return { ok: true, id: old.id };
}));

// ---------- 礼物 CRUD（含实物照片 image_url，按 family_id 强隔离） ----------
app.get('/api/gifts', wrap(async (req) => {
  const cid = await resolveChildId(req);
  const fid = await resolveFamilyId(req);
  const bal = await balance(cid);
  const rows = await db.all(
    `SELECT * FROM gifts WHERE family_id = ? ${req.query.all ? '' : 'AND active = 1'} ORDER BY is_top_wish DESC, cost`,
    [fid]
  );
  return rows.map((g) => ({ ...g, affordable: bal >= g.cost && g.stock > 0, progress: Math.min(100, Math.round((bal / g.cost) * 100)) }));
}));
function validGift(b) {
  if (!['toy', 'privilege'].includes(b.type)) throw new HttpError(400, '礼物类型必须是 toy（实物玩具）或 privilege（愿望特权）');
  return [
    str(b.name, '礼物名称', 40), b.type, intIn(b.cost, '所需积分', 1, 100000), (b.icon || '🎁').toString().slice(0, 4),
    (b.image_url || '').toString().slice(0, 500),
    (b.description || '').toString().slice(0, 200), intIn(b.stock ?? 99, '库存', 0, 9999), b.is_top_wish ? 1 : 0, b.active === 0 || b.active === false ? 0 : 1,
  ];
}
app.post('/api/gifts', wrap(async (req, res) => {
  const u = await actor(req, 'admin');
  const fid = u.family_id || 1;
  const v = validGift(req.body || {});
  if (v[7]) await db.run('UPDATE gifts SET is_top_wish = 0 WHERE family_id = ?', [fid]);
  const id = (await db.run('INSERT INTO gifts (name, type, cost, icon, image_url, description, stock, is_top_wish, active, family_id) VALUES (?,?,?,?,?,?,?,?,?,?)', [...v, fid])).lastInsertRowid;
  await audit(u, `新增礼物：${v[0]}（${v[2]} 分）`, 'gift');
  res.status(201);
  return db.get('SELECT * FROM gifts WHERE id = ?', [id]);
}));
app.put('/api/gifts/:id', wrap(async (req) => {
  const u = await actor(req, 'admin');
  const fid = u.family_id || 1;
  const old = await db.get('SELECT * FROM gifts WHERE id = ? AND family_id = ?', [Number(req.params.id), fid]);
  if (!old) throw new HttpError(404, '礼物不存在或无权修改');
  const v = validGift({ ...old, ...req.body });
  if (v[7]) await db.run('UPDATE gifts SET is_top_wish = 0 WHERE family_id = ? AND id <> ?', [fid, old.id]);
  await db.run('UPDATE gifts SET name=?, type=?, cost=?, icon=?, image_url=?, description=?, stock=?, is_top_wish=?, active=? WHERE id=?', [...v, old.id]);
  await audit(u, `修改礼物：${v[0]}（${old.cost} → ${v[2]} 分）`, 'gift');
  return db.get('SELECT * FROM gifts WHERE id = ?', [old.id]);
}));
app.delete('/api/gifts/:id', wrap(async (req) => {
  const u = await actor(req, 'admin');
  const fid = u.family_id || 1;
  const old = await db.get('SELECT * FROM gifts WHERE id = ? AND family_id = ?', [Number(req.params.id), fid]);
  if (!old) throw new HttpError(404, '礼物不存在或无权删除');
  await db.run('DELETE FROM gifts WHERE id = ?', [old.id]);
  await audit(u, `删除礼物：${old.name}`, 'gift');
  return { ok: true, id: old.id };
}));

// ---------- 父母打分（按当前选中孩子隔离，自动推送至私聊框） ----------
app.post('/api/scores', wrap(async (req, res) => {
  const u = await actor(req, 'parent', 'admin');
  const fid = u.family_id || 1;
  const cid = await resolveChildId(req);
  const child = await getUser(cid);
  const b = req.body || {};
  const task = await db.get('SELECT * FROM tasks WHERE id = ? AND active = 1', [Number(b.taskId)]);
  if (!task) throw new HttpError(404, '任务不存在或已停用');
  const max = Number(await setting('parent_max_task_points', '30', fid));
  const points = intIn(b.points ?? task.points, '分值', 1, max);
  const comment = (b.comment || '').toString().slice(0, 200);
  const log = await db.transaction(async () => {
    const id = (await db.run(
      `INSERT INTO point_logs (child_id, delta, type, category, task_id, description, comment, operator_id, created_at)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [cid, points, 'task', task.category, task.id, task.name, comment, u.id, db.now()]
    )).lastInsertRowid;
    await audit(u, `${u.name}为${child?.name || '孩子'}加 ${points} 分：${task.name}`, 'points', comment);
    await pushDirectEvent(u.id, cid, 'score', `${u.name}为你打分 +${points} 分：${task.name}`, { taskName: task.name, points, comment });
    return db.get('SELECT * FROM point_logs WHERE id = ?', [id]);
  });
  res.status(201);
  return { log, balance: await balance(cid) };
}));

// ---------- 礼物兑换与发奖（按孩子隔离，自动推送至私聊框） ----------
app.get('/api/redemptions', wrap(async (req) => {
  const cid = await resolveChildId(req);
  const params = [cid];
  let where = 'WHERE r.child_id = ?';
  if (req.query.status) { where += ' AND r.status = ?'; params.push(req.query.status); }
  return db.all(
    `SELECT r.*, g.icon, g.image_url, g.type, u.name AS fulfilled_by_name FROM redemptions r
     LEFT JOIN gifts g ON g.id = r.gift_id LEFT JOIN users u ON u.id = r.fulfilled_by
     ${where} ORDER BY CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END, r.created_at DESC`,
    params
  );
}));
app.post('/api/redemptions', wrap(async (req, res) => {
  const u = await actor(req, 'child');
  const cid = u.id;
  const gift = await db.get('SELECT * FROM gifts WHERE id = ? AND active = 1', [Number((req.body || {}).giftId)]);
  if (!gift) throw new HttpError(404, '礼物不存在或已下架');
  if (gift.stock <= 0) throw new HttpError(409, '该礼物库存不足，请换一个心愿吧');
  const bal = await balance(cid);
  if (bal < gift.cost) {
    throw new HttpError(400, `积分不足：兑换「${gift.name}」需要 ${gift.cost} 分，当前仅有 ${bal} 分，还差 ${gift.cost - bal} 分`,
      { code: 'INSUFFICIENT_POINTS', need: gift.cost, balance: bal, short: gift.cost - bal });
  }
  const r = await db.transaction(async () => {
    const t = db.now();
    await db.run(
      `INSERT INTO point_logs (child_id, delta, type, category, description, operator_id, created_at) VALUES (?,?,?,?,?,?,?)`,
      [cid, -gift.cost, 'redeem', '礼物兑换', `兑换心愿：${gift.name}`, u.id, t]
    );
    await db.run('UPDATE gifts SET stock = stock - 1 WHERE id = ?', [gift.id]);
    const id = (await db.run(
      `INSERT INTO redemptions (gift_id, child_id, gift_name, cost, status, created_at) VALUES (?,?,?,?, 'pending', ?)`,
      [gift.id, cid, gift.name, gift.cost, t]
    )).lastInsertRowid;
    await audit(u, `${u.name}兑换心愿：${gift.name}（-${gift.cost} 分）`, 'redeem', '待父母兑现');
    const parent = await db.get(`SELECT id FROM users WHERE family_id = ? AND role = 'parent' ORDER BY id LIMIT 1`, [u.family_id]);
    if (parent) {
      await pushDirectEvent(u.id, parent.id, 'redeem', `${u.name}申请兑换心愿：【${gift.name}】（消耗 ${gift.cost} 分）`, { giftName: gift.name, cost: gift.cost });
    }
    return db.get('SELECT * FROM redemptions WHERE id = ?', [id]);
  });
  res.status(201);
  return { redemption: r, balance: await balance(cid) };
}));
app.post('/api/redemptions/:id/fulfill', wrap(async (req) => {
  const u = await actor(req, 'parent', 'admin');
  const r = await db.get('SELECT * FROM redemptions WHERE id = ?', [Number(req.params.id)]);
  if (!r) throw new HttpError(404, '兑换记录不存在');
  if (r.status === 'fulfilled') throw new HttpError(409, '该心愿已经兑现过了');
  await db.transaction(async () => {
    await db.run(`UPDATE redemptions SET status = 'fulfilled', fulfilled_at = ?, fulfilled_by = ? WHERE id = ?`, [db.now(), u.id, r.id]);
    await audit(u, `确认兑现：${r.gift_name}`, 'redeem', '已发放');
    await pushDirectEvent(u.id, r.child_id, 'fulfill', `${u.name}已确认发放奖励：【${r.gift_name}】`, { giftName: r.gift_name, cost: r.cost });
  });
  return db.get('SELECT * FROM redemptions WHERE id = ?', [r.id]);
}));

// ---------- 动态、点赞、评论、宠爱加分（自动推送至私聊框） ----------
async function postDetail(p, viewerId) {
  const likes = await db.all(`SELECT l.user_id, u.name, u.avatar, u.role FROM post_likes l JOIN users u ON u.id = l.user_id WHERE l.post_id = ? ORDER BY l.id`, [p.id]);
  const comments = await db.all(`SELECT c.*, u.name, u.avatar, u.role FROM comments c JOIN users u ON u.id = c.user_id WHERE c.post_id = ? ORDER BY c.created_at, c.id`, [p.id]);
  const author = await getUser(p.author_id);
  return {
    ...p, author, likes, comments, likeCount: likes.length,
    liked: viewerId ? likes.some((l) => l.user_id === Number(viewerId)) : false,
    bonusTotal: comments.reduce((s, c) => s + Number(c.bonus || 0), 0),
  };
}
app.get('/api/posts', wrap(async (req) => {
  const posts = await db.all('SELECT * FROM posts ORDER BY created_at DESC, id DESC');
  const out = [];
  for (const p of posts) out.push(await postDetail(p, req.header('x-user-id')));
  return out;
}));
app.post('/api/posts', wrap(async (req, res) => {
  const u = await actor(req, 'child');
  const b = req.body || {};
  const content = str(b.content, '动态内容', 300);
  const category = CATEGORIES.includes(b.category) ? b.category : '学习习惯';
  const id = (await db.run(
    'INSERT INTO posts (author_id, content, emoji, category, created_at) VALUES (?,?,?,?,?)',
    [u.id, content, (b.emoji || '🌟').toString().slice(0, 4), category, db.now()]
  )).lastInsertRowid;
  await audit(u, `${u.name}发布表现动态：${content.slice(0, 16)}`, 'post', category);
  res.status(201);
  return postDetail(await db.get('SELECT * FROM posts WHERE id = ?', [id]), u.id);
}));
async function findPost(id) {
  const p = await db.get('SELECT * FROM posts WHERE id = ?', [Number(id)]);
  if (!p) throw new HttpError(404, '动态不存在');
  return p;
}
app.post('/api/posts/:id/like', wrap(async (req) => {
  const u = await actor(req);
  const p = await findPost(req.params.id);
  const ex = await db.get('SELECT id FROM post_likes WHERE post_id = ? AND user_id = ?', [p.id, u.id]);
  if (ex) {
    await db.run('DELETE FROM post_likes WHERE id = ?', [ex.id]);
    await audit(u, `${u.name} 取消点赞动态 #${p.id}`, 'like');
  } else {
    await db.run('INSERT INTO post_likes (post_id, user_id, created_at) VALUES (?,?,?)', [p.id, u.id, db.now()]);
    await audit(u, `${u.name} 点赞了动态 #${p.id}`, 'like');
  }
  return postDetail(p, u.id);
}));
app.post('/api/posts/:id/comments', wrap(async (req, res) => {
  const u = await actor(req);
  const p = await findPost(req.params.id);
  const content = str((req.body || {}).content, '评论内容', 200);
  await db.run('INSERT INTO comments (post_id, user_id, content, bonus, created_at) VALUES (?,?,?,0,?)', [p.id, u.id, content, db.now()]);
  await audit(u, `${u.name} 评论：${content}`, 'comment', `动态 #${p.id}`);
  res.status(201);
  return postDetail(p, u.id);
}));
app.get('/api/grandparent/quota', wrap(async () => grandparentQuota()));
app.post('/api/posts/:id/bonus', wrap(async (req, res) => {
  const u = await actor(req, 'grandparent');
  const p = await findPost(req.params.id);
  const b = req.body || {};
  const points = Number(b.points);
  if (![2, 5].includes(points)) throw new HttpError(400, '宠爱加分只能选择 +2 或 +5 分');
  const q = await grandparentQuota();
  if (points > q.remaining) {
    throw new HttpError(400, `今日宠爱加分额度不足：每日上限 ${q.limit} 分，今天已加 ${q.used} 分，仅剩 ${q.remaining} 分`,
      { code: 'BONUS_LIMIT_EXCEEDED', ...q });
  }
  const content = ((b.comment || '').toString().trim() || `${u.name}的宠爱加分 +${points}，乖孙真棒！`).slice(0, 200);
  await db.transaction(async () => {
    const t = db.now();
    await db.run('INSERT INTO comments (post_id, user_id, content, bonus, created_at) VALUES (?,?,?,?,?)', [p.id, u.id, content, points, t]);
    await db.run(
      `INSERT INTO point_logs (child_id, delta, type, category, description, comment, operator_id, created_at) VALUES (?,?,?,?,?,?,?,?)`,
      [CHILD_ID, points, 'bonus', '宠爱加分', `${u.name}额外宠爱加分`, content, u.id, t]
    );
    await audit(u, `${u.name}为小明额外宠爱加 ${points} 分`, 'bonus', `动态 #${p.id}`);
    await pushDirectEvent(u.id, CHILD_ID, 'bonus', `${u.name}送出宠爱加分 +${points} 分：${content}`, { points });
  });
  res.status(201);
  return { post: await postDetail(p, u.id), quota: await grandparentQuota(), balance: await balance() };
}));

// ---------- 好友排行榜与 PK（仅展示已同意的好友） ----------
async function xiaomingStats() {
  const c = Object.fromEntries((await categoryTotals()).map((x) => [x.category, x.points]));
  const child = await getUser(CHILD_ID);
  return {
    user_id: CHILD_ID, uid_code: child.uid_code, name: child.name, avatar: child.avatar, total: await totalEarned(),
    study: c['学习习惯'], chores: c['家务劳动'], sports: c['运动健康'], sleep: c['早睡早起'], motto: '我要成为宇航员 🚀', isChild: true,
  };
}
async function acceptedFriendsStats() {
  const ids = await getAcceptedFriendIds(CHILD_ID);
  if (!ids.length) return [];
  const rows = await db.all(
    `SELECT f.*, u.uid_code, u.name, u.avatar FROM friend_stats f
     JOIN users u ON u.id = f.user_id WHERE f.user_id IN (${ids.map(() => '?').join(',')})`,
    ids
  );
  return rows.map((f) => ({ ...f, isChild: false }));
}
app.get('/api/friends/leaderboard', wrap(async () => {
  const list = [await xiaomingStats(), ...(await acceptedFriendsStats())];
  return list.sort((a, b) => b.total - a.total).map((x, i) => ({ ...x, rank: i + 1 }));
}));
app.get('/api/friends/compare/:friendId', wrap(async (req) => {
  const f = (await acceptedFriendsStats()).find((x) => x.user_id === Number(req.params.friendId));
  if (!f) throw new HttpError(404, '对方尚未成为你的好友或不存在');
  const me = await xiaomingStats();
  const dims = [['study', '学习'], ['chores', '家务'], ['sports', '运动'], ['sleep', '作息'], ['total', '总积分']].map(([k, label]) => ({
    key: k, label, me: me[k], friend: f[k], winner: me[k] === f[k] ? 'tie' : me[k] > f[k] ? 'me' : 'friend',
  }));
  const meWins = dims.filter((d) => d.winner === 'me').length;
  const fWins = dims.filter((d) => d.winner === 'friend').length;
  const best = dims.filter((d) => d.key !== 'total' && d.winner === 'me').map((d) => d.label);
  const weak = dims.filter((d) => d.key !== 'total' && d.winner === 'friend').map((d) => d.label);
  let verdict;
  if (meWins > fWins) verdict = `小明以 ${meWins}:${fWins} 领先${f.name}！${best.join('、')}是强项，${weak.length ? `${weak.join('、')}还可以向${f.name}学习哦～` : '全面开花，太厉害啦！'}`;
  else if (meWins < fWins) verdict = `${f.name}以 ${fWins}:${meWins} 暂时领先！小明在${weak.join('、')}上要加把劲，${best.length ? `不过${best.join('、')}可是你的王牌 💪` : '一起冲鸭！'}`;
  else verdict = `势均力敌 ${meWins}:${fWins}！小明和${f.name}是最佳拍档，一起进步吧 🤝`;
  return { me, friend: f, dims, score: { me: meWins, friend: fWins }, verdict };
}));

// ---------- 系统设置、KPI 与审计（按 family_id 独立隔离） ----------
app.get('/api/settings', wrap(async (req) => {
  const fid = await resolveFamilyId(req);
  const rows = await db.all('SELECT key, value, label, updated_at FROM family_settings WHERE family_id = ? ORDER BY key', [fid]);
  if (rows.length) return rows;
  return db.all('SELECT key, value, label, updated_at FROM settings ORDER BY key');
}));
app.put('/api/settings', wrap(async (req) => {
  const u = await actor(req, 'admin');
  const fid = u.family_id || 1;
  const b = req.body || {};
  const changes = [];
  async function upsertSetting(key, val, label) {
    const t = db.now();
    await db.run(
      `INSERT INTO family_settings (family_id, key, value, label, updated_at) VALUES (?,?,?,?,?)
       ON CONFLICT (family_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      [fid, key, String(val), label, t]
    );
    if (fid === 1) {
      await db.run(
        `INSERT INTO settings (key, value, label, updated_at) VALUES (?,?,?,?)
         ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        [key, String(val), label, t]
      );
    }
  }
  if (b.grandparent_daily_bonus_limit !== undefined) {
    const v = intIn(b.grandparent_daily_bonus_limit, '爷爷奶奶每日加分上限', 0, 100);
    await upsertSetting('grandparent_daily_bonus_limit', v, '爷爷奶奶每日宠爱加分上限');
    changes.push(`爷爷奶奶每日加分上限 = ${v}`);
  }
  if (b.parent_max_task_points !== undefined) {
    const v = intIn(b.parent_max_task_points, '父母单次打分上限', 1, 100);
    await upsertSetting('parent_max_task_points', v, '父母单次打分最高分值');
    changes.push(`父母单次打分上限 = ${v}`);
  }
  if (b.family_name !== undefined) {
    const v = str(b.family_name, '家庭积分屋名称', 30);
    await upsertSetting('family_name', v, '家庭积分屋名称');
    changes.push(`家庭名称 = ${v}`);
  }
  if (b.auto_approve_threshold !== undefined) {
    const v = intIn(b.auto_approve_threshold, '任务免审核积分阈值', 0, 30);
    await upsertSetting('auto_approve_threshold', v, '孩子主动打卡免审核最高分值（≤此分值秒入账）');
    changes.push(`任务免审核阈值 = ≤${v} 分`);
  }
  if (!changes.length) throw new HttpError(400, '没有可更新的参数');
  await audit(u, `修改系统规则：${changes.join('；')}`, 'config');
  const rows = await db.all('SELECT key, value, label, updated_at FROM family_settings WHERE family_id = ? ORDER BY key', [fid]);
  return rows.length ? rows : db.all('SELECT key, value, label, updated_at FROM settings ORDER BY key');
}));

app.get('/api/admin/kpi', wrap(async (req) => {
  const cid = await resolveChildId(req);
  const fid = await resolveFamilyId(req);
  return {
    balance: await balance(cid),
    totalEarned: await totalEarned(cid),
    weekEarned: Number((await db.get(
      `SELECT COALESCE(SUM(delta),0) AS s FROM point_logs WHERE child_id = ? AND delta > 0 AND created_at >= ?`,
      [cid, db.fmt(new Date(Date.now() - 7 * 864e5))]
    )).s),
    activeTasks: Number((await db.get('SELECT COUNT(*) AS c FROM tasks WHERE family_id = ? AND active = 1', [fid])).c),
    totalTasks: Number((await db.get('SELECT COUNT(*) AS c FROM tasks WHERE family_id = ?', [fid])).c),
    gifts: Number((await db.get('SELECT COUNT(*) AS c FROM gifts WHERE family_id = ? AND active = 1', [fid])).c),
    pendingRedemptions: Number((await db.get(`SELECT COUNT(*) AS c FROM redemptions WHERE child_id = ? AND status = 'pending'`, [cid])).c),
    totalRedemptions: Number((await db.get('SELECT COUNT(*) AS c FROM redemptions WHERE child_id = ?', [cid])).c),
    users: Number((await db.get('SELECT COUNT(*) AS c FROM users WHERE family_id = ?', [fid])).c),
    auditCount: Number((await db.get('SELECT COUNT(*) AS c FROM audit_logs')).c),
    todayActions: Number((await db.get('SELECT COUNT(*) AS c FROM audit_logs WHERE substr(created_at,1,10) = ?', [db.today()])).c),
  };
}));

app.get('/api/audit', wrap(async (req) => {
  const where = [];
  const params = [];
  if (req.query.role) { where.push('actor_role = ?'); params.push(req.query.role); }
  if (req.query.type) { where.push('type = ?'); params.push(req.query.type); }
  const limit = Math.min(Number(req.query.limit) || 200, 1000);
  return db.all(
    `SELECT * FROM audit_logs ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC, id DESC LIMIT ?`,
    [...params, limit]
  );
}));

// ---------- v2 创新模块 1：个性化心愿达成计划器 ----------
async function buildPlanResponse(plan) {
  if (!plan) return null;
  const cid = Number(plan.child_id) || CHILD_ID;
  const gift = await db.get('SELECT * FROM gifts WHERE id = ?', [plan.gift_id]);
  const bal = await balance(cid);
  const todayEarned = Number((await db.get(
    `SELECT COALESCE(SUM(delta),0) AS t FROM point_logs WHERE child_id = ? AND delta > 0 AND substr(created_at,1,10) = ?`,
    [cid, db.today()]
  )).t);
  const crowdfundTotal = Number((await db.get(
    `SELECT COALESCE(SUM(points),0) AS s FROM wish_crowdfunds WHERE child_id = ? AND gift_id = ?`,
    [cid, plan.gift_id]
  )).s);
  let focusAreas = [];
  let taskIds = [];
  try { focusAreas = JSON.parse(plan.focus_areas || '[]'); } catch (_) {}
  try { taskIds = JSON.parse(plan.recommended_task_ids || '[]'); } catch (_) {}
  const recommendedTasks = taskIds.length
    ? await db.all(`SELECT * FROM tasks WHERE id IN (${taskIds.map(() => '?').join(',')}) ORDER BY id`, taskIds)
    : [];
  const remaining = Math.max(0, Number(plan.target_cost) - bal);
  const estimatedDays = remaining === 0 ? 0 : Math.max(1, Math.ceil(remaining / Math.max(1, Number(plan.daily_target))));
  const todayLogs = await db.all(
    `SELECT DISTINCT task_id FROM point_logs WHERE child_id = ? AND type = 'task' AND task_id IS NOT NULL AND substr(created_at,1,10) = ?`,
    [cid, db.today()]
  );
  const doneTaskIds = new Set(todayLogs.map((r) => Number(r.task_id)));
  return {
    ...plan,
    gift: gift || null,
    focusAreas,
    recommendedTasks: recommendedTasks.map((t) => ({ ...t, doneToday: doneTaskIds.has(Number(t.id)) })),
    currentBalance: bal,
    crowdfundTotal,
    remainingPoints: remaining,
    estimatedDays,
    todayEarned,
    todayProgress: Math.min(100, Math.round((todayEarned / Math.max(1, Number(plan.daily_target))) * 100)),
    overallProgress: Math.min(100, Math.round((bal / Math.max(1, Number(plan.target_cost))) * 100)),
  };
}

app.get('/api/wish-plans/active', wrap(async (req) => {
  const cid = await resolveChildId(req);
  const plan = await db.get('SELECT * FROM wish_plans WHERE child_id = ? AND active = 1 ORDER BY id DESC LIMIT 1', [cid]);
  return { plan: await buildPlanResponse(plan) };
}));

app.post('/api/wish-plans', wrap(async (req, res) => {
  const u = await actor(req, 'child', 'parent', 'admin');
  const cid = await resolveChildId(req);
  const fid = await resolveFamilyId(req);
  const b = req.body || {};
  const gift = await db.get('SELECT * FROM gifts WHERE id = ? AND active = 1', [Number(b.giftId)]);
  if (!gift) throw new HttpError(404, '目标心愿礼物不存在');
  const rawAreas = Array.isArray(b.focusAreas) ? b.focusAreas.map(String).filter(Boolean) : ['学习习惯', '家务劳动'];
  const focusAreas = rawAreas.length ? rawAreas.slice(0, 5) : ['学习习惯', '家务劳动'];
  const pace = b.pace === 'sprint' ? 'sprint' : 'relaxed';
  const dailyTarget = pace === 'sprint' ? 30 : 18;
  const motto = (b.motto || `每天坚持打卡，冲向「${gift.name}」！🚀`).toString().trim().slice(0, 80);

  const allTasks = await db.all('SELECT * FROM tasks WHERE family_id = ? AND active = 1 ORDER BY points DESC, id ASC', [fid]);
  const preferredCats = focusAreas.filter((a) => CATEGORIES.includes(a));
  const picked = [];
  const pickedIds = new Set();
  for (const cat of (preferredCats.length ? preferredCats : CATEGORIES)) {
    const match = allTasks.find((t) => t.category === cat && !pickedIds.has(t.id));
    if (match) { picked.push(match); pickedIds.add(match.id); }
  }
  const targetCount = pace === 'sprint' ? 4 : 3;
  for (const t of allTasks) {
    if (picked.length >= targetCount) break;
    if (!pickedIds.has(t.id) && (preferredCats.length === 0 || preferredCats.includes(t.category))) {
      picked.push(t); pickedIds.add(t.id);
    }
  }
  for (const t of allTasks) {
    if (picked.length >= targetCount) break;
    if (!pickedIds.has(t.id)) { picked.push(t); pickedIds.add(t.id); }
  }

  const bal = await balance(cid);
  const remaining = Math.max(0, gift.cost - bal);
  const estimatedDays = remaining === 0 ? 0 : Math.max(1, Math.ceil(remaining / dailyTarget));

  const id = await db.transaction(async () => {
    await db.run('UPDATE wish_plans SET active = 0 WHERE child_id = ?', [cid]);
    await db.run('UPDATE gifts SET is_top_wish = 0 WHERE family_id = ?', [fid]);
    await db.run('UPDATE gifts SET is_top_wish = 1 WHERE id = ?', [gift.id]);
    const pid = (await db.run(
      `INSERT INTO wish_plans (child_id, gift_id, gift_name, target_cost, focus_areas, pace, daily_target, estimated_days, recommended_task_ids, motto, active, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,1,?)`,
      [cid, gift.id, gift.name, gift.cost, JSON.stringify(focusAreas), pace, dailyTarget, estimatedDays, JSON.stringify(picked.map((t) => t.id)), motto, db.now()]
    )).lastInsertRowid;
    await audit(u, `制定心愿计划：${gift.name}（预计 ${estimatedDays} 天，每日目标 ${dailyTarget} 分）`, 'plan', focusAreas.join('、'));
    return pid;
  });
  const plan = await db.get('SELECT * FROM wish_plans WHERE id = ?', [id]);
  res.status(201);
  return { plan: await buildPlanResponse(plan) };
}));

// ---------- v2 创新模块 2：儿童星愿银行（温和激励月息存钱罐 + 信用借贷 + 基金 + 全家众筹） ----------
const SAVINGS_PLANS = {
  7: { rate: 0.02, annual: '到期 +2%', label: '7 天短期体验存（到期 +2%）' },
  30: { rate: 0.05, annual: '月息 5%', label: '30 天月度梦想存（月息 5%）' },
  90: { rate: 0.12, annual: '季息 12%（折合月息 4%）', label: '90 天季度成长存（到期 +12%）' },
};

app.get('/api/bank/savings', wrap(async (req) => {
  const cid = await resolveChildId(req);
  const deposits = await db.all('SELECT * FROM savings_deposits WHERE child_id = ? ORDER BY status ASC, id DESC', [cid]);
  const activePrincipal = deposits.filter((d) => d.status === 'active').reduce((s, d) => s + Number(d.principal), 0);
  const totalEarnedInterest = deposits.filter((d) => d.status === 'matured').reduce((s, d) => s + Number(d.expected_interest), 0);
  return { balance: await balance(cid), activePrincipal, totalEarnedInterest, deposits };
}));

app.post('/api/bank/savings', wrap(async (req, res) => {
  const u = await actor(req, 'child', 'parent', 'admin');
  const cid = await resolveChildId(req);
  const b = req.body || {};
  const termDays = Number(b.termDays);
  const cfg = SAVINGS_PLANS[termDays];
  if (!cfg) throw new HttpError(400, '存款期限只能选 7 天、30 天或 90 天');
  const principal = intIn(b.principal, '存入积分', 20, 5000);
  const bal = await balance(cid);
  if (bal < principal) throw new HttpError(400, `可用余额不足（当前 ${bal} 分，无法存入 ${principal} 分）`);
  const expectedInterest = Math.max(1, Math.round(principal * cfg.rate));
  const nowDate = new Date();
  const maturesDate = new Date(nowDate.getTime() + termDays * 864e5);
  const dep = await db.transaction(async () => {
    const t = db.fmt(nowDate);
    await db.run(
      `INSERT INTO point_logs (child_id, delta, type, category, description, comment, operator_id, created_at)
       VALUES (?,?,?,?,?,?,?,?)`,
      [cid, -principal, 'adjust', '星愿储蓄', `存入星愿定期存单（${termDays} 天，年化 ${cfg.annual}）`, `到期预计收益 +${expectedInterest} 分`, u.id, t]
    );
    const id = (await db.run(
      `INSERT INTO savings_deposits (child_id, principal, term_days, interest_rate, expected_interest, status, created_at, matures_at)
       VALUES (?,?,?,?,?,'active',?,?)`,
      [cid, principal, termDays, cfg.rate, expectedInterest, t, db.fmt(maturesDate)]
    )).lastInsertRowid;
    await audit(u, `开立定期存单 ${principal} 分（${termDays}天，预计利息 +${expectedInterest} 分）`, 'bank');
    return db.get('SELECT * FROM savings_deposits WHERE id = ?', [id]);
  });
  res.status(201);
  return { deposit: dep, balance: await balance(cid) };
}));

app.post('/api/bank/savings/:id/settle', wrap(async (req) => {
  const u = await actor(req, 'child', 'parent', 'admin');
  const dep = await db.get('SELECT * FROM savings_deposits WHERE id = ?', [Number(req.params.id)]);
  if (!dep) throw new HttpError(404, '存单不存在');
  if (dep.status === 'matured') throw new HttpError(409, '该笔存款已经结息取出啦');
  const cid = Number(dep.child_id);
  const totalBack = Number(dep.principal) + Number(dep.expected_interest);
  await db.transaction(async () => {
    const t = db.now();
    await db.run(`UPDATE savings_deposits SET status = 'matured', settled_at = ? WHERE id = ?`, [t, dep.id]);
    await db.run(
      `INSERT INTO point_logs (child_id, delta, type, category, description, comment, operator_id, created_at)
       VALUES (?,?,?,?,?,?,?,?)`,
      [cid, totalBack, 'adjust', '星愿储蓄', `定期存单到期本息到账（本金 ${dep.principal} + 利息 ${dep.expected_interest}）`, '坚持到期拿满定期利息！', u.id, t]
    );
    await audit(u, `结算定期存单 #${dep.id}：返还 ${totalBack} 分（含利息 +${dep.expected_interest}）`, 'bank');
  });
  return { ok: true, totalBack, balance: await balance(cid) };
}));

app.post('/api/bank/savings/:id/early-withdraw', wrap(async (req) => {
  const u = await actor(req, 'child', 'parent', 'admin');
  const dep = await db.get('SELECT * FROM savings_deposits WHERE id = ?', [Number(req.params.id)]);
  if (!dep) throw new HttpError(404, '存单不存在');
  if (dep.status === 'matured') throw new HttpError(409, '该笔存款已结清');
  const cid = Number(dep.child_id);
  const principal = Number(dep.principal);
  await db.transaction(async () => {
    const t = db.now();
    await db.run(`UPDATE savings_deposits SET status = 'matured', expected_interest = 0, settled_at = ? WHERE id = ?`, [t, dep.id]);
    await db.run(
      `INSERT INTO point_logs (child_id, delta, type, category, description, comment, operator_id, created_at)
       VALUES (?,?,?,?,?,?,?,?)`,
      [cid, principal, 'adjust', '星愿储蓄', `定期存单提前支取（全额退还本金 ${principal} 分，按活期 0 息结算）`, '提前支取不扣本金，但会损失定期利息哦！', u.id, t]
    );
    await audit(u, `提前支取存单 #${dep.id}：全额退本 ${principal} 分（按活期计息，放弃定期利息）`, 'bank');
  });
  return { ok: true, back: principal, penalty: 0, balance: await balance(cid) };
}));

async function ensureDefaultFunds() {
  const cnt = Number((await db.get('SELECT COUNT(*) AS c FROM bank_funds')).c);
  if (cnt === 0) {
    const t = db.now();
    await db.run(
      `INSERT INTO bank_funds (code, name, icon, risk_level, description, nav, history_json, updated_at) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING`,
      ['BOND', '稳健国债宝', '🌱', '低风险 · 稳健型', '模拟国债与货币基金，波动极小（日涨跌 -1%~+3%），适合稳健理财启蒙', 1.06, JSON.stringify([{ day: 'D-6', nav: 1.0 }, { day: 'D-5', nav: 1.01 }, { day: 'D-4', nav: 1.02 }, { day: 'D-3', nav: 1.02 }, { day: 'D-2', nav: 1.04 }, { day: 'D-1', nav: 1.05 }, { day: '今日', nav: 1.06 }]), t]
    );
    await db.run(
      `INSERT INTO bank_funds (code, name, icon, risk_level, description, nav, history_json, updated_at) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING`,
      ['TECH', '未来科技探索基金', '🚀', '中风险 · 成长型', '模拟科创股票基金，可能大涨也可能回调（日涨跌 -8%~+12%），学习分散风险', 1.14, JSON.stringify([{ day: 'D-6', nav: 1.0 }, { day: 'D-5', nav: 1.05 }, { day: 'D-4', nav: 0.99 }, { day: 'D-3', nav: 1.07 }, { day: 'D-2', nav: 1.04 }, { day: 'D-1', nav: 1.1 }, { day: '今日', nav: 1.14 }]), t]
    );
  }
}

app.get('/api/bank/overview', wrap(async (req) => {
  await ensureDefaultFunds();
  const cid = await resolveChildId(req);
  const bal = await balance(cid);
  const deposits = await db.all('SELECT * FROM savings_deposits WHERE child_id = ? ORDER BY status ASC, id DESC', [cid]);
  const activePrincipal = deposits.filter((d) => d.status === 'active').reduce((s, d) => s + Number(d.principal), 0);
  const totalEarnedInterest = deposits.filter((d) => d.status === 'matured').reduce((s, d) => s + Number(d.expected_interest), 0);
  const rawFunds = await db.all('SELECT * FROM bank_funds ORDER BY code ASC');
  const holdings = await db.all('SELECT * FROM bank_holdings WHERE child_id = ?', [cid]);
  const hMap = Object.fromEntries(holdings.map((h) => [h.fund_code, h]));

  let fundMarketValue = 0;
  let fundCost = 0;
  const funds = rawFunds.map((f) => {
    let history = [];
    try { history = JSON.parse(f.history_json || '[]'); } catch (_) {}
    const h = hMap[f.code];
    const units = h ? Number(h.units) : 0;
    const costPoints = h ? Number(h.cost_points) : 0;
    const marketValue = units > 0 ? Math.round(units * Number(f.nav)) : 0;
    const profit = marketValue - costPoints;
    fundMarketValue += marketValue;
    fundCost += costPoints;
    return {
      code: f.code,
      name: f.name,
      icon: f.icon,
      risk_level: f.risk_level,
      description: f.description,
      nav: Number(Number(f.nav).toFixed(3)),
      history,
      holding: { units: Number(units.toFixed(2)), costPoints, marketValue, profit },
    };
  });

  const charityLogs = await db.all('SELECT * FROM bank_charity WHERE child_id = ? ORDER BY id DESC LIMIT 20', [cid]);
  const charityTotal = charityLogs.reduce((s, c) => s + Number(c.points), 0);

  const loans = await db.all(
    `SELECT l.*, u.name AS reviewer_name FROM bank_loans l
     LEFT JOIN users u ON u.id = l.reviewed_by
     WHERE l.child_id = ? ORDER BY CASE WHEN l.status IN ('pending_parent','active') THEN 0 ELSE 1 END, l.id DESC LIMIT 20`,
    [cid]
  );
  const repaidCnt = loans.filter((l) => l.status === 'repaid').length;
  const rejectedCnt = loans.filter((l) => l.status === 'rejected').length;
  const activeLoan = loans.find((l) => l.status === 'active') || null;
  const pendingLoan = loans.find((l) => l.status === 'pending_parent') || null;
  const streak = await streakDays(cid);
  const creditScore = Math.max(300, Math.min(850, 650 + repaidCnt * 20 + Math.min(40, streak * 5) - rejectedCnt * 5));
  const creditTier = creditScore >= 750 ? '信用极好' : creditScore >= 650 ? '信用良好' : creditScore >= 600 ? '信用正常' : '需重建信用';
  const earned = await totalEarned(cid);
  const creditLimit = Math.min(80, Math.max(20, Math.round(earned * 0.15)));
  const activeDebt = activeLoan ? Number(activeLoan.total_due) : 0;

  return {
    balance: bal,
    activePrincipal,
    totalEarnedInterest,
    deposits,
    funds,
    fundMarketValue,
    fundCost,
    fundProfit: fundMarketValue - fundCost,
    charityTotal,
    charityLogs,
    loans,
    activeLoan,
    pendingLoan,
    creditScore,
    creditTier,
    creditLimit,
    activeDebt,
    totalNetWorth: bal + activePrincipal + fundMarketValue - activeDebt,
  };
}));

app.post('/api/bank/loans/apply', wrap(async (req, res) => {
  const u = await actor(req, 'child', 'admin');
  const cid = await resolveChildId(req);
  const b = req.body || {};
  const existing = await db.get(`SELECT id FROM bank_loans WHERE child_id = ? AND status IN ('pending_parent','active')`, [cid]);
  if (existing) throw new HttpError(409, '同一时间最多只能有 1 笔在途或待审借款，严禁“以贷养贷”哦！');
  const earned = await totalEarned(cid);
  const creditLimit = Math.min(80, Math.max(20, Math.round(earned * 0.15)));
  const principal = intIn(b.principal, '申请借款分值', 10, creditLimit);
  const termDays = [7, 14].includes(Number(b.termDays)) ? Number(b.termDays) : 7;
  const purpose = str(b.purpose, '借款正当用途与还款计划', 120);
  const rate = 0.05;
  const interest = Math.max(1, Math.round(principal * rate));
  const totalDue = principal + interest;

  const id = (await db.run(
    `INSERT INTO bank_loans (child_id, principal, interest_rate, interest, total_due, purpose, term_days, status, created_at)
     VALUES (?,?,?,?,?,?,?,'pending_parent',?)`,
    [cid, principal, rate, interest, totalDue, purpose, termDays, db.now()]
  )).lastInsertRowid;
  await audit(u, `申请星愿助梦贷 ${principal} 分（待父母风控审批，预计应还 ${totalDue} 分）`, 'bank', purpose);
  await pushFamilyBroadcast(u.id, `💳 ${u.name}向星愿银行提交了小额助梦贷申请（借 ${principal} 分，需还 ${totalDue} 分），用途：“${purpose}”，请爸爸妈妈审核是否放款！`, 'system');
  res.status(201);
  return { loan: await db.get('SELECT * FROM bank_loans WHERE id = ?', [id]) };
}));

app.post('/api/bank/loans/:id/review', wrap(async (req) => {
  const u = await actor(req, 'parent', 'admin');
  const loan = await db.get('SELECT * FROM bank_loans WHERE id = ?', [Number(req.params.id)]);
  if (!loan) throw new HttpError(404, '借款申请不存在');
  if (loan.status !== 'pending_parent') throw new HttpError(409, '该借款申请已审批');
  const cid = Number(loan.child_id);
  const b = req.body || {};
  const approve = b.action !== 'reject';
  const comment = (b.comment || (approve ? '用途合理，批准小额周转，记得按时还款攒信用分！' : '建议先靠自己攒够积分再兑换，不轻易借钱哦！')).toString().trim().slice(0, 120);
  await db.transaction(async () => {
    const nowDate = new Date();
    const t = db.fmt(nowDate);
    const dueAt = db.fmt(new Date(nowDate.getTime() + Number(loan.term_days) * 864e5));
    await db.run(
      `UPDATE bank_loans SET status = ?, reviewed_by = ?, review_comment = ?, reviewed_at = ?, due_at = ? WHERE id = ?`,
      [approve ? 'active' : 'rejected', u.id, comment, t, approve ? dueAt : null, loan.id]
    );
    if (approve) {
      await db.run(
        `INSERT INTO point_logs (child_id, delta, type, category, description, comment, operator_id, created_at)
         VALUES (?,?,?,?,?,?,?,?)`,
        [cid, Number(loan.principal), 'adjust', '星愿信贷', `星愿助梦贷放款 +${loan.principal} 分（到期应还 ${loan.total_due} 分）`, comment, u.id, t]
      );
      await audit(u, `批准助梦贷 #${loan.id} 放款 +${loan.principal} 分`, 'bank', comment);
      await pushDirectEvent(u.id, cid, 'system', `🏦 ${u.name}批准了你的小额助梦贷 +${loan.principal} 分，记得在 ${dueAt.slice(0, 10)} 前偿还 ${loan.total_due} 分哦！`);
    } else {
      await audit(u, `拒绝助梦贷 #${loan.id} 申请`, 'bank', comment);
      await pushDirectEvent(u.id, cid, 'system', `💬 ${u.name}暂未批准本次借款：“${comment}”`);
    }
  });
  return { loan: await db.get('SELECT * FROM bank_loans WHERE id = ?', [loan.id]), balance: await balance(cid) };
}));

app.post('/api/bank/loans/:id/repay', wrap(async (req) => {
  const u = await actor(req, 'child', 'parent', 'admin');
  const loan = await db.get('SELECT * FROM bank_loans WHERE id = ?', [Number(req.params.id)]);
  if (!loan) throw new HttpError(404, '借款记录不存在');
  if (loan.status !== 'active') throw new HttpError(409, '该笔借款无需还款');
  const cid = Number(loan.child_id);
  const bal = await balance(cid);
  const totalDue = Number(loan.total_due);
  if (bal < totalDue) throw new HttpError(400, `活期余额不足：需偿还 ${totalDue} 分（含利息 ${loan.interest} 分），当前仅有 ${bal} 分`);
  await db.transaction(async () => {
    const t = db.now();
    await db.run(`UPDATE bank_loans SET status = 'repaid', repaid_at = ? WHERE id = ?`, [t, loan.id]);
    await db.run(
      `INSERT INTO point_logs (child_id, delta, type, category, description, comment, operator_id, created_at)
       VALUES (?,?,?,?,?,?,?,?)`,
      [cid, -totalDue, 'adjust', '星愿信贷', `按时结清星愿助梦贷 -${totalDue} 分（本金 ${loan.principal} + 利息 ${loan.interest}）`, '守信履约！个人信用分 +20', u.id, t]
    );
    await audit(u, `结清星愿助梦贷 #${loan.id}（-${totalDue} 分），信用分 +20`, 'bank');
    await pushFamilyBroadcast(u.id, `🏅 ${u.name}按时还清了星愿银行借款（${totalDue} 分），守信履约，个人信用分 +20！`, 'system');
  });
  return { ok: true, balance: await balance(cid) };
}));

app.post('/api/bank/funds/buy', wrap(async (req, res) => {
  await ensureDefaultFunds();
  const u = await actor(req, 'child', 'parent', 'admin');
  const cid = await resolveChildId(req);
  const b = req.body || {};
  const fund = await db.get('SELECT * FROM bank_funds WHERE code = ?', [String(b.code || '')]);
  if (!fund) throw new HttpError(404, '基金产品不存在');
  const points = intIn(b.points, '申购积分', 10, 2000);
  const bal = await balance(cid);
  if (bal < points) throw new HttpError(400, `活期余额不足：申购需要 ${points} 分，当前仅有 ${bal} 分`);
  const addUnits = points / Number(fund.nav);
  await db.transaction(async () => {
    const t = db.now();
    await db.run(
      `INSERT INTO point_logs (child_id, delta, type, category, description, comment, operator_id, created_at)
       VALUES (?,?,?,?,?,?,?,?)`,
      [cid, -points, 'adjust', '星愿基金', `申购「${fund.name}」${points} 分`, `成交净值 ${Number(fund.nav).toFixed(2)}`, u.id, t]
    );
    const old = await db.get('SELECT * FROM bank_holdings WHERE child_id = ? AND fund_code = ?', [cid, fund.code]);
    if (old) {
      await db.run(
        'UPDATE bank_holdings SET units = ?, cost_points = ?, updated_at = ? WHERE id = ?',
        [Number(old.units) + addUnits, Number(old.cost_points) + points, t, old.id]
      );
    } else {
      await db.run(
        'INSERT INTO bank_holdings (child_id, fund_code, units, cost_points, updated_at) VALUES (?,?,?,?,?)',
        [cid, fund.code, addUnits, points, t]
      );
    }
    await audit(u, `申购模拟基金「${fund.name}」${points} 分（净值 ${Number(fund.nav).toFixed(2)}）`, 'bank');
  });
  res.status(201);
  return { ok: true, balance: await balance(cid) };
}));

app.post('/api/bank/funds/sell', wrap(async (req) => {
  await ensureDefaultFunds();
  const u = await actor(req, 'child', 'parent', 'admin');
  const cid = await resolveChildId(req);
  const b = req.body || {};
  const fund = await db.get('SELECT * FROM bank_funds WHERE code = ?', [String(b.code || '')]);
  if (!fund) throw new HttpError(404, '基金产品不存在');
  const h = await db.get('SELECT * FROM bank_holdings WHERE child_id = ? AND fund_code = ?', [cid, fund.code]);
  if (!h || Number(h.units) <= 0.001) throw new HttpError(400, '当前未持有该基金份额');
  const proceeds = Math.max(1, Math.round(Number(h.units) * Number(fund.nav)));
  const profit = proceeds - Number(h.cost_points);
  await db.transaction(async () => {
    const t = db.now();
    await db.run('UPDATE bank_holdings SET units = 0, cost_points = 0, updated_at = ? WHERE id = ?', [t, h.id]);
    await db.run(
      `INSERT INTO point_logs (child_id, delta, type, category, description, comment, operator_id, created_at)
       VALUES (?,?,?,?,?,?,?,?)`,
      [cid, proceeds, 'adjust', '星愿基金', `赎回「${fund.name}」到账 ${proceeds} 分`, `本次投资${profit >= 0 ? '盈利 +' : '亏损 '}${profit} 分`, u.id, t]
    );
    await audit(u, `赎回模拟基金「${fund.name}」：收回 ${proceeds} 分（盈亏 ${profit >= 0 ? '+' : ''}${profit}）`, 'bank');
  });
  return { ok: true, proceeds, profit, balance: await balance(cid) };
}));

app.post('/api/bank/funds/next-day', wrap(async (req) => {
  await ensureDefaultFunds();
  await actor(req);
  const funds = await db.all('SELECT * FROM bank_funds ORDER BY code ASC');
  const changes = [];
  for (const f of funds) {
    const deltaPct = f.code === 'BOND'
      ? (-0.002 + Math.random() * 0.007)
      : (-0.025 + Math.random() * 0.057);
    const nextNav = Math.max(0.55, Number((Number(f.nav) * (1 + deltaPct)).toFixed(3)));
    let hist = [];
    try { hist = JSON.parse(f.history_json || '[]'); } catch (_) {}
    const nextSeq = hist.length + 1;
    const updatedHist = [...hist.slice(-6).map((x, idx) => ({ day: `T-${6 - idx}`, nav: x.nav })), { day: '今日', nav: nextNav }];
    await db.run('UPDATE bank_funds SET nav = ?, history_json = ?, updated_at = ? WHERE code = ?', [nextNav, JSON.stringify(updatedHist), db.now(), f.code]);
    changes.push({ code: f.code, name: f.name, pct: Math.round(deltaPct * 1000) / 10, nav: nextNav, seq: nextSeq });
  }
  return { ok: true, changes };
}));

app.post('/api/bank/charity', wrap(async (req, res) => {
  const u = await actor(req, 'child', 'parent', 'admin');
  const cid = await resolveChildId(req);
  const b = req.body || {};
  const targetName = str(b.targetName || '给爷爷奶奶买水果基金', '公益目标', 40);
  const points = intIn(b.points, '捐赠积分', 5, 500);
  const bal = await balance(cid);
  if (bal < points) throw new HttpError(400, `活期余额不足：捐赠需要 ${points} 分，当前仅有 ${bal} 分，不能透支哦！`);
  const message = (b.message || `${u.name}向家庭爱心公益罐捐出 ${points} 分，学会分享与感恩！`).toString().trim().slice(0, 120);
  await db.transaction(async () => {
    const t = db.now();
    await db.run(
      `INSERT INTO point_logs (child_id, delta, type, category, description, comment, operator_id, created_at)
       VALUES (?,?,?,?,?,?,?,?)`,
      [cid, -points, 'redeem', '爱心公益', `家庭爱心罐：${targetName}`, message, u.id, t]
    );
    await db.run('INSERT INTO bank_charity (child_id, target_name, points, message, created_at) VALUES (?,?,?,?,?)', [cid, targetName, points, message, t]);
    await audit(u, `向家庭爱心公益罐「${targetName}」捐赠 ${points} 分`, 'bank', message);
    await pushFamilyBroadcast(u.id, `❤️ ${u.name}向家庭爱心公益罐【${targetName}】捐出 ${points} 星愿分：“${message}”`, 'system');
  });
  res.status(201);
  return { ok: true, balance: await balance(cid) };
}));

app.get('/api/crowdfund', wrap(async (req) => {
  const cid = await resolveChildId(req);
  const fid = await resolveFamilyId(req);
  let giftId = Number(req.query.giftId || 0);
  let gift = giftId ? await db.get('SELECT * FROM gifts WHERE id = ?', [giftId]) : null;
  if (!gift) {
    gift = (await db.get('SELECT * FROM gifts WHERE family_id = ? AND is_top_wish = 1 AND active = 1 ORDER BY id LIMIT 1', [fid])) ||
      (await db.get('SELECT * FROM gifts WHERE family_id = ? AND active = 1 ORDER BY cost DESC LIMIT 1', [fid]));
  }
  if (!gift) return { gift: null, totalBoost: 0, balance: await balance(cid), records: [] };
  const records = await db.all(
    `SELECT c.*, u.name AS supporter_name, u.avatar AS supporter_avatar, u.role AS supporter_role
     FROM wish_crowdfunds c JOIN users u ON u.id = c.supporter_id
     WHERE c.child_id = ? AND c.gift_id = ? ORDER BY c.id DESC`,
    [cid, gift.id]
  );
  const totalBoost = records.reduce((s, r) => s + Number(r.points), 0);
  return { gift, totalBoost, balance: await balance(cid), records };
}));

app.post('/api/crowdfund', wrap(async (req, res) => {
  const u = await actor(req, 'parent', 'grandparent', 'admin');
  const cid = await resolveChildId(req);
  const fid = await resolveFamilyId(req);
  const child = await getUser(cid);
  const b = req.body || {};
  let gift = b.giftId ? await db.get('SELECT * FROM gifts WHERE id = ?', [Number(b.giftId)]) : null;
  if (!gift) gift = await db.get('SELECT * FROM gifts WHERE family_id = ? AND is_top_wish = 1 AND active = 1 ORDER BY id LIMIT 1', [fid]);
  if (!gift) throw new HttpError(404, '未找到心愿礼物');
  const points = intIn(b.points, '助力积分', 5, 50);
  if (u.role === 'grandparent') {
    const q = await grandparentQuota();
    if (points > q.remaining) {
      throw new HttpError(400, `今日长辈助力额度不足：每日上限 ${q.limit} 分，今天已送出 ${q.used} 分，仅剩 ${q.remaining} 分`);
    }
  }
  const message = (b.message || `${u.name}为「${gift.name}」助力 +${points} 星光！`).toString().trim().slice(0, 120);
  const rec = await db.transaction(async () => {
    const t = db.now();
    const id = (await db.run(
      'INSERT INTO wish_crowdfunds (gift_id, child_id, supporter_id, points, message, created_at) VALUES (?,?,?,?,?,?)',
      [gift.id, cid, u.id, points, message, t]
    )).lastInsertRowid;
    await db.run(
      `INSERT INTO point_logs (child_id, delta, type, category, description, comment, operator_id, created_at)
       VALUES (?,?,?,?,?,?,?,?)`,
      [cid, points, 'bonus', '心愿众筹', `${u.name}助力头号心愿：${gift.name}`, message, u.id, t]
    );
    await audit(u, `${u.name}为${child?.name || '孩子'}心愿「${gift.name}」众筹助力 +${points} 分`, 'crowdfund', message);
    await pushFamilyBroadcast(u.id, `🌟 ${u.name}为${child?.name || '孩子'}的头号心愿【${gift.name}】众筹助力 +${points} 分：“${message}”`, 'bonus', { giftName: gift.name, points });
    return db.get('SELECT * FROM wish_crowdfunds WHERE id = ?', [id]);
  });
  res.status(201);
  return { record: rec, balance: await balance(cid) };
}));

// ---------- v2 创新模块 3：星愿幸运扭蛋盲盒 ----------
const GACHA_COST = 20;
app.get('/api/gacha/prizes', wrap(async (req) => db.all(`SELECT * FROM gacha_prizes ${req.query.all ? '' : 'WHERE active = 1'} ORDER BY id`)));
app.post('/api/gacha/prizes', wrap(async (req, res) => {
  const u = await actor(req, 'admin', 'parent');
  const b = req.body || {};
  const name = str(b.name, '奖品名称', 40);
  const rarity = ['common', 'rare', 'epic'].includes(b.rarity) ? b.rarity : 'common';
  const weight = intIn(b.weight ?? 20, '权重', 1, 100);
  const rewardPoints = intIn(b.reward_points ?? 0, '返还积分', 0, 100);
  const id = (await db.run(
    'INSERT INTO gacha_prizes (name, icon, rarity, weight, reward_points, description, active) VALUES (?,?,?,?,?,?,1)',
    [name, (b.icon || '🎁').toString().slice(0, 4), rarity, weight, rewardPoints, (b.description || '').toString().slice(0, 120)]
  )).lastInsertRowid;
  await audit(u, `新增扭蛋奖品：${name}`, 'gacha');
  res.status(201);
  return db.get('SELECT * FROM gacha_prizes WHERE id = ?', [id]);
}));
app.delete('/api/gacha/prizes/:id', wrap(async (req) => {
  const u = await actor(req, 'admin', 'parent');
  const old = await db.get('SELECT * FROM gacha_prizes WHERE id = ?', [Number(req.params.id)]);
  if (!old) throw new HttpError(404, '扭蛋奖品不存在');
  await db.run('DELETE FROM gacha_prizes WHERE id = ?', [old.id]);
  await audit(u, `删除扭蛋奖品：${old.name}`, 'gacha');
  return { ok: true, id: old.id };
}));

app.get('/api/gacha/logs', wrap(async (req) => {
  const cid = await resolveChildId(req);
  return db.all(
    `SELECT g.*, u.name AS fulfilled_by_name FROM gacha_logs g
     LEFT JOIN users u ON u.id = g.fulfilled_by
     WHERE g.child_id = ? ORDER BY g.id DESC LIMIT 30`,
    [cid]
  );
}));

app.post('/api/gacha/draw', wrap(async (req, res) => {
  const u = await actor(req, 'child', 'admin');
  const cid = await resolveChildId(req);
  const bal = await balance(cid);
  if (bal < GACHA_COST) {
    throw new HttpError(400, `积分不足：每次扭蛋需要 ${GACHA_COST} 分，当前仅有 ${bal} 分`);
  }
  const prizes = await db.all('SELECT * FROM gacha_prizes WHERE active = 1');
  if (!prizes.length) throw new HttpError(400, '扭蛋奖池为空，请管理员先配置奖品');
  const totalWeight = prizes.reduce((s, p) => s + Number(p.weight || 10), 0);
  let r = Math.random() * totalWeight;
  let chosen = prizes[0];
  for (const p of prizes) {
    r -= Number(p.weight || 10);
    if (r <= 0) { chosen = p; break; }
  }
  const draw = await db.transaction(async () => {
    const t = db.now();
    await db.run(
      `INSERT INTO point_logs (child_id, delta, type, category, description, comment, operator_id, created_at)
       VALUES (?,?,?,?,?,?,?,?)`,
      [cid, -GACHA_COST, 'redeem', '幸运扭蛋', `星愿扭蛋机抽盲盒：获得「${chosen.name}」`, chosen.description || '', u.id, t]
    );
    const isAutoFulfill = Number(chosen.reward_points) > 0;
    if (isAutoFulfill) {
      await db.run(
        `INSERT INTO point_logs (child_id, delta, type, category, description, comment, operator_id, created_at)
         VALUES (?,?,?,?,?,?,?,?)`,
        [cid, Number(chosen.reward_points), 'bonus', '幸运扭蛋', `扭蛋中奖积分返还：${chosen.name}`, '欧皇附体！', u.id, t]
      );
    }
    const id = (await db.run(
      `INSERT INTO gacha_logs (child_id, prize_id, prize_name, prize_icon, rarity, cost, reward_points, status, created_at, fulfilled_at)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [cid, chosen.id, chosen.name, chosen.icon, chosen.rarity, GACHA_COST, Number(chosen.reward_points || 0), isAutoFulfill ? 'fulfilled' : 'pending', t, isAutoFulfill ? t : null]
    )).lastInsertRowid;
    await audit(u, `扭蛋抽奖（-${GACHA_COST}分）：抽中「${chosen.name}」`, 'gacha');
    return db.get('SELECT * FROM gacha_logs WHERE id = ?', [id]);
  });
  res.status(201);
  return { draw, prize: chosen, balance: await balance(cid) };
}));

app.post('/api/gacha/logs/:id/fulfill', wrap(async (req) => {
  const u = await actor(req, 'parent', 'admin');
  const row = await db.get('SELECT * FROM gacha_logs WHERE id = ?', [Number(req.params.id)]);
  if (!row) throw new HttpError(404, '扭蛋记录不存在');
  if (row.status === 'fulfilled') throw new HttpError(409, '该扭蛋奖品已核销');
  await db.run(`UPDATE gacha_logs SET status = 'fulfilled', fulfilled_at = ?, fulfilled_by = ? WHERE id = ?`, [db.now(), u.id, row.id]);
  await audit(u, `核销扭蛋奖品：${row.prize_name}`, 'gacha');
  return db.get('SELECT * FROM gacha_logs WHERE id = ?', [row.id]);
}));

// ---------- v2 创新模块 4：亲子双人协力任务（按 family_id 强隔离） ----------
app.get('/api/coop', wrap(async (req) => {
  const fid = await resolveFamilyId(req);
  return db.all(
    `SELECT c.*, u1.name AS requester_name, u2.name AS confirmer_name
     FROM coop_tasks c
     LEFT JOIN users u1 ON u1.id = c.requested_by
     LEFT JOIN users u2 ON u2.id = c.confirmed_by
     WHERE c.family_id = ?
     ORDER BY CASE WHEN c.status = 'pending_parent' THEN 0 WHEN c.status = 'open' THEN 1 ELSE 2 END, c.id`,
    [fid]
  );
}));

app.post('/api/coop/:id/request', wrap(async (req) => {
  const u = await actor(req, 'child', 'admin');
  const task = await db.get('SELECT * FROM coop_tasks WHERE id = ?', [Number(req.params.id)]);
  if (!task) throw new HttpError(404, '亲子协力任务不存在');
  if (task.status === 'completed') throw new HttpError(409, '该协力任务已完成');
  const note = ((req.body || {}).note || `${u.name}邀请家人一起完成「${task.title}」！`).toString().trim().slice(0, 120);
  await db.run(
    `UPDATE coop_tasks SET status = 'pending_parent', requested_by = ?, requested_at = ?, note = ? WHERE id = ?`,
    [u.id, db.now(), note, task.id]
  );
  await audit(u, `发起亲子协力打卡：${task.title}`, 'coop', note);
  await pushFamilyBroadcast(u.id, `🤝 ${u.name}发起了亲子协力任务【${task.title}】：“${note}”，请${task.partner_role}一起确认领取双倍星光！`, 'system');
  return db.get('SELECT * FROM coop_tasks WHERE id = ?', [task.id]);
}));

app.post('/api/coop/:id/confirm', wrap(async (req) => {
  const u = await actor(req, 'parent', 'grandparent', 'admin');
  const cid = await resolveChildId(req);
  const child = await getUser(cid);
  const task = await db.get('SELECT * FROM coop_tasks WHERE id = ?', [Number(req.params.id)]);
  if (!task) throw new HttpError(404, '亲子协力任务不存在');
  if (task.status === 'completed') throw new HttpError(409, '该协力任务已确认发放奖励');
  await db.transaction(async () => {
    const t = db.now();
    await db.run(
      `UPDATE coop_tasks SET status = 'completed', confirmed_by = ?, confirmed_at = ? WHERE id = ?`,
      [u.id, t, task.id]
    );
    await db.run(
      `INSERT INTO point_logs (child_id, delta, type, category, description, comment, operator_id, created_at)
       VALUES (?,?,?,?,?,?,?,?)`,
      [cid, Number(task.double_points), 'task', '运动健康', `亲子协力双倍奖励：${task.title}`, `${u.name}确认共同完成，双倍星光！`, u.id, t]
    );
    await audit(u, `确认亲子协力完成：${task.title}（双倍 +${task.double_points} 分）`, 'coop');
    await pushFamilyBroadcast(u.id, `🎉 ${u.name}与${child?.name || '孩子'}共同完成了亲子协力挑战【${task.title}】，触发双倍星光 +${task.double_points} 分！`, 'score', { taskName: task.title, points: task.double_points });
  });
  return { task: await db.get('SELECT * FROM coop_tasks WHERE id = ?', [task.id]), balance: await balance(cid) };
}));

app.post('/api/coop/:id/reset', wrap(async (req) => {
  const u = await actor(req, 'parent', 'admin');
  const task = await db.get('SELECT * FROM coop_tasks WHERE id = ?', [Number(req.params.id)]);
  if (!task) throw new HttpError(404, '亲子协力任务不存在');
  await db.run(
    `UPDATE coop_tasks SET status = 'open', requested_by = NULL, requested_at = NULL, confirmed_by = NULL, confirmed_at = NULL, note = '' WHERE id = ?`,
    [task.id]
  );
  await audit(u, `重置亲子协力任务：${task.title}`, 'coop');
  return db.get('SELECT * FROM coop_tasks WHERE id = ?', [task.id]);
}));

app.post('/api/grandparent/quick-adjust', wrap(async (req, res) => {
  const u = await actor(req, 'grandparent', 'parent', 'admin');
  const b = req.body || {};
  const delta = Number(b.delta);
  if (!Number.isInteger(delta) || delta === 0 || delta < -10 || delta > 10) {
    throw new HttpError(400, '快捷调分范围应在 -10 到 +10 之间（且不能为 0）');
  }
  const item = str(b.item, '项目名称', 40);
  if (delta > 0 && u.role === 'grandparent') {
    const q = await grandparentQuota();
    if (delta > q.remaining) {
      throw new HttpError(400, `今日宠爱加分额度不足：每日上限 ${q.limit} 分，今天已加 ${q.used} 分，仅剩 ${q.remaining} 分`);
    }
  }
  const bal = await balance();
  if (delta < 0 && bal + delta < 0) {
    throw new HttpError(400, `小明当前只有 ${bal} 分，不能扣成负数哦`);
  }
  await db.transaction(async () => {
    const t = db.now();
    await db.run(
      `INSERT INTO point_logs (child_id, delta, type, category, description, comment, operator_id, created_at)
       VALUES (?,?,?,?,?,?,?,?)`,
      [CHILD_ID, delta, delta > 0 ? 'bonus' : 'adjust', delta > 0 ? '宠爱加分' : '长辈提醒', `${u.name}：${item}`, delta > 0 ? '长辈大字模式快捷夸奖' : '长辈温馨提醒', u.id, t]
    );
    await audit(u, `${u.name}${delta > 0 ? '加' : '扣'} ${Math.abs(delta)} 分：${item}`, delta > 0 ? 'bonus' : 'points');
    await pushDirectEvent(u.id, CHILD_ID, delta > 0 ? 'bonus' : 'system', `${u.name}（${item}）：${delta > 0 ? '+' : ''}${delta} 分`, { points: delta });
  });
  res.status(201);
  return { ok: true, balance: await balance(), quota: await grandparentQuota() };
}));

// ---------- v3 创新模块：孩子心愿提案 + 管理员私聊直批 / 家庭群半数投票自动加入心愿计划 ----------
async function getFamilyVoterCount() {
  const child = await getUser(CHILD_ID);
  if (!child || !child.family_id) return 2;
  const row = await db.get(`SELECT COUNT(*) AS c FROM users WHERE family_id = ? AND role <> 'child'`, [child.family_id]);
  return Math.max(1, Number(row ? row.c : 2));
}

async function approveProposalInTx(p, approvedByText, actorUser) {
  const t = db.now();
  await db.run('UPDATE gifts SET is_top_wish = 0');
  const giftId = (await db.run(
    `INSERT INTO gifts (name, type, cost, icon, image_url, description, stock, is_top_wish, active)
     VALUES (?,?,?,?,?,?,5,1,1)`,
    [p.name, p.type, Number(p.suggested_cost), p.icon || '🎁', '', p.reason || `${p.name}（孩子自主提案通过）`]
  )).lastInsertRowid;

  // 自动加入孩子的当前心愿达成计划
  const allTasks = await db.all('SELECT id FROM tasks WHERE active = 1 ORDER BY points DESC LIMIT 3');
  const bal = await balance();
  const rem = Math.max(0, Number(p.suggested_cost) - bal);
  const estDays = rem === 0 ? 0 : Math.max(1, Math.ceil(rem / 20));
  await db.run('UPDATE wish_plans SET active = 0 WHERE child_id = ?', [CHILD_ID]);
  await db.run(
    `INSERT INTO wish_plans (child_id, gift_id, gift_name, target_cost, focus_areas, pace, daily_target, estimated_days, recommended_task_ids, motto, active, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,1,?)`,
    [CHILD_ID, giftId, p.name, Number(p.suggested_cost), JSON.stringify(['学习习惯', '家务劳动', '家庭互动']), 'relaxed', 20, estDays, JSON.stringify(allTasks.map((x) => x.id)), `心愿提案通过啦！冲向「${p.name}」！`, t]
  );

  await db.run(
    `UPDATE wish_proposals SET status = 'approved', approved_by = ?, created_gift_id = ?, decided_at = ? WHERE id = ?`,
    [approvedByText, giftId, t, p.id]
  );
  await audit(actorUser, `心愿提案「${p.name}」已通过（${approvedByText}）并加入心愿计划`, 'gift');
  await pushFamilyBroadcast(actorUser.id, `🎉 喜报！小明的心愿提案【${p.name}】（${p.suggested_cost} 分）已通过「${approvedByText}」，正式上架心愿兑换屋并加入心愿计划！`, 'system');
  await pushDirectEvent(actorUser.id, CHILD_ID, 'system', `🎉 你的心愿提案【${p.name}】已通过（${approvedByText}），已自动加入你的心愿计划！`);
  return giftId;
}

app.get('/api/wish-proposals', wrap(async (req) => {
  const viewerId = Number(req.header('x-user-id') || 0);
  const totalVoters = await getFamilyVoterCount();
  const requiredVotes = Math.max(1, Math.ceil(totalVoters / 2));
  const list = await db.all(
    `SELECT p.*, u.name AS child_name, u.avatar AS child_avatar
     FROM wish_proposals p LEFT JOIN users u ON u.id = p.child_id
     ORDER BY CASE WHEN p.status = 'pending' THEN 0 ELSE 1 END, p.id DESC`
  );
  const out = [];
  for (const p of list) {
    const votes = await db.all(
      `SELECT v.*, u.name AS voter_name, u.avatar AS voter_avatar, u.role AS voter_role
       FROM wish_proposal_votes v JOIN users u ON u.id = v.voter_id
       WHERE v.proposal_id = ? ORDER BY v.id ASC`,
      [p.id]
    );
    const agreeCount = votes.filter((v) => v.vote === 'agree').length;
    const rejectCount = votes.filter((v) => v.vote === 'reject').length;
    const myVote = votes.find((v) => v.voter_id === viewerId)?.vote || null;
    out.push({ ...p, votes, agreeCount, rejectCount, totalVoters, requiredVotes, myVote });
  }
  return out;
}));

app.post('/api/wish-proposals', wrap(async (req, res) => {
  const u = await actor(req, 'child', 'parent', 'admin');
  const b = req.body || {};
  const name = str(b.name, '心愿名称', 40);
  const type = b.type === 'privilege' ? 'privilege' : 'toy';
  const suggestedCost = intIn(b.suggestedCost ?? 150, '期望积分', 20, 5000);
  const icon = (b.icon || (type === 'toy' ? '🧸' : '👑')).toString().slice(0, 4);
  const reason = (b.reason || '我一定会认真完成任务攒积分的！').toString().trim().slice(0, 160);

  const id = await db.transaction(async () => {
    const t = db.now();
    const pid = (await db.run(
      `INSERT INTO wish_proposals (child_id, name, type, suggested_cost, icon, reason, status, created_at)
       VALUES (?,?,?,?,?,?,'pending',?)`,
      [CHILD_ID, name, type, suggestedCost, icon, reason, t]
    )).lastInsertRowid;
    await audit(u, `提交新心愿提案：${name}（期望 ${suggestedCost} 分）`, 'gift', reason);
    // 1. 私聊通知管理员
    const adminUser = await db.get(`SELECT id FROM users WHERE role = 'admin' OR is_family_admin = 1 ORDER BY id LIMIT 1`);
    if (adminUser && adminUser.id !== u.id) {
      await pushDirectEvent(u.id, adminUser.id, 'redeem', `✨ ${u.name}向您提交了新心愿申请：【${name}】（期望 ${suggestedCost} 分），理由：“${reason}”。请在心愿提案中审批！`, { giftName: name, cost: suggestedCost });
    }
    // 2. 家庭群发起民主投票播报
    await pushFamilyBroadcast(u.id, `🗳️ ${u.name}在家庭群发起了新心愿投票：【${name}】（期望 ${suggestedCost} 分），理由：“${reason}”。管理员直接通过或家庭成员半数同意即可加入心愿计划！`, 'system');
    return pid;
  });
  res.status(201);
  return db.get('SELECT * FROM wish_proposals WHERE id = ?', [id]);
}));

app.post('/api/wish-proposals/:id/vote', wrap(async (req) => {
  const u = await actor(req, 'parent', 'grandparent', 'admin');
  const p = await db.get('SELECT * FROM wish_proposals WHERE id = ?', [Number(req.params.id)]);
  if (!p) throw new HttpError(404, '心愿提案不存在');
  if (p.status !== 'pending') throw new HttpError(409, '该心愿提案已经结束表决');
  const vote = (req.body || {}).vote === 'reject' ? 'reject' : 'agree';
  const comment = ((req.body || {}).comment || (vote === 'agree' ? `${u.name}投了赞成票！` : `${u.name}建议再商量一下`)).toString().slice(0, 100);

  const totalVoters = await getFamilyVoterCount();
  const requiredVotes = Math.max(1, Math.ceil(totalVoters / 2));

  let autoApproved = false;
  await db.transaction(async () => {
    const ex = await db.get('SELECT id FROM wish_proposal_votes WHERE proposal_id = ? AND voter_id = ?', [p.id, u.id]);
    if (ex) {
      await db.run('UPDATE wish_proposal_votes SET vote = ?, comment = ?, created_at = ? WHERE id = ?', [vote, comment, db.now(), ex.id]);
    } else {
      await db.run('INSERT INTO wish_proposal_votes (proposal_id, voter_id, vote, comment, created_at) VALUES (?,?,?,?,?)', [p.id, u.id, vote, comment, db.now()]);
    }
    const agreeCnt = Number((await db.get(`SELECT COUNT(*) AS c FROM wish_proposal_votes WHERE proposal_id = ? AND vote = 'agree'`, [p.id])).c);
    if (agreeCnt >= requiredVotes) {
      autoApproved = true;
      await approveProposalInTx(p, `家庭群半数同意 (${agreeCnt}/${totalVoters} 票)`, u);
    }
  });
  return { ok: true, autoApproved, proposal: await db.get('SELECT * FROM wish_proposals WHERE id = ?', [p.id]) };
}));

app.post('/api/wish-proposals/:id/admin-decide', wrap(async (req) => {
  const u = await actor(req, 'admin');
  const p = await db.get('SELECT * FROM wish_proposals WHERE id = ?', [Number(req.params.id)]);
  if (!p) throw new HttpError(404, '心愿提案不存在');
  if (p.status !== 'pending') throw new HttpError(409, '该心愿提案已处理');
  const action = (req.body || {}).action === 'reject' ? 'reject' : 'approve';
  await db.transaction(async () => {
    if (action === 'approve') {
      await approveProposalInTx(p, `管理员 ${u.name} 直接批准`, u);
    } else {
      await db.run(`UPDATE wish_proposals SET status = 'rejected', approved_by = ?, decided_at = ? WHERE id = ?`, [`管理员 ${u.name} 暂缓`, db.now(), p.id]);
      await pushDirectEvent(u.id, CHILD_ID, 'system', `关于心愿提案【${p.name}】：管理员 ${u.name} 建议先完成当前小目标，下次再申请哦～`);
    }
  });
  return { ok: true, proposal: await db.get('SELECT * FROM wish_proposals WHERE id = ?', [p.id]) };
}));

// ---------- v4 创新模块：星愿超级仓库 + 亲子趣味砍价协商（分差 <= 阈值自动均值成交上架） ----------
async function finalizeNegotiationInTx(neg, finalCost, reasonText, actorUser, historyArr) {
  const t = db.now();
  const giftId = (await db.run(
    `INSERT INTO gifts (name, type, cost, icon, image_url, description, stock, is_top_wish, active)
     VALUES (?,?,?,?,?,?,5,0,1)`,
    [neg.name, neg.type, Number(finalCost), neg.icon || '🎁', neg.image_url || '', neg.description || `${neg.name}（亲子砍价成交）`]
  )).lastInsertRowid;

  await db.run(
    `UPDATE wish_negotiations SET status = 'agreed', final_cost = ?, deal_reason = ?, created_gift_id = ?, history_json = ?, settled_at = ? WHERE id = ?`,
    [Number(finalCost), reasonText, giftId, JSON.stringify(historyArr), t, neg.id]
  );
  await audit(actorUser, `亲子砍价成交：「${neg.name}」最终定价 ${finalCost} 分（${reasonText}）`, 'gift');
  await pushFamilyBroadcast(actorUser.id, `🤝 砍价成交喜报！心愿【${neg.name}】以 ${finalCost} 分正式达成共识（${reasonText}），已自动加入小明的心愿兑换屋！`, 'system');
  const otherUid = actorUser.role === 'child'
    ? ((await db.get(`SELECT id FROM users WHERE role IN ('parent','admin') ORDER BY id LIMIT 1`))?.id || 3)
    : CHILD_ID;
  await pushDirectEvent(actorUser.id, otherUid, 'redeem', `🎉 心愿【${neg.name}】砍价成功，最终成交价 ${finalCost} 分（${reasonText}），已上架心愿兑换屋！`, { giftName: neg.name, cost: finalCost });
  return giftId;
}

app.get('/api/negotiations', wrap(async () => {
  const rows = await db.all(
    `SELECT * FROM wish_negotiations ORDER BY CASE WHEN status = 'negotiating' THEN 0 ELSE 1 END, id DESC`
  );
  return rows.map((r) => {
    let history = [];
    try { history = JSON.parse(r.history_json || '[]'); } catch (_) {}
    const diff = (r.parent_offer !== null && r.parent_offer !== undefined)
      ? Math.abs(Number(r.parent_offer) - Number(r.child_offer))
      : null;
    return { ...r, history, diff };
  });
}));

app.post('/api/negotiations', wrap(async (req, res) => {
  const u = await actor(req, 'child', 'parent', 'admin');
  const b = req.body || {};
  const name = str(b.name, '愿望名称', 40);
  const category = (b.category || '玩具积木').toString().slice(0, 20);
  const type = b.type === 'privilege' ? 'privilege' : 'toy';
  const refCost = intIn(b.refCost ?? 100, '参考积分', 10, 5000);
  const childOffer = intIn(b.offer ?? Math.max(10, Math.round(refCost * 0.8)), '期望出价', 10, 5000);
  const threshold = intIn(b.threshold ?? 15, '自动成交阈值', 5, 50);
  const icon = (b.icon || '🎁').toString().slice(0, 4);
  const imageUrl = (b.imageUrl || '').toString().slice(0, 300);
  const description = (b.description || '').toString().slice(0, 200);
  const msg = (b.message || `我从星愿仓库挑中了「${name}」（参考 ${refCost} 分），我想出 ${childOffer} 分，大家觉得可以吗？`).toString().slice(0, 140);

  const history = [{ by: 'child', name: u.name, price: childOffer, msg, at: db.now() }];
  const id = await db.transaction(async () => {
    const t = db.now();
    const nid = (await db.run(
      `INSERT INTO wish_negotiations (child_id, name, category, type, icon, image_url, description, ref_cost, child_offer, parent_offer, threshold, last_by, status, history_json, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,NULL,?,'child','negotiating',?,?)`,
      [CHILD_ID, name, category, type, icon, imageUrl, description, refCost, childOffer, threshold, JSON.stringify(history), t]
    )).lastInsertRowid;
    await audit(u, `从星愿仓库发起砍价：「${name}」出价 ${childOffer} 分（参考 ${refCost} 分）`, 'gift');
    const parent = await db.get(`SELECT id FROM users WHERE role IN ('parent','admin') ORDER BY id LIMIT 1`);
    if (parent && parent.id !== u.id) {
      await pushDirectEvent(u.id, parent.id, 'redeem', `🏷️ ${u.name}从星愿仓库选中【${name}】，开价 ${childOffer} 分（参考 ${refCost} 分）：“${msg}” — 快来砍价协商吧！`, { giftName: name, cost: childOffer });
    }
    await pushFamilyBroadcast(u.id, `🏷️ 砍价开始！${u.name}想把仓库里的【${name}】加入心愿兑换屋，开价 ${childOffer} 分（差价 ≤ ${threshold} 分自动取均值成交）！`, 'system');
    return nid;
  });
  res.status(201);
  return db.get('SELECT * FROM wish_negotiations WHERE id = ?', [id]);
}));

app.post('/api/negotiations/:id/offer', wrap(async (req) => {
  const u = await actor(req, 'child', 'parent', 'grandparent', 'admin');
  const neg = await db.get('SELECT * FROM wish_negotiations WHERE id = ?', [Number(req.params.id)]);
  if (!neg) throw new HttpError(404, '砍价记录不存在');
  if (neg.status !== 'negotiating') throw new HttpError(409, '该心愿砍价已结束');
  const b = req.body || {};
  const price = intIn(b.price, '报价积分', 10, 5000);
  const side = u.role === 'child' ? 'child' : 'parent';
  const msg = (b.message || (side === 'child' ? `${u.name}还价到 ${price} 分，求同意～` : `${u.name}出价 ${price} 分，这个很公道吧！`)).toString().slice(0, 140);

  let history = [];
  try { history = JSON.parse(neg.history_json || '[]'); } catch (_) {}
  history.push({ by: side, name: u.name, price, msg, at: db.now() });

  const nextChildOffer = side === 'child' ? price : Number(neg.child_offer);
  const nextParentOffer = side === 'parent' ? price : (neg.parent_offer !== null && neg.parent_offer !== undefined ? Number(neg.parent_offer) : null);

  let autoAgreed = false;
  let finalCost = null;
  let dealReason = '';

  await db.transaction(async () => {
    await db.run(
      `UPDATE wish_negotiations SET child_offer = ?, parent_offer = ?, last_by = ?, history_json = ? WHERE id = ?`,
      [nextChildOffer, nextParentOffer, side, JSON.stringify(history), neg.id]
    );
    if (nextParentOffer !== null) {
      const diff = Math.abs(nextParentOffer - nextChildOffer);
      if (diff === 0) {
        autoAgreed = true;
        finalCost = nextChildOffer;
        dealReason = `双方达成完全共识 ${finalCost} 分`;
      } else if (diff <= Number(neg.threshold)) {
        autoAgreed = true;
        finalCost = Math.round((nextChildOffer + nextParentOffer) / 2);
        dealReason = `双方报价差仅 ${diff} 分（≤ 阈值 ${neg.threshold} 分），系统自动取均值 ${finalCost} 分成交`;
      }
    }
    if (autoAgreed) {
      await finalizeNegotiationInTx(neg, finalCost, dealReason, u, history);
    } else {
      const otherUid = side === 'child'
        ? ((await db.get(`SELECT id FROM users WHERE role IN ('parent','admin') ORDER BY id LIMIT 1`))?.id || 3)
        : CHILD_ID;
      await pushDirectEvent(u.id, otherUid, 'text', `⚖️ 砍价回合：【${neg.name}】${u.name}最新报价 ${price} 分：“${msg}”`);
    }
  });
  return { ok: true, autoAgreed, finalCost, dealReason, negotiation: await db.get('SELECT * FROM wish_negotiations WHERE id = ?', [neg.id]) };
}));

app.post('/api/negotiations/:id/accept', wrap(async (req) => {
  const u = await actor(req, 'child', 'parent', 'grandparent', 'admin');
  const neg = await db.get('SELECT * FROM wish_negotiations WHERE id = ?', [Number(req.params.id)]);
  if (!neg) throw new HttpError(404, '砍价记录不存在');
  if (neg.status !== 'negotiating') throw new HttpError(409, '该心愿砍价已结束');
  const side = u.role === 'child' ? 'child' : 'parent';
  const agreedPrice = side === 'child'
    ? (neg.parent_offer !== null && neg.parent_offer !== undefined ? Number(neg.parent_offer) : Number(neg.child_offer))
    : Number(neg.child_offer);
  let history = [];
  try { history = JSON.parse(neg.history_json || '[]'); } catch (_) {}
  history.push({ by: side, name: u.name, price: agreedPrice, msg: `🤝 ${u.name}爽快同意按 ${agreedPrice} 分成交！`, at: db.now() });
  await db.transaction(async () => {
    await finalizeNegotiationInTx(neg, agreedPrice, `${u.name}直接同意对方报价 ${agreedPrice} 分`, u, history);
  });
  return { ok: true, finalCost: agreedPrice };
}));

// ---------- v3/v6 创新模块 5：孩子主动任务打卡（支持实拍凭证照片 + 按家庭阈值免审秒入账 / 高分进父母待办审核） ----------
app.get('/api/checkins', wrap(async (req) => {
  const cid = await resolveChildId(req);
  const fid = await resolveFamilyId(req);
  const threshold = Number(await setting('auto_approve_threshold', '6', fid));
  const items = await db.all(
    `SELECT c.*, u.name AS reviewer_name, t.icon AS task_icon
     FROM task_checkins c
     LEFT JOIN users u ON u.id = c.reviewed_by
     LEFT JOIN tasks t ON t.id = c.task_id
     WHERE c.child_id = ?
     ORDER BY CASE WHEN c.status = 'pending' THEN 0 ELSE 1 END, c.id DESC
     LIMIT 30`,
    [cid]
  );
  return { autoApproveThreshold: threshold, items };
}));

app.post('/api/checkins', wrap(async (req, res) => {
  const u = await actor(req, 'child', 'admin');
  const cid = await resolveChildId(req);
  const fid = await resolveFamilyId(req);
  const b = req.body || {};
  const task = await db.get('SELECT * FROM tasks WHERE id = ? AND active = 1', [Number(b.taskId)]);
  if (!task) throw new HttpError(404, '任务不存在或已停用');
  const note = (b.note || `我完成了「${task.name}」！`).toString().trim().slice(0, 160);
  const proofImageUrl = (b.proofImageUrl || '').toString().trim().slice(0, 500) || null;
  const threshold = Number(await setting('auto_approve_threshold', '6', fid));
  const isAuto = Number(task.points) <= threshold;

  const checkin = await db.transaction(async () => {
    const t = db.now();
    const id = (await db.run(
      `INSERT INTO task_checkins (child_id, task_id, task_name, category, points, note, proof_image_url, status, review_comment, created_at, reviewed_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [
        cid, task.id, task.name, task.category, task.points, note, proofImageUrl,
        isAuto ? 'auto_approved' : 'pending',
        isAuto ? `≤${threshold}分日常小任务，系统自动信任通过` : null,
        t, isAuto ? t : null,
      ]
    )).lastInsertRowid;

    if (isAuto) {
      await db.run(
        `INSERT INTO point_logs (child_id, delta, type, category, task_id, description, comment, operator_id, created_at)
         VALUES (?,?,?,?,?,?,?,?,?)`,
        [cid, task.points, 'task', task.category, task.id, `自主打卡(免审)：${task.name}`, note, u.id, t]
      );
      await audit(u, `自主打卡免审秒入账 +${task.points} 分：${task.name}`, 'checkin', note);
    } else {
      await audit(u, `提交高分任务打卡待审（+${task.points} 分）：${task.name}`, 'checkin', note);
    }
    return db.get('SELECT * FROM task_checkins WHERE id = ?', [id]);
  });

  res.status(201);
  return { checkin, autoApproved: isAuto, threshold, balance: await balance(cid) };
}));

app.post('/api/checkins/:id/review', wrap(async (req) => {
  const u = await actor(req, 'parent', 'admin');
  const item = await db.get('SELECT * FROM task_checkins WHERE id = ?', [Number(req.params.id)]);
  if (!item) throw new HttpError(404, '打卡记录不存在');
  if (item.status !== 'pending') throw new HttpError(409, '该打卡记录已处理');
  const cid = Number(item.child_id);
  const b = req.body || {};
  const action = b.action === 'reject' ? 'reject' : 'approve';
  const comment = (b.comment || (action === 'approve' ? '表现很棒，审核通过！' : '再认真检查一下哦，加油！')).toString().trim().slice(0, 120);

  await db.transaction(async () => {
    const t = db.now();
    await db.run(
      `UPDATE task_checkins SET status = ?, reviewed_by = ?, review_comment = ?, reviewed_at = ? WHERE id = ?`,
      [action === 'approve' ? 'approved' : 'rejected', u.id, comment, t, item.id]
    );
    if (action === 'approve') {
      await db.run(
        `INSERT INTO point_logs (child_id, delta, type, category, task_id, description, comment, operator_id, created_at)
         VALUES (?,?,?,?,?,?,?,?,?)`,
        [cid, item.points, 'task', item.category, item.task_id, `打卡审核通过：${item.task_name}`, comment, u.id, t]
      );
      await audit(u, `审核通过打卡「${item.task_name}」（+${item.points} 分）`, 'checkin', comment);
      await pushDirectEvent(u.id, cid, 'score', `${u.name}通过了你的打卡「${item.task_name}」，入账 +${item.points} 分！`, { taskName: item.task_name, points: item.points, comment });
    } else {
      await audit(u, `退回打卡「${item.task_name}」并鼓励`, 'checkin', comment);
    }
  });
  return { item: await db.get('SELECT * FROM task_checkins WHERE id = ?', [item.id]), balance: await balance(cid) };
}));

// ---------- v3 创新模块 6：五维成长诊断 + 家庭经济健康度仪表盘 + CSV 账单导出 ----------
app.get('/api/analytics/economy', wrap(async (req) => {
  const cid = await resolveChildId(req);
  const fid = await resolveFamilyId(req);
  const bal = await balance(cid);
  const earned = await totalEarned(cid);
  const spent = Number((await db.get(`SELECT COALESCE(-SUM(delta),0) AS s FROM point_logs WHERE child_id = ? AND delta < 0`, [cid])).s);
  const savingsActive = Number((await db.get(`SELECT COALESCE(SUM(principal),0) AS s FROM savings_deposits WHERE child_id = ? AND status = 'active'`, [cid])).s);
  const crowdfundTotal = Number((await db.get(`SELECT COALESCE(SUM(points),0) AS s FROM wish_crowdfunds WHERE child_id = ?`, [cid])).s);
  const coopCompleted = Number((await db.get(`SELECT COUNT(*) AS c FROM coop_tasks WHERE family_id = ? AND status = 'completed'`, [fid])).c);
  const coopPoints = Number((await db.get(`SELECT COALESCE(SUM(double_points),0) AS s FROM coop_tasks WHERE family_id = ? AND status = 'completed'`, [fid])).s);
  const weekEarned = Number((await db.get(
    `SELECT COALESCE(SUM(delta),0) AS s FROM point_logs WHERE child_id = ? AND delta > 0 AND created_at >= ?`,
    [cid, db.fmt(new Date(Date.now() - 7 * 864e5))]
  )).s);
  const pendingCheckins = Number((await db.get(`SELECT COUNT(*) AS c FROM task_checkins WHERE child_id = ? AND status = 'pending'`, [cid])).c);

  const cats = await categoryTotals(cid);
  const radar = [
    ...cats.map((c) => ({ subject: c.category, score: Math.min(100, Math.round((c.points / 150) * 100)), raw: c.points })),
    { subject: '亲子互动', score: Math.min(100, Math.round(((coopPoints + crowdfundTotal) / 100) * 100)), raw: coopPoints + crowdfundTotal },
  ];
  const sortedCats = [...cats].sort((a, b) => b.points - a.points);
  const strongest = sortedCats[0];
  const weakest = sortedCats[sortedCats.length - 1];

  const redeemRate = earned > 0 ? Math.round((spent / earned) * 100) : 0;
  const savingsRate = (bal + savingsActive) > 0 ? Math.round((savingsActive / (bal + savingsActive)) * 100) : 0;
  const liquidRatio = earned > 0 ? Math.round((bal / earned) * 100) : 0;
  let healthStatus = '健康平衡';
  let healthLevel = 'good';
  let economyAdvice = '积分发行、储蓄与心愿消耗处于健康区间，激励动力充足！';
  if (liquidRatio > 72) {
    healthStatus = '轻度通胀预警';
    healthLevel = 'warn';
    economyAdvice = '孩子账户滞留积分偏高，建议上架新心愿或引导存入星愿存钱罐以防激励钝化。';
  } else if (bal < 30 && savingsActive === 0) {
    healthStatus = '余额偏紧';
    healthLevel = 'tight';
    economyAdvice = '可用积分较少，建议父母安排一次亲子双倍协力任务提振积极性。';
  }

  const diagnosis = `本周累计获得 +${weekEarned} 星愿分！在四维习惯中，「${strongest?.category}」表现最亮眼（累计 ${strongest?.points} 分），「${weakest?.category}」还有较大提升空间（累计 ${weakest?.points} 分）。建议下周优先安排 1~2 项「${weakest?.category}」小任务，并保持储蓄习惯！`;

  return {
    balance: bal,
    totalEarned: earned,
    totalSpent: spent,
    savingsActive,
    crowdfundTotal,
    coopCompleted,
    weekEarned,
    pendingCheckins,
    redeemRate,
    savingsRate,
    liquidRatio,
    healthStatus,
    healthLevel,
    economyAdvice,
    radar,
    diagnosis,
    strongestCategory: strongest?.category || '学习习惯',
    weakestCategory: weakest?.category || '早睡早起',
  };
}));

app.get('/api/export/logs.csv', async (req, res, next) => {
  try {
    const cid = await resolveChildId(req);
    const rows = await db.all(
      `SELECT l.id, l.created_at, l.type, l.category, l.description, l.delta, l.comment, u.name AS operator_name
       FROM point_logs l LEFT JOIN users u ON u.id = l.operator_id
       WHERE l.child_id = ? ORDER BY l.created_at DESC, l.id DESC`,
      [cid]
    );
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['序号', '时间', '类型', '分类', '事项说明', '积分变动', '评语备注', '操作人'];
    const lines = [header.join(','), ...rows.map((r) => [r.id, r.created_at, r.type, r.category, r.description, r.delta, r.comment, r.operator_name].map(esc).join(','))];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="starwish-point-logs.csv"');
    res.send('\uFEFF' + lines.join('\r\n'));
  } catch (e) { next(e); }
});

app.use('/api', (req, res) => res.status(404).json({ error: '接口不存在' }));

// ---------- 生产环境静态托管前端打包产物（frontend/dist） ----------
const FRONTEND_DIST = path.join(__dirname, '..', '..', 'frontend', 'dist');
if (fs.existsSync(path.join(FRONTEND_DIST, 'index.html'))) {
  app.use(express.static(FRONTEND_DIST));
  app.get('*', (req, res) => {
    res.sendFile(path.join(FRONTEND_DIST, 'index.html'));
  });
}

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: err.message || '服务器内部错误', ...(err.extra || {}) });
});

db.init().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[server] 星愿积分屋服务已启动: http://localhost:${PORT} (数据库模式: ${db.getMode()})`);
  });
}).catch((e) => {
  console.error('数据库初始化失败', e);
  process.exit(1);
});
