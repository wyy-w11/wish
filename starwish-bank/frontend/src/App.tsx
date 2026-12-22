import { useCallback, useEffect, useState } from 'react';
import { Home, KeyRound, LogIn, LogOut, MessageCircle, Shield, Sparkles, UserPlus, Glasses } from 'lucide-react';
import { api, setApiUser } from './api';
import type { Role, User } from './types';
import { THEMES } from './theme';
import { AppCtx, ToastHost, type Toast } from './components/common';
import { ChatModal, FamilyModal, FriendRequestModal } from './components/SocialModals';
import ChildView from './views/ChildView';
import ParentView from './views/ParentView';
import GrandparentView from './views/GrandparentView';
import FriendView from './views/FriendView';
import AdminView from './views/AdminView';

const STORAGE_KEY = 'starwish.userId';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [familyOpen, setFamilyOpen] = useState(false);
  const [friendOpen, setFriendOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [adminMode, setAdminMode] = useState(false);
  const [pendingFriends, setPendingFriends] = useState(0);

  const toast = useCallback((text: string, kind: Toast['kind'] = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);
  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  const loadSession = useCallback(async (uid: number) => {
    setApiUser(uid);
    const res = await api.get<{ user: User; pendingFriends: number }>('/auth/me');
    setUser(res.user);
    setPendingFriends(res.pendingFriends || 0);
    setAdminMode(res.user.role === 'admin');
    localStorage.setItem(STORAGE_KEY, String(res.user.id));
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const saved = Number(localStorage.getItem(STORAGE_KEY));
    if (saved) {
      loadSession(saved).catch(() => {
        localStorage.removeItem(STORAGE_KEY);
        setApiUser(null);
      }).finally(() => setBooting(false));
    } else {
      setBooting(false);
    }
  }, [loadSession]);

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setApiUser(null);
    setUser(null);
    setAdminMode(false);
    toast('已退出当前账号', 'info');
  };

  const toggleSeniorMode = async () => {
    if (!user) return;
    try {
      const next = Number(user.senior_mode) !== 1;
      const updated = await api.put<User>('/users/me/senior-mode', { enabled: next });
      setUser(updated);
      toast(next ? '已开启老年模式（大字号高对比）' : '已关闭老年模式', 'success');
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  if (booting) {
    return <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-sky-100 to-amber-100 text-xl font-bold text-sky-600 animate-pulse">⭐ 星愿积分屋加载中…</div>;
  }

  // 未登录：仅展示干净的登录/注册认证页，绝不暴露其他成员账号列表
  if (!user) {
    return (
      <>
        <AuthScreen
          onAuthed={(u, isNew) => {
            setApiUser(u.id);
            setUser(u);
            setAdminMode(u.role === 'admin');
            localStorage.setItem(STORAGE_KEY, String(u.id));
            toast(isNew ? `注册成功！你的专属 6 位 ID 是 ${u.uid_code}` : `欢迎回来，${u.name}！`, 'success');
            if (isNew && !u.family_id && u.role !== 'friend') {
              setFamilyOpen(true);
            }
          }}
        />
        <ToastHost toasts={toasts} onClose={(id) => setToasts((t) => t.filter((x) => x.id !== id))} />
      </>
    );
  }

  const isSenior = Number(user.senior_mode) === 1;
  const isFamilyAdmin = user.role === 'admin' || Number(user.is_family_admin) === 1;
  const effectiveRole: Role = adminMode && isFamilyAdmin ? 'admin' : user.role;
  const theme = THEMES[effectiveRole];

  return (
    <AppCtx.Provider value={{ user, refreshKey, refresh, toast }}>
      <div className={`min-h-screen transition-colors duration-500 ${theme.page} ${isSenior ? 'senior-mode' : ''}`}>
        <header className={`sticky top-0 z-40 ${theme.header} text-white shadow-lg transition-all duration-500`}>
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/25 text-2xl shadow-inner">⭐</div>
              <div>
                <div className="text-lg font-extrabold leading-tight">星愿积分屋</div>
                <div className="text-[11px] tracking-wider opacity-85">ID: {user.uid_code} · {user.relation || theme.label}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button onClick={toggleSeniorMode} className={`btn px-3 text-sm ${isSenior ? 'bg-amber-300 text-slate-900 font-extrabold' : 'bg-white/20 text-white hover:bg-white/30'}`}>
                <Glasses className="h-4 w-4" />{isSenior ? '老年模式：开' : '老年模式'}
              </button>
              <button onClick={() => setFamilyOpen(true)} className="btn bg-white/20 px-3 text-sm text-white hover:bg-white/30">
                <Home className="h-4 w-4" />家庭{user.family_id ? '' : '(未绑定)'}
              </button>
              {(user.role === 'child' || user.role === 'friend') && (
                <button onClick={() => setFriendOpen(true)} className="btn relative bg-white/20 px-3 text-sm text-white hover:bg-white/30">
                  <UserPlus className="h-4 w-4" />加好友
                  {pendingFriends > 0 && <span className="ml-1 rounded-full bg-rose-500 px-1.5 text-[10px] font-bold">{pendingFriends}</span>}
                </button>
              )}
              <button onClick={() => setChatOpen(true)} className="btn bg-white/20 px-3 text-sm text-white hover:bg-white/30">
                <MessageCircle className="h-4 w-4" />私聊/群聊
              </button>
              {isFamilyAdmin && user.role !== 'admin' && (
                <button onClick={() => setAdminMode(!adminMode)} className={`btn px-3 text-sm ${adminMode ? 'bg-amber-300 text-slate-900' : 'bg-white/20 text-white hover:bg-white/30'}`}>
                  <Shield className="h-4 w-4" />{adminMode ? '返回视角' : '管理后台'}
                </button>
              )}
              <div className="flex items-center gap-1.5 rounded-2xl bg-white/20 px-3 py-1.5">
                <span className="text-xl">{user.avatar}</span>
                <span className="text-sm font-bold">{user.name}</span>
              </div>
              <button onClick={logout} className="btn bg-white/90 px-3 text-sm text-slate-800 hover:bg-white">
                <LogOut className="h-4 w-4" />退出
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6">
          {!user.family_id && user.role !== 'friend' && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <span>🏡 你已完成注册（专属 6 位 ID：<b>{user.uid_code}</b>），请先创建家庭或输入邀请码绑定家庭关系！</span>
              <button onClick={() => setFamilyOpen(true)} className="rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600">立即创建 / 加入家庭</button>
            </div>
          )}
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className={`text-2xl font-extrabold ${theme.accentText}`}>{theme.emoji} {theme.label}</span>
            <span className="rounded-full bg-white/70 px-3 py-1 text-sm text-slate-600 shadow-sm">{theme.subtitle}</span>
            {isSenior && <span className="rounded-full bg-orange-600 px-3 py-1 text-xs font-bold text-white">👴 老年大字模式已开启</span>}
          </div>
          <div key={effectiveRole} className="animate-pop">
            {effectiveRole === 'child' && <ChildView />}
            {effectiveRole === 'parent' && <ParentView />}
            {effectiveRole === 'grandparent' && <GrandparentView />}
            {effectiveRole === 'friend' && <FriendView />}
            {effectiveRole === 'admin' && <AdminView />}
          </div>
        </main>

        <FamilyModal open={familyOpen} user={user} onClose={() => setFamilyOpen(false)} onUpdated={(u) => { if (u) setUser(u); refresh(); }} toast={toast} />
        <FriendRequestModal open={friendOpen} user={user} onClose={() => setFriendOpen(false)} onChanged={() => { loadSession(user.id); refresh(); }} toast={toast} />
        <ChatModal open={chatOpen} user={user} onClose={() => setChatOpen(false)} toast={toast} />
        <ToastHost toasts={toasts} onClose={(id) => setToasts((t) => t.filter((x) => x.id !== id))} />
      </div>
    </AppCtx.Provider>
  );
}

// 独立登录 / 注册页面（严禁列出任何其他用户账号信息）
function AuthScreen({ onAuthed }: { onAuthed: (u: User, isNew: boolean) => void }) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'child' | 'parent' | 'grandparent' | 'friend'>('child');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submitLogin = async () => {
    setBusy(true); setErr('');
    try {
      const u = await api.post<User>('/auth/login', { account: account.trim(), password });
      onAuthed(u, false);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };

  const submitRegister = async () => {
    setBusy(true); setErr('');
    try {
      const u = await api.post<User>('/auth/register', { username: account.trim(), name: name.trim() || account.trim(), password, role });
      onAuthed(u, true);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };

  const ROLES: { k: 'child' | 'parent' | 'grandparent' | 'friend'; icon: string; label: string; desc: string }[] = [
    { k: 'child', icon: '👦', label: '孩子', desc: '攒积分换心愿，用 6 位 ID 加好友' },
    { k: 'parent', icon: '👩', label: '父母', desc: '表现打分评价与心愿发奖审核' },
    { k: 'grandparent', icon: '👵', label: '爷爷奶奶', desc: '自动开启老年模式，大字点赞加分' },
    { k: 'friend', icon: '👧', label: '小伙伴', desc: '好友排行榜 PK 与伙伴群聊互动' },
  ];

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-sky-100 via-amber-50 to-orange-100 p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl border border-white/80">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-sky-500 to-amber-400 text-4xl text-white shadow-lg">⭐</div>
          <h1 className="text-2xl font-extrabold text-slate-800">星愿积分屋</h1>
          <p className="mt-1 text-xs text-slate-500">StarWish Bank · 请先登录或注册新成员账号</p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
          <button onClick={() => { setTab('login'); setErr(''); }} className={`rounded-xl py-2 text-sm font-bold transition ${tab === 'login' ? 'bg-white text-sky-600 shadow' : 'text-slate-500'}`}>已有账号登录</button>
          <button onClick={() => { setTab('register'); setErr(''); }} className={`rounded-xl py-2 text-sm font-bold transition ${tab === 'register' ? 'bg-white text-sky-600 shadow' : 'text-slate-500'}`}>新成员注册</button>
        </div>

        {tab === 'login' ? (
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">登录账号 / 6 位数字 ID</label>
              <input className="input" placeholder="请输入用户名或 6 位数 ID" value={account} onChange={(e) => setAccount(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">登录密码</label>
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-slate-400" />
                <input className="input" type="password" placeholder="请输入密码" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submitLogin()} />
              </div>
            </div>
            {err && <div className="rounded-xl bg-rose-50 p-2.5 text-sm text-rose-600">{err}</div>}
            <button disabled={busy} onClick={submitLogin} className="btn mt-2 w-full bg-gradient-to-r from-sky-500 to-amber-400 py-3 text-white font-bold">
              <LogIn className="h-4 w-4" />立即登录
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">登录账号</label>
                <input className="input" placeholder="如 xiaohua" value={account} onChange={(e) => setAccount(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">显示昵称</label>
                <input className="input" placeholder="如 小花" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">设置密码（至少 4 位）</label>
              <input className="input" type="password" placeholder="请设置登录密码" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-600">选择成员角色（注册自动生成 6 位 ID）</label>
              <div className="grid grid-cols-2 gap-2">
                {ROLES.map((r) => (
                  <button key={r.k} type="button" onClick={() => setRole(r.k)}
                    className={`rounded-2xl border-2 p-2.5 text-left transition ${role === r.k ? 'border-sky-500 bg-sky-50' : 'border-slate-100 hover:border-sky-200'}`}>
                    <div className="text-base font-bold">{r.icon} {r.label}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{r.desc}</div>
                  </button>
                ))}
              </div>
            </div>
            {err && <div className="rounded-xl bg-rose-50 p-2.5 text-sm text-rose-600">{err}</div>}
            <button disabled={busy} onClick={submitRegister} className="btn mt-2 w-full bg-gradient-to-r from-emerald-500 to-sky-500 py-3 text-white font-bold">
              <Sparkles className="h-4 w-4" />注册并获取 6 位专属 ID
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
