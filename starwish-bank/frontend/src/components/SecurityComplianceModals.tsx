import { useState } from 'react';
import { AlertTriangle, CheckCircle2, KeyRound, Mail, ShieldCheck, Trash2 } from 'lucide-react';
import { api } from '../api';
import type { User } from '../types';
import { Modal } from './common';

// ================= 1. 《用户协议》与《儿童个人信息与隐私保护政策》弹窗 =================
export function LegalModal({
  open,
  tab,
  onClose,
}: {
  open: boolean;
  tab: 'terms' | 'privacy';
  onClose: () => void;
}) {
  const [cur, setCur] = useState<'terms' | 'privacy'>(tab);

  return (
    <Modal open={open} onClose={onClose} title={cur === 'terms' ? '📜 星愿积分屋《用户服务协议》' : '🛡️ 《儿童个人信息与隐私保护政策》'} wide>
      <div className="mb-3 flex gap-2">
        <button
          type="button"
          onClick={() => setCur('terms')}
          className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${cur === 'terms' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'}`}
        >
          用户服务协议
        </button>
        <button
          type="button"
          onClick={() => setCur('privacy')}
          className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${cur === 'privacy' ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-600'}`}
        >
          儿童隐私保护政策
        </button>
      </div>

      {cur === 'terms' ? (
        <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-2 text-xs leading-6 text-slate-600">
          <p className="font-bold text-slate-800">更新日期：2026 年 12 月 ｜ 运营团队：星愿筑梦小队（浙江理工大学）</p>
          <p><b>1. 服务性质</b>：星愿积分屋（StarWish Bank）是一款面向家庭亲子成长激励与儿童财商启蒙的公益教学与家庭协作软件。系统内的“星愿积分”“模拟储蓄”“模拟基金”“小额助梦贷”均仅用于家庭内部习惯激励与财商教育，不涉及任何真实人民币充值、提现或金融交易。</p>
          <p><b>2. 多家庭数据隔离</b>：每个家庭通过唯一的 6 位邀请码建立独立的私有空间（按 <code>family_id</code> 与 <code>child_id</code> 强隔离）。家庭管理员（父母/监护人）可自主配置任务分值、心愿商城与审核阈值。</p>
          <p><b>3. 账号与安全</b>：所有用户密码均采用 <b>scrypt 随机加盐单向哈希</b>加密存储，登录态采用 <b>HS256 加密 JWT Token</b> 防伪造签发。请勿将家庭邀请码或密码泄露给陌生人。</p>
          <p><b>4. 内容规范</b>：用户在打卡凭证照片、礼物实物图及家庭聊天中上传的内容应健康向上，禁止上传违法违规或侵犯他人隐私的图片。</p>
          <p><b>5. 账号注销</b>：用户或监护人可随时在右上角「安全与注销」中验证密码后永久注销账号并一键彻底清除个人业务数据。</p>
        </div>
      ) : (
        <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-2 text-xs leading-6 text-slate-600">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
            <b>监护人特别提示：</b>本软件严格遵循《中华人民共和国个人信息保护法》及《儿童个人信息网络保护规定》。未满 14 周岁儿童注册和使用本软件，应当在父母或其他监护人的知情同意与指导下进行。
          </div>
          <p><b>1. 我们收集哪些信息</b>：仅收集运行所必需的最小化信息——账号昵称、角色、加盐加密后的密码哈希、可选绑定邮箱（仅用于找回密码）、家庭内任务打卡记录与自主上传的作业/玩具照片。</p>
          <p><b>2. 数据存储与隔离</b>：所有数据加密存储于 Supabase 云端 PostgreSQL 与对象存储桶中。不同家庭的任务、礼物、账本、存款与打卡照片彼此隔离，绝不向第三方出售或用于商业广告推送。</p>
          <p><b>3. 监护人的权利（查看、更正与一键清除）</b>：监护人可随时通过家庭管理后台查看孩子的积分流水与上传凭证；如不再使用，可随时点击「账号安全与注销」执行<b>一键永久注销与个人数据彻底清除</b>，云端将级联删除该账号下的流水、打卡、存单、借款、动态与聊天记录。</p>
          <p><b>4. 联系我们</b>：如对儿童隐私保护有任何疑问，请联系星愿筑梦小队（浙江理工大学软件工程课程项目组）。</p>
        </div>
      )}
    </Modal>
  );
}

// ================= 2. 忘记密码（邮箱验证码重置）弹窗 =================
export function ForgotPasswordModal({
  open,
  onClose,
  onResetDone,
}: {
  open: boolean;
  onClose: () => void;
  onResetDone: (msg: string) => void;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const [account, setAccount] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [sandboxHint, setSandboxHint] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const sendCode = async () => {
    setBusy(true); setErr(''); setSandboxHint('');
    try {
      const r = await api.post<{ message: string; sandboxCode?: string; provider?: string }>('/auth/forgot-password', {
        account: account.trim(),
        email: email.trim() || undefined,
      });
      if (r.sandboxCode) {
        setSandboxHint(`演示沙盒模式（未配置邮箱发信密钥）：本次验证码为 ${r.sandboxCode}`);
        setCode(r.sandboxCode);
      } else {
        setSandboxHint(r.message);
      }
      setStep(2);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const doReset = async () => {
    setBusy(true); setErr('');
    try {
      await api.post('/auth/reset-password', { account: account.trim(), code: code.trim(), newPassword });
      onResetDone('密码已安全重置（scrypt 加密），请用新密码登录！');
      setStep(1); setCode(''); setNewPassword(''); setSandboxHint('');
      onClose();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="📧 邮箱验证码找回密码">
      <div className="space-y-3.5 text-sm">
        <div className="rounded-2xl bg-sky-50 p-3 text-xs text-sky-800">
          已接入 <b>163 / QQ 邮箱 SMTP</b> 真实发信（亦兼容 Resend / Brevo）；验证码将直达你的绑定邮箱，5~10 分钟内有效。
        </div>
        {step === 1 ? (
          <>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">登录账号 / 6 位 ID</label>
              <input className="input" placeholder="请输入你的账号名或 6 位 ID" value={account} onChange={(e) => setAccount(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">接收验证码的邮箱（若注册时已填可留空）</label>
              <input className="input" type="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {err && <div className="rounded-xl bg-rose-50 p-2.5 text-xs text-rose-600">{err}</div>}
            <button disabled={busy} onClick={sendCode} className="btn w-full bg-slate-900 py-3 text-white">
              <Mail className="h-4 w-4" /> 发送 6 位安全验证码
            </button>
          </>
        ) : (
          <>
            {sandboxHint && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs font-bold text-emerald-800">{sandboxHint}</div>}
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">6 位邮箱验证码</label>
              <input className="input font-mono tracking-widest" placeholder="输入 6 位数字验证码" value={code} onChange={(e) => setCode(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">设置新密码（至少 4 位）</label>
              <input className="input" type="password" placeholder="输入新密码" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
            {err && <div className="rounded-xl bg-rose-50 p-2.5 text-xs text-rose-600">{err}</div>}
            <div className="flex gap-2">
              <button type="button" onClick={() => setStep(1)} className="btn bg-slate-100 text-slate-600">返回上一步</button>
              <button disabled={busy} onClick={doReset} className="btn flex-1 bg-emerald-600 text-white">
                <KeyRound className="h-4 w-4" /> 验证并重置密码
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

// ================= 3. 账号安全中心与永久注销（数据一键清除）弹窗 =================
export function AccountSecurityModal({
  open,
  user,
  onClose,
  onDeleted,
  toast,
}: {
  open: boolean;
  user: User;
  onClose: () => void;
  onDeleted: () => void;
  toast: (t: string, k?: 'success' | 'error' | 'info') => void;
}) {
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showLegal, setShowLegal] = useState<'terms' | 'privacy' | null>(null);
  const [busy, setBusy] = useState(false);

  const handleDelete = async () => {
    if (!confirmPwd) return toast('请输入当前登录密码以确认永久注销', 'error');
    if (!confirm(`确定要永久注销账号「${user.name}」并一键彻底清除所有个人积分、打卡、存单与动态数据吗？此操作不可恢复！`)) return;
    setBusy(true);
    try {
      await api.del('/auth/me', { password: confirmPwd });
      toast('账号已永久注销，个人数据已全部从云端清除', 'success');
      setConfirmPwd('');
      onClose();
      onDeleted();
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Modal open={open} onClose={onClose} title="🛡️ 账号安全、隐私合规与注销">
        <div className="space-y-4 text-sm">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5 space-y-1.5 text-xs text-emerald-900">
            <div className="flex items-center gap-1.5 font-extrabold text-sm">
              <ShieldCheck className="h-4 w-4 text-emerald-600" /> 当前会话已开启生产级安全防护
            </div>
            <div className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> 密码存储：Node.js scrypt 随机盐单向哈希加密</div>
            <div className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> 身份鉴权：HS256 加密 JWT Bearer Token 防伪造</div>
            <div className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> 数据隔离：多家庭 <code>family_id</code> + 多孩 <code>child_id</code> 独立隔离</div>
            {user.email && <div className="pt-1 text-emerald-800">已绑定找回邮箱：<b>{user.email}</b></div>}
          </div>

          <div className="flex gap-2">
            <button type="button" onClick={() => setShowLegal('terms')} className="btn flex-1 bg-slate-100 text-xs text-slate-700 hover:bg-slate-200">
              📜 查看《用户服务协议》
            </button>
            <button type="button" onClick={() => setShowLegal('privacy')} className="btn flex-1 bg-slate-100 text-xs text-slate-700 hover:bg-slate-200">
              🛡️ 查看《儿童隐私政策》
            </button>
          </div>

          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 font-extrabold text-rose-700">
              <AlertTriangle className="h-4 w-4" /> 危险操作：账号永久注销与数据一键清除
            </div>
            <p className="text-xs text-rose-700/90 leading-5">
              注销后将立即从 Supabase 云端彻底删除你的账号及名下积分流水、任务打卡、存钱罐、借款、动态与聊天记录，且无法撤销。（演示内置账号受保护禁止注销）
            </p>
            <input
              className="input bg-white text-sm"
              type="password"
              placeholder="请输入当前登录密码以确认注销"
              value={confirmPwd}
              onChange={(e) => setConfirmPwd(e.target.value)}
            />
            <button disabled={busy} onClick={handleDelete} className="btn w-full bg-rose-600 py-2.5 text-xs text-white hover:bg-rose-700">
              <Trash2 className="h-4 w-4" /> 确认永久注销账号并清除全部数据
            </button>
          </div>
        </div>
      </Modal>
      {showLegal && <LegalModal open={true} tab={showLegal} onClose={() => setShowLegal(null)} />}
    </>
  );
}
