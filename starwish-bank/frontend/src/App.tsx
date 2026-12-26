import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Home, KeyRound, LogIn, LogOut, MessageCircle, Shield, UserPlus, Glasses,
  Palette, Search, Sparkles, Menu, X, Compass, ShoppingBag, PiggyBank, Dices, BookOpen,
  ClipboardCheck, CheckSquare, BarChart3, Heart, Users, Settings, QrCode, RefreshCw, Smartphone, Monitor
} from 'lucide-react';
import { api, setActiveChildId, setApiToken, setApiUser } from './api';
import type { Role, User } from './types';
import { ROLE_DEFAULT_STYLE, THEMES, VISUAL_STYLES, type VisualStyle } from './theme';
import { AppCtx, Modal, ToastHost, type Toast } from './components/common';
import { ChatModal, FamilyModal, FriendRequestModal } from './components/SocialModals';
import { AccountSecurityModal, ForgotPasswordModal, LegalModal } from './components/SecurityComplianceModals';
import PortalIntro from './components/PortalIntro';
import AnimatedBackdrop from './components/AnimatedBackdrop';
import MagicCursor from './components/MagicCursor';
import ChildView from './views/ChildView';
import ParentView from './views/ParentView';
import GrandparentView from './views/GrandparentView';
import FriendView from './views/FriendView';
import AdminView from './views/AdminView';

const SESSION_KEY = 'starwish.session.uid';
const TOKEN_KEY = 'starwish.session.token';
const STYLE_KEY = 'starwish.visualStyle';

interface NavItem {
  id: string;
  label: string;
  desc: string;
  keywords: string;
  icon: React.ReactNode;
}

function getNavItems(role: Role, isSenior: boolean): NavItem[] {
  if (role === 'grandparent' || isSenior) {
    return [
      { id: 'overview', label: '乖孙近况与加减分', desc: '看分数 · 快捷加减分 · 帮圆梦', keywords: '近况 加分 减分 助力 语音 老年', icon: <Heart className="h-5 w-5" /> },
      { id: 'posts', label: '听动态与夸夸', desc: '语音读动态 · 点赞留言', keywords: '动态 点赞 评论 语音 夸奖', icon: <BookOpen className="h-5 w-5" /> },
    ];
  }
  if (role === 'child') {
    return [
      { id: 'overview', label: '成长总览', desc: '成长星球 · 小星兽 · 心愿计划', keywords: '首页 总览 星球 宠物 计划 目标 进度', icon: <Compass className="h-5 w-5" /> },
      { id: 'shop', label: '心愿兑换屋', desc: '兑换好礼 · 许愿池', keywords: '商城 礼物 兑换 乐高 游乐园 肯德基 家务 游戏', icon: <ShoppingBag className="h-5 w-5" /> },
      { id: 'warehouse', label: '星愿仓库', desc: '海量心愿 · 亲子协商', keywords: '仓库 搜索 砍价 议价 协商 海量 心愿 玩具 美食 旅游', icon: <Sparkles className="h-5 w-5" /> },
      { id: 'bank', label: '星愿银行', desc: '存钱罐生息 · 全家心愿众筹', keywords: '银行 存钱罐 利息 定期 众筹 助力 财商', icon: <PiggyBank className="h-5 w-5" /> },
      { id: 'play', label: '扭蛋与协力', desc: '幸运扭蛋盲盒 · 亲子双人挑战', keywords: '扭蛋 盲盒 抽奖 亲子 协力 双倍', icon: <Dices className="h-5 w-5" /> },
      { id: 'feed', label: '动态与账本', desc: '发动态 · 8 枚勋章 · 积分明细', keywords: '动态 勋章 账单 明细 记录 朋友圈', icon: <BookOpen className="h-5 w-5" /> },
    ];
  }
  if (role === 'parent') {
    return [
      { id: 'score', label: '快捷打分台', desc: '星级打分 · 夸夸评价入账', keywords: '打分 任务 加分 评价 作业 家务', icon: <ClipboardCheck className="h-5 w-5" /> },
      { id: 'review', label: '审核与协力', desc: '发奖核销 · 亲子双倍确认', keywords: '审核 兑换 发奖 扭蛋 核销 亲子 协力', icon: <CheckSquare className="h-5 w-5" /> },
      { id: 'bank', label: '全家心愿众筹', desc: '给孩子头号心愿投星助力', keywords: '众筹 助力 银行 存钱罐', icon: <PiggyBank className="h-5 w-5" /> },
      { id: 'stats', label: '成长数据看板', desc: '14 天积分趋势与分类占比', keywords: '图表 趋势 数据 看板 统计 占比', icon: <BarChart3 className="h-5 w-5" /> },
    ];
  }
  if (role === 'friend') {
    return [
      { id: 'main', label: '伙伴排行榜与 PK', desc: '好友积分榜 · 五维比拼 · 围观', keywords: '好友 排行 PK 榜 动态', icon: <Users className="h-5 w-5" /> },
    ];
  }
  return [
    { id: 'main', label: '系统治理后台', desc: 'KPI · 任务/礼物维护 · 审计日志', keywords: '管理 任务 礼物 规则 审计 KPI', icon: <Settings className="h-5 w-5" /> },
  ];
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [familyOpen, setFamilyOpen] = useState(false);
  const [friendOpen, setFriendOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [styleOpen, setStyleOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(false);
  const [familyChildren, setFamilyChildren] = useState<User[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);
  const [liveSync, setLiveSync] = useState(false);
  const [mobileMode, setMobileMode] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [adminMode, setAdminMode] = useState(false);
  const [pendingFriends, setPendingFriends] = useState(0);
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [visualStyle, setVisualStyle] = useState<VisualStyle>('kawaii');
  const [showIntro, setShowIntro] = useState(false);

  const toast = useCallback((text: string, kind: Toast['kind'] = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);
  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  useEffect(() => {
    if (!liveSync || !user) return;
    const id = setInterval(() => setRefreshKey((k) => k + 1), 6000);
    return () => clearInterval(id);
  }, [liveSync, user]);

  useEffect(() => {
    document.documentElement.classList.toggle('mobile-mode', mobileMode);
    return () => document.documentElement.classList.remove('mobile-mode');
  }, [mobileMode]);

  const loadSession = useCallback(async (uid: number, token?: string | null) => {
    setApiUser(uid);
    if (token !== undefined) setApiToken(token);
    const res = await api.get<{ user: User; pendingFriends: number; familyChildren?: User[] }>('/auth/me');
    setUser(res.user);
    setPendingFriends(res.pendingFriends || 0);
    setAdminMode(res.user.role === 'admin');
    const kids = res.familyChildren || [];
    setFamilyChildren(kids);
    if (res.user.role !== 'child' && kids.length > 0) {
      setSelectedChildId((prev) => {
        const next = prev && kids.some((k) => k.id === prev) ? prev : kids[0].id;
        setActiveChildId(next);
        return next;
      });
    } else {
      setSelectedChildId(null);
      setActiveChildId(null);
    }
    const savedStyle = sessionStorage.getItem(STYLE_KEY) as VisualStyle | null;
    setVisualStyle(savedStyle && VISUAL_STYLES[savedStyle] ? savedStyle : ROLE_DEFAULT_STYLE[res.user.role]);
    setRefreshKey((k) => k + 1);
  }, []);

  // 安全策略：清除历史 localStorage 自动登录，仅在当前浏览器标签页刷新时保持 JWT sessionStorage，新打开网址必须重新登录！
  useEffect(() => {
    localStorage.removeItem('starwish.userId');
    const saved = Number(sessionStorage.getItem(SESSION_KEY));
    const savedToken = sessionStorage.getItem(TOKEN_KEY);
    if (saved) {
      loadSession(saved, savedToken).catch(() => {
        sessionStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(TOKEN_KEY);
        setApiUser(null);
        setApiToken(null);
      }).finally(() => setBooting(false));
    } else {
      setBooting(false);
    }
  }, [loadSession]);

  const isSenior = Number(user?.senior_mode) === 1;
  const isFamilyAdmin = Boolean(user && (user.role === 'admin' || Number(user.is_family_admin) === 1));
  const effectiveRole: Role = user ? (adminMode && isFamilyAdmin ? 'admin' : user.role) : 'child';
  const navItems = useMemo(() => getNavItems(effectiveRole, isSenior), [effectiveRole, isSenior]);

  useEffect(() => {
    if (navItems.length && !navItems.some((n) => n.id === activeTab)) {
      setActiveTab(navItems[0].id);
    }
  }, [navItems, activeTab]);

  const logout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(STYLE_KEY);
    localStorage.removeItem('starwish.userId');
    setApiUser(null);
    setApiToken(null);
    setActiveChildId(null);
    setFamilyChildren([]);
    setSelectedChildId(null);
    setUser(null);
    setAdminMode(false);
    setSearchQuery('');
    toast('已安全退出登录', 'info');
  };

  const toggleSeniorMode = async () => {
    if (!user) return;
    try {
      const next = Number(user.senior_mode) !== 1;
      const updated = await api.put<User>('/users/me/senior-mode', { enabled: next });
      setUser(updated);
      if (next) {
        setVisualStyle('guofeng');
        sessionStorage.setItem(STYLE_KEY, 'guofeng');
      }
      toast(next ? '已开启长辈关怀模式（大白话极简 + 语音播报）' : '已关闭长辈关怀模式', 'success');
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  const changeStyle = (st: VisualStyle, replay = false) => {
    setVisualStyle(st);
    sessionStorage.setItem(STYLE_KEY, st);
    toast(`已切换至「${VISUAL_STYLES[st].name}」`, 'success');
    if (replay) {
      setStyleOpen(false);
      setShowIntro(true);
    }
  };

  if (booting) {
    return <div className="flex min-h-screen items-center justify-center bg-slate-950 text-xl font-bold text-cyan-300 animate-pulse">⭐ 正在连接星愿世界…</div>;
  }

  if (!user) {
    return (
      <>
        <MagicCursor />
        <AuthScreen
          onAuthed={(u, isNew) => {
            setApiUser(u.id);
            if (u.token) {
              setApiToken(u.token);
              sessionStorage.setItem(TOKEN_KEY, u.token);
            }
            setUser(u);
            setAdminMode(u.role === 'admin');
            sessionStorage.setItem(SESSION_KEY, String(u.id));
            loadSession(u.id, u.token || null).catch(() => { /* ignore */ });
            const defStyle = ROLE_DEFAULT_STYLE[u.role];
            setVisualStyle(defStyle);
            sessionStorage.setItem(STYLE_KEY, defStyle);
            setActiveTab(getNavItems(u.role, Number(u.senior_mode) === 1)[0].id);
            if (isNew) {
              // 新注册用户：先弹出自由主题选择框，不选则保持默认主题
              setStyleOpen(true);
            } else {
              setShowIntro(true);
            }
            toast(isNew ? `注册成功！你的专属 6 位 ID 是 ${u.uid_code}，快选一套喜欢的主题风格吧！` : `欢迎回到星愿世界，${u.name}！`, 'success');
            if (isNew && !u.family_id && u.role !== 'friend') {
              setFamilyOpen(false);
            }
          }}
        />
        <ToastHost toasts={toasts} onClose={(id) => setToasts((t) => t.filter((x) => x.id !== id))} />
      </>
    );
  }

  const roleTheme = THEMES[effectiveRole];
  const styleCfg = VISUAL_STYLES[visualStyle];
  const q = searchQuery.trim().toLowerCase();
  const quickHits = q
    ? [
        ...navItems
          .filter((n) => (n.label + n.desc + n.keywords).toLowerCase().includes(q))
          .map((n) => ({ label: n.label, sub: n.desc, act: () => { setActiveTab(n.id); setSearchQuery(''); setMobileNavOpen(false); } })),
        ...('切换主题皮肤风格字体国风科幻软萌清新'.includes(q) ? [{ label: '🎨 切换主题风格与字体', sub: '国风 / 科幻 / 软萌 / 清新 / 潮玩', act: () => { setStyleOpen(true); setSearchQuery(''); } }] : []),
        ...('家庭绑定邀请码成员'.includes(q) ? [{ label: '🏡 家庭成员与邀请码', sub: '创建或加入家庭', act: () => { setFamilyOpen(true); setSearchQuery(''); } }] : []),
        ...('私聊群聊消息聊天'.includes(q) ? [{ label: '💬 私聊与家庭群聊', sub: '打开实时聊天窗口', act: () => { setChatOpen(true); setSearchQuery(''); } }] : []),
      ]
    : [];

  const sidebarContent = (
    <div className="flex h-full flex-col gap-4 p-4">
      {/* 搜索框 */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          className="input pl-9 text-sm"
          placeholder="搜功能：兑换、扭蛋、存钱..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        {quickHits.length > 0 && (
          <div className="absolute left-0 right-0 top-11 z-50 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl text-slate-800">
            {quickHits.map((h) => (
              <button key={h.label} onClick={h.act} className="w-full rounded-xl px-3 py-2 text-left hover:bg-sky-50">
                <div className="text-sm font-bold">{h.label}</div>
                <div className="text-[11px] text-slate-400">{h.sub}</div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 分层导航菜单 */}
      <nav className="flex-1 space-y-1.5 overflow-y-auto">
        <div className="px-2 text-[11px] font-bold uppercase tracking-wider opacity-60">功能导航</div>
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => { setActiveTab(item.id); setMobileNavOpen(false); }}
              className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left transition ${active ? styleCfg.sidebarActive : 'hover:bg-black/5'}`}
            >
              <span className="shrink-0">{item.icon}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-extrabold">{item.label}</div>
                <div className={`truncate text-[11px] ${active ? 'opacity-90' : 'opacity-65'}`}>{item.desc}</div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* 底部快捷工具区 */}
      <div className="space-y-2 border-t border-black/10 pt-3">
        <div className="grid grid-cols-2 gap-1.5">
          <button onClick={() => { setQrOpen(true); setMobileNavOpen(false); }} className="flex items-center justify-center gap-1.5 rounded-2xl bg-black/5 px-2.5 py-2 text-xs font-bold hover:bg-black/10">
            <QrCode className="h-3.5 w-3.5" />扫码同屏
          </button>
          <button onClick={() => { setFamilyOpen(true); setMobileNavOpen(false); }} className="flex items-center justify-center gap-1.5 rounded-2xl bg-black/5 px-2.5 py-2 text-xs font-bold hover:bg-black/10">
            <Home className="h-3.5 w-3.5" />家庭管理
          </button>
          <button onClick={() => { setChatOpen(true); setMobileNavOpen(false); }} className="flex items-center justify-center gap-1.5 rounded-2xl bg-black/5 px-2.5 py-2 text-xs font-bold hover:bg-black/10">
            <MessageCircle className="h-3.5 w-3.5" />私聊/群聊
          </button>
          {(user.role === 'child' || user.role === 'friend') && !isSenior ? (
            <button onClick={() => { setFriendOpen(true); setMobileNavOpen(false); }} className="flex items-center justify-center gap-1.5 rounded-2xl bg-black/5 px-2.5 py-2 text-xs font-bold hover:bg-black/10">
              <UserPlus className="h-3.5 w-3.5" />加好友{pendingFriends > 0 ? `(${pendingFriends})` : ''}
            </button>
          ) : (
            <button onClick={() => { setLiveSync(!liveSync); setMobileNavOpen(false); }} className="flex items-center justify-center gap-1.5 rounded-2xl bg-black/5 px-2.5 py-2 text-xs font-bold hover:bg-black/10">
              <RefreshCw className="h-3.5 w-3.5" />{liveSync ? '同步中' : '实时同步'}
            </button>
          )}
        </div>
        <button onClick={() => { setStyleOpen(true); setMobileNavOpen(false); }} className="flex w-full items-center justify-between rounded-2xl bg-black/5 px-3.5 py-2.5 text-xs font-bold hover:bg-black/10">
          <span className="flex items-center gap-2"><Palette className="h-4 w-4" />主题风格</span>
          <span>{styleCfg.badge}</span>
        </button>
        <button onClick={toggleSeniorMode} className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs font-bold ${isSenior ? 'bg-orange-500 text-white' : 'bg-black/5 hover:bg-black/10'}`}>
          <span className="flex items-center gap-2"><Glasses className="h-4 w-4" />长辈关怀模式</span>
          <span>{isSenior ? '已开启' : '关闭'}</span>
        </button>
        <button onClick={() => { setSecurityOpen(true); setMobileNavOpen(false); }} className="flex w-full items-center justify-between rounded-2xl bg-black/5 px-3.5 py-2.5 text-xs font-bold hover:bg-black/10">
          <span className="flex items-center gap-2"><Shield className="h-4 w-4 text-emerald-600" />安全与隐私注销</span>
          <span className="text-[10px] opacity-70">JWT</span>
        </button>
      </div>
    </div>
  );

  return (
    <AppCtx.Provider value={{ user, refreshKey, refresh, toast }}>
      <MagicCursor />
      {showIntro && <PortalIntro styleId={visualStyle} userName={user.name} onDone={() => setShowIntro(false)} />}

      <div className={`relative min-h-screen transition-all duration-500 ${styleCfg.cssClass} ${isSenior ? 'senior-mode' : ''}`}>
        <AnimatedBackdrop styleId={visualStyle} />
        {/* 顶部栏 */}
        <header className={`sticky top-0 z-40 ${styleCfg.header} text-white shadow-lg transition-all duration-500`}>
          <div className={`mx-auto flex items-center justify-between gap-2 px-3 py-2.5 sm:px-4 sm:py-3 ${mobileMode ? 'max-w-[480px]' : 'max-w-[1620px]'}`}>
            <div className="flex min-w-0 items-center gap-2">
              <button onClick={() => setMobileNavOpen(!mobileNavOpen)} className={`shrink-0 rounded-xl bg-white/20 p-2 ${mobileMode ? '' : 'lg:hidden'}`}>
                {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white/25 text-xl shadow-inner sm:h-10 sm:w-10 sm:text-2xl">{styleCfg.introIcon}</div>
              <div className="min-w-0">
                <div className="brand-title truncate text-base font-extrabold leading-tight sm:text-xl">星愿积分屋</div>
                <div className="truncate text-[10px] tracking-wide opacity-90 sm:text-[11px]">ID: {user.uid_code} · {user.relation || roleTheme.label}</div>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 sm:gap-2">
              {user.role !== 'child' && familyChildren.length >= 2 && (
                <select
                  value={selectedChildId ?? ''}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    setSelectedChildId(id);
                    setActiveChildId(id);
                    const kid = familyChildren.find((c) => c.id === id);
                    toast(`👶 已切换查看孩子：${kid?.name || ''}`, 'info');
                    refresh();
                  }}
                  className="rounded-xl border border-white/30 bg-white/20 px-2.5 py-1.5 text-xs font-bold text-white outline-none backdrop-blur"
                  title="多孩/二胎家庭切换当前查看与打分的孩子"
                >
                  {familyChildren.map((c) => (
                    <option key={c.id} value={c.id} className="text-slate-900">
                      {c.avatar} {c.name}
                    </option>
                  ))}
                </select>
              )}
              <button
                onClick={() => {
                  const next = !mobileMode;
                  setMobileMode(next);
                  setMobileNavOpen(false);
                  toast(next ? '📱 已切换为手机精简模式（底部导航 + 紧凑排版）' : '💻 已切换回电脑宽屏模式', 'info');
                }}
                className={`btn px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm ${mobileMode ? 'bg-amber-300 text-slate-900 shadow' : 'bg-white/20 text-white hover:bg-white/30'}`}
                title="切换电脑模式 / 手机精简模式"
              >
                {mobileMode ? <><Monitor className="h-4 w-4" />电脑模式</> : <><Smartphone className="h-4 w-4" />手机模式</>}
              </button>
              {!mobileMode && (
                <>
                  <button onClick={() => setQrOpen(true)} className="btn hidden bg-white/20 px-3 text-xs sm:inline-flex sm:text-sm text-white hover:bg-white/30" title="答辩现场手机扫码同屏体验">
                    <QrCode className="h-4 w-4" />扫码同屏
                  </button>
                  <button
                    onClick={() => {
                      const next = !liveSync;
                      setLiveSync(next);
                      toast(next ? '🔄 已开启大屏实时同步（每 6 秒自动刷新云端数据）' : '已关闭自动实时同步', 'info');
                    }}
                    className={`btn hidden px-3 text-xs sm:inline-flex sm:text-sm ${liveSync ? 'bg-emerald-400 text-slate-900 shadow' : 'bg-white/20 text-white hover:bg-white/30'}`}
                    title="开启后每 6 秒自动同步最新云端数据"
                  >
                    <RefreshCw className={`h-4 w-4 ${liveSync ? 'animate-spin' : ''}`} />{liveSync ? '同步中' : '实时同步'}
                  </button>
                  <button onClick={() => setStyleOpen(true)} className="btn hidden bg-white/20 px-3 text-xs md:inline-flex sm:text-sm text-white hover:bg-white/30">
                    <Palette className="h-4 w-4" />换风格
                  </button>
                  <button onClick={() => setFamilyOpen(true)} className="btn hidden bg-white/20 px-3 text-xs md:inline-flex sm:text-sm text-white hover:bg-white/30">
                    <Home className="h-4 w-4" />家庭{user.family_id ? '' : '(未绑)'}
                  </button>
                  {(user.role === 'child' || user.role === 'friend') && !isSenior && (
                    <button onClick={() => setFriendOpen(true)} className="btn relative hidden bg-white/20 px-3 text-xs lg:inline-flex sm:text-sm text-white hover:bg-white/30">
                      <UserPlus className="h-4 w-4" />加好友
                      {pendingFriends > 0 && <span className="ml-1 rounded-full bg-rose-500 px-1.5 text-[10px] font-bold">{pendingFriends}</span>}
                    </button>
                  )}
                  <button onClick={() => setChatOpen(true)} className="btn bg-white/20 px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm text-white hover:bg-white/30">
                    <MessageCircle className="h-4 w-4" /><span className="hidden sm:inline">私聊/群聊</span>
                  </button>
                  {isFamilyAdmin && user.role !== 'admin' && (
                    <button onClick={() => setAdminMode(!adminMode)} className={`btn px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm ${adminMode ? 'bg-amber-300 text-slate-900' : 'bg-white/20 text-white hover:bg-white/30'}`}>
                      <Shield className="h-4 w-4" /><span className="hidden sm:inline">{adminMode ? '返回视角' : '管理后台'}</span>
                    </button>
                  )}
                  <div className="hidden items-center gap-1.5 rounded-2xl bg-white/20 px-3 py-1.5 xl:flex">
                    <span className="text-lg">{user.avatar}</span>
                    <span className="text-sm font-bold">{user.name}</span>
                  </div>
                </>
              )}
              <button onClick={logout} className="btn border border-white/35 bg-slate-900/35 px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm text-white hover:bg-slate-900/55">
                <LogOut className="h-4 w-4" /><span className="hidden sm:inline">退出</span>
              </button>
            </div>
          </div>
        </header>

        {/* 主体：左侧分层导航栏 + 右侧分页工作区 */}
        <div className={`relative z-10 mx-auto flex ${mobileMode ? 'max-w-[480px] pb-20' : 'max-w-[1620px]'}`}>
          {!mobileMode && (
            <aside className={`sticky top-[64px] hidden h-[calc(100vh-64px)] w-64 shrink-0 border-r backdrop-blur-md lg:block ${styleCfg.sidebar}`}>
              {sidebarContent}
            </aside>
          )}

          {/* 移动端抽屉（强制实底高对比，避免底层深色卡片透色导致文字看不清） */}
          {mobileNavOpen && (
            <div className={`fixed inset-0 z-50 flex overscroll-none ${mobileMode ? '' : 'lg:hidden'}`}>
              <div className={`h-full w-72 overflow-y-auto overscroll-contain border-r shadow-2xl ${styleCfg.isDark ? 'bg-slate-950 text-slate-100' : 'bg-white text-slate-800'} ${styleCfg.sidebar}`}>
                {sidebarContent}
              </div>
              <div className="flex-1 bg-black/50 backdrop-blur-[2px]" onClick={() => setMobileNavOpen(false)} />
            </div>
          )}

          <main className={`min-w-0 flex-1 ${mobileMode ? 'px-3 py-4' : 'px-3 py-4 sm:px-4 sm:py-6 lg:px-8'}`}>
            {!user.family_id && user.role !== 'friend' && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <span>🏡 你已完成注册（专属 6 位 ID：<b>{user.uid_code}</b>），请先创建家庭或输入邀请码绑定家庭关系！</span>
                <button onClick={() => setFamilyOpen(true)} className="rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600">立即创建 / 加入家庭</button>
              </div>
            )}

            <div key={`${effectiveRole}-${activeTab}-${isSenior}`} className="animate-pop">
              {isSenior || effectiveRole === 'grandparent' ? (
                <GrandparentView activeTab={activeTab} />
              ) : effectiveRole === 'child' ? (
                <ChildView activeTab={activeTab} onNavigate={setActiveTab} />
              ) : effectiveRole === 'parent' ? (
                <ParentView activeTab={activeTab} />
              ) : effectiveRole === 'friend' ? (
                <FriendView />
              ) : (
                <AdminView />
              )}
            </div>
          </main>
        </div>

        {/* 手机模式专属底部导航栏（实底高对比 + 单手大拇指一键切换） */}
        {mobileMode && navItems.length > 1 && (
          <nav className={`fixed bottom-0 left-0 right-0 z-40 border-t shadow-[0_-4px_20px_rgba(0,0,0,0.08)] ${styleCfg.isDark ? 'bg-slate-950 text-slate-100' : 'bg-white text-slate-800'} ${styleCfg.sidebar}`}>
            <div className="mx-auto flex max-w-[480px] items-center justify-around px-1 py-1.5">
              {navItems.slice(0, 5).map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] font-bold transition ${active ? styleCfg.accentText + ' bg-black/5' : 'opacity-70'}`}
                  >
                    {item.icon}
                    <span className="truncate max-w-[64px]">{item.label.slice(0, 4)}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}

        {/* 主题风格切换设置弹窗（9 套主题 3x3 网格） */}
        <Modal open={styleOpen} onClose={() => setStyleOpen(false)} title="🎨 选择你的专属世界风格与字体" wide>
          <div className="grid max-h-[68vh] gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
            {(Object.keys(VISUAL_STYLES) as VisualStyle[]).map((k) => {
              const st = VISUAL_STYLES[k];
              const active = visualStyle === k;
              return (
                <div key={k} className={`rounded-3xl border-2 p-4 transition ${active ? 'border-sky-400 bg-sky-50 shadow-md ring-2 ring-sky-400/30' : 'border-slate-200 bg-white'}`}>
                  <div className={`h-14 rounded-2xl ${st.header} flex items-center justify-between px-3 text-white shadow-inner`}>
                    <span className="text-2xl">{st.introIcon}</span>
                    <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-xs font-bold">{st.badge}</span>
                  </div>
                  <div className="mt-3 text-base font-extrabold text-slate-800">{st.name}</div>
                  <div className="mt-1 text-xs text-slate-500">{st.desc}</div>
                  <div className="mt-3 flex gap-2">
                    <button onClick={() => changeStyle(k, false)} className={`btn flex-1 text-xs ${active ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                      {active ? '✅ 当前使用' : '应用风格'}
                    </button>
                    <button onClick={() => changeStyle(k, true)} title="预览主题入场动画" className="btn bg-amber-100 px-2.5 text-xs text-amber-800 hover:bg-amber-200">
                      <Sparkles className="h-3.5 w-3.5" />入场
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Modal>

        <Modal open={qrOpen} onClose={() => setQrOpen(false)} title="📱 手机扫码同屏体验（云端实时同步）">
          <div className="space-y-4 text-center">
            <div className="mx-auto inline-block rounded-3xl border-4 border-sky-100 bg-white p-4 shadow-md">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(window.location.origin.startsWith('http://localhost') ? 'https://starwish-bank.onrender.com' : window.location.origin)}`}
                alt="扫码体验二维码"
                className="h-52 w-52"
              />
            </div>
            <div className="text-sm font-bold text-slate-800">用手机微信/浏览器扫码，即可实时加入云端体验！</div>
            <div className="rounded-2xl bg-sky-50 p-3 text-xs text-slate-600 space-y-1">
              <div>公网地址：<b className="text-sky-700">https://starwish-bank.onrender.com</b></div>
              <div>演示账号：<code>xiaoming</code> / <code>mama</code> / <code>nainai</code> / <code>admin</code>（统一密码 <code>1234</code>）</div>
              <div className="text-emerald-700 font-semibold">💡 建议同时打开顶部「🔄 实时同步」，手机端点赞/助力/打分后大屏 6 秒内自动刷新！</div>
            </div>
          </div>
        </Modal>

        <FamilyModal open={familyOpen} user={user} onClose={() => setFamilyOpen(false)} onUpdated={(u) => { if (u) setUser(u); loadSession(user.id); refresh(); }} toast={toast} />
        <FriendRequestModal open={friendOpen} user={user} onClose={() => setFriendOpen(false)} onChanged={() => { loadSession(user.id); refresh(); }} toast={toast} />
        <ChatModal open={chatOpen} user={user} onClose={() => setChatOpen(false)} toast={toast} />
        <AccountSecurityModal open={securityOpen} user={user} onClose={() => setSecurityOpen(false)} onDeleted={logout} toast={toast} />
        <ToastHost toasts={toasts} onClose={(id) => setToasts((t) => t.filter((x) => x.id !== id))} />
      </div>
    </AppCtx.Provider>
  );
}

// 独立安全登录 / 注册页面（每次新打开网站均要求验证登录，不暴露任何他人账号列表）
function AuthScreen({ onAuthed }: { onAuthed: (u: User, isNew: boolean) => void }) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'child' | 'parent' | 'grandparent' | 'friend'>('child');
  const [agreed, setAgreed] = useState(true);
  const [legalTab, setLegalTab] = useState<'terms' | 'privacy' | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [infoMsg, setInfoMsg] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [codeCooldown, setCodeCooldown] = useState(0);
  const [codeSending, setCodeSending] = useState(false);
  const [codeHint, setCodeHint] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [chapterIdx, setChapterIdx] = useState(0);

  useEffect(() => {
    if (codeCooldown <= 0) return;
    const t = setTimeout(() => setCodeCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [codeCooldown]);

  const SCENES = [
    {
      title: '把坚持，变成习惯。',
      sub: '自主打卡 · 点亮成长星球 · 让自律像呼吸一样自然',
      grad: 'from-white via-amber-100 to-amber-300',
      glow: 'drop-shadow-[0_0_28px_rgba(251,191,36,0.55)]',
    },
    {
      title: '把陪伴，写进日常。',
      sub: '亲子协力 · 全家心愿众筹 · 让每一份爱都有回响',
      grad: 'from-white via-sky-100 to-cyan-300',
      glow: 'drop-shadow-[0_0_28px_rgba(56,189,248,0.55)]',
    },
    {
      title: '把财商，装进口袋。',
      sub: '真实储蓄 · 模拟基金与信用 · 从小读懂时间与价值',
      grad: 'from-amber-100 via-rose-100 to-amber-300',
      glow: 'drop-shadow-[0_0_28px_rgba(244,114,182,0.5)]',
    },
  ];

  useEffect(() => {
    const id = setInterval(() => {
      setChapterIdx((i) => (i + 1) % 3);
    }, 2500);
    return () => clearInterval(id);
  }, []);

  const submitLogin = async () => {
    setBusy(true); setErr('');
    try {
      const u = await api.post<User>('/auth/login', { account: account.trim(), password });
      onAuthed(u, false);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };

  const sendRegisterCode = async () => {
    const mail = email.trim();
    if (!mail) {
      setErr('请先填写需要绑定的邮箱地址，再获取验证码');
      return;
    }
    setCodeSending(true); setErr(''); setCodeHint('');
    try {
      const r = await api.post<{ message: string }>('/auth/send-code', {
        email: mail,
        purpose: 'register',
      });
      setCodeHint(r.message);
      setCodeCooldown(60);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setCodeSending(false);
    }
  };

  const submitRegister = async () => {
    if (!agreed) {
      setErr('请先阅读并同意《用户协议》与《儿童隐私保护政策》');
      return;
    }
    setBusy(true); setErr('');
    try {
      const u = await api.post<User>('/auth/register', {
        username: account.trim(),
        name: name.trim() || account.trim(),
        password,
        email: email.trim() || undefined,
        verifyCode: verifyCode.trim() || undefined,
        role,
      });
      onAuthed(u, true);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };

  const ROLES: { k: 'child' | 'parent' | 'grandparent' | 'friend'; icon: string; label: string; desc: string }[] = [
    { k: 'child', icon: '👦', label: '孩子', desc: '成长星球、心愿仓库砍价、扭蛋与存钱罐' },
    { k: 'parent', icon: '👩', label: '父母', desc: '快捷打分、亲子协力确认与数据看板' },
    { k: 'grandparent', icon: '👵', label: '爷爷奶奶', desc: '自动开启长辈关怀模式 + 语音播报' },
    { k: 'friend', icon: '👧', label: '小伙伴', desc: '好友积分榜 PK 与伙伴群聊互动' },
  ];

  return (
    <div className="min-h-screen w-full bg-[#f8f9fc] lg:flex">
      {/* ==================== 左侧：实景星空木屋视觉大片 + 品牌理念与团队署名 ==================== */}
      <section className="relative flex min-h-[420px] flex-col justify-between overflow-hidden bg-slate-950 p-6 text-white sm:p-10 lg:min-h-screen lg:w-[56%] lg:p-12 xl:p-14">
        {/* 实景摄影背景图 */}
        <img
          src="/cover-cabin.jpg"
          alt="星空下的温馨木屋"
          className="pointer-events-none absolute inset-0 h-full w-full scale-[1.02] object-cover object-center"
        />
        {/* 电影感深蓝星夜暗角渐变，保留木屋暖光并保证文字极高可读性 */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/25 to-slate-950/92" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/70 via-transparent to-slate-950/30" />

        {/* 顶部品牌徽章 */}
        <div className="relative z-10 flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-300/40 bg-slate-950/50 text-2xl shadow-[0_0_24px_rgba(251,191,36,0.28)] backdrop-blur-md">
            ✦
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className="text-2xl font-extrabold tracking-wider text-white sm:text-3xl"
                style={{ fontFamily: '"ZCOOL QingKe HuangYou", "Noto Serif SC", sans-serif' }}
              >
                星愿积分屋
              </span>
              <span
                className="rounded-full border border-amber-300/50 bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold tracking-widest text-amber-200 backdrop-blur-sm"
                style={{ fontFamily: '"Orbitron", sans-serif' }}
              >
                v3.0
              </span>
            </div>
            <div className="mt-0.5 text-xs tracking-wide text-slate-200/85">
              StarWish Bank · 儿童全维成长与家庭财商激励空间
            </div>
          </div>
        </div>

        {/* 中下部：电影片头级超大流光字幕轮播（无边框、无 1/2/3，每 2.5 秒酷炫 3D 景深转场） */}
        <div className="relative z-10 mt-14 space-y-8 lg:mt-auto">
          <div className="relative min-h-[190px] flex flex-col justify-end overflow-hidden py-3 sm:min-h-[230px]">
            <div
              key={`epic-t-${chapterIdx}`}
              className={`animate-epic-title bg-gradient-to-r ${SCENES[chapterIdx].grad} bg-clip-text text-5xl font-black leading-[1.15] text-transparent sm:text-6xl xl:text-7xl ${SCENES[chapterIdx].glow}`}
              style={{ fontFamily: '"Ma Shan Zheng", "Noto Serif SC", serif' }}
            >
              {SCENES[chapterIdx].title}
            </div>
            <div
              key={`epic-s-${chapterIdx}`}
              className="animate-epic-sub mt-4 text-sm font-medium tracking-wider text-slate-100/95 sm:text-lg"
            >
              {SCENES[chapterIdx].sub}
            </div>
            {/* 底部流光扫光线条 */}
            <div className="relative mt-6 h-[2px] w-64 overflow-hidden rounded-full bg-white/15">
              <div
                key={`sweep-${chapterIdx}`}
                className="animate-star-sweep absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-amber-300 to-transparent"
              />
            </div>
            {/* 极简三颗星点指示器（可手动点切） */}
            <div className="mt-4 flex items-center gap-2.5">
              {SCENES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setChapterIdx(idx)}
                  aria-label={`切换第 ${idx + 1} 幕`}
                  className={`h-2 rounded-full transition-all duration-300 ${idx === chapterIdx ? 'w-8 bg-amber-300 shadow-[0_0_10px_#fbbf24]' : 'w-2 bg-white/35 hover:bg-white/60'}`}
                />
              ))}
            </div>
          </div>

          {/* 底部设计团队署名栏 */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3.5 text-xs text-slate-300/90">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
              <span>
                设计团队：<b className="text-white">星愿筑梦小队</b>（翁毓阳 · 丁晓帆）｜ 浙江理工大学
              </span>
            </div>
            <div className="text-[11px] text-slate-400">
              Supabase 云端持久 · 电脑/手机双端自适应
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 右侧：极简轻奢登录 / 注册工作区 ==================== */}
      <section className="relative flex flex-1 flex-col items-center justify-center bg-gradient-to-br from-[#fbfaf7] via-white to-[#f1f5f9] px-5 py-10 sm:px-10 lg:w-[44%] lg:px-12">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                className="text-3xl font-extrabold tracking-tight text-slate-900"
                style={{ fontFamily: '"Noto Serif SC", serif' }}
              >
                欢迎回到星愿屋
              </h2>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                点选下方演示账号一键体验，或注册专属家庭成员开启成长之旅
              </p>
            </div>
            <span
              className="shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-700"
              style={{ fontFamily: '"Orbitron", sans-serif' }}
            >
              CLOUD
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200/80 bg-slate-100/90 p-1">
            <button
              onClick={() => { setTab('login'); setErr(''); }}
              className={`rounded-xl py-2.5 text-sm font-bold transition ${tab === 'login' ? 'bg-slate-900 text-white shadow' : 'text-slate-600 hover:text-slate-900'}`}
            >
              已有账号登录
            </button>
            <button
              onClick={() => { setTab('register'); setErr(''); }}
              className={`rounded-xl py-2.5 text-sm font-bold transition ${tab === 'register' ? 'bg-slate-900 text-white shadow' : 'text-slate-600 hover:text-slate-900'}`}
            >
              新成员注册
            </button>
          </div>

          {tab === 'login' ? (
            <div className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">登录账号 / 6 位数字 ID</label>
                <input className="input bg-white" placeholder="请输入用户名或 6 位数 ID" value={account} onChange={(e) => setAccount(e.target.value)} />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-600">登录密码</label>
                  <button type="button" onClick={() => setForgotOpen(true)} className="text-[11px] font-bold text-indigo-600 hover:underline">
                    忘记密码？邮箱找回
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <KeyRound className="h-5 w-5 shrink-0 text-slate-400" />
                  <input className="input bg-white" type="password" placeholder="请输入密码" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submitLogin()} />
                </div>
              </div>
              {infoMsg && <div className="rounded-xl bg-emerald-50 p-2.5 text-xs font-bold text-emerald-700">{infoMsg}</div>}
              {err && <div className="rounded-xl bg-rose-50 p-2.5 text-sm text-rose-600">{err}</div>}
              <button disabled={busy} onClick={submitLogin} className="btn mt-1 w-full bg-gradient-to-r from-slate-900 via-indigo-900 to-amber-600 py-3.5 text-white font-bold shadow-lg hover:opacity-95">
                <LogIn className="h-4 w-4" />推开星愿之门 · 立即进入
              </button>

              {/* 演示账号备忘备注（点击任意账号可一键填入） */}
              <div className="mt-4 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-xs text-slate-600 shadow-sm">
                <div className="mb-2.5 flex items-center justify-between font-bold text-slate-800">
                  <span>💡 演示体验账号（点击一键填入）</span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800">统一密码：1234</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { acc: 'xiaoming', label: '👦 孩子 · 小明' },
                    { acc: 'mama', label: '👩 父母 · 妈妈' },
                    { acc: 'baba', label: '👨 父母 · 爸爸' },
                    { acc: 'nainai', label: '👵 长辈 · 奶奶' },
                    { acc: 'yeye', label: '👴 长辈 · 爷爷' },
                    { acc: 'xiaohong', label: '👧 好友 · 小红' },
                    { acc: 'xiaogang', label: '🧒 好友 · 小刚' },
                    { acc: 'admin', label: '🧑‍💼 管理员 · 爸爸' },
                  ].map((d) => (
                    <button
                      key={d.acc}
                      type="button"
                      onClick={() => { setAccount(d.acc); setPassword('1234'); setErr(''); }}
                      className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5 text-left transition hover:border-amber-400 hover:bg-amber-50/70"
                    >
                      <span className="font-bold text-slate-700">{d.label}</span>
                      <span className="font-mono text-[10px] text-indigo-600">{d.acc}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-2 text-[10px] text-slate-400">
                  其他好友：<code>xiaomei</code> / <code>xiaole</code> / <code>xiaotian</code>（密码 <code>1234</code>），均已预置真实互动与银行持仓。
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">登录账号</label>
                  <input className="input bg-white" placeholder="如 xiaohua" value={account} onChange={(e) => setAccount(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">显示昵称</label>
                  <input className="input bg-white" placeholder="如 小花" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">设置密码（至少 4 位）</label>
                <input className="input bg-white" type="password" placeholder="scrypt 加密存储" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">绑定邮箱（接收 6 位验证码，可用于找回密码）</label>
                <div className="flex gap-2">
                  <input className="input flex-1 bg-white" type="email" placeholder="如 name@163.com 或 QQ 邮箱" value={email} onChange={(e) => setEmail(e.target.value)} />
                  <button
                    type="button"
                    disabled={codeSending || codeCooldown > 0}
                    onClick={sendRegisterCode}
                    className="btn shrink-0 bg-slate-900 px-3 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {codeSending ? '发送中...' : codeCooldown > 0 ? `${codeCooldown}s 后重发` : '获取验证码'}
                  </button>
                </div>
              </div>
              {email.trim() && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">6 位邮箱验证码</label>
                  <input
                    className="input bg-white font-mono tracking-widest"
                    maxLength={6}
                    placeholder="请输入邮箱收到的 6 位数字验证码"
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value)}
                  />
                  {codeHint && <div className="mt-1 text-[11px] font-bold text-emerald-700">✓ {codeHint}</div>}
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">选择成员角色</label>
                <div className="grid grid-cols-2 gap-2">
                  {ROLES.map((r) => (
                    <button key={r.k} type="button" onClick={() => setRole(r.k)} className={`rounded-2xl border-2 p-2.5 text-left transition ${role === r.k ? 'border-slate-900 bg-amber-50/60' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
                      <div className="text-sm font-bold text-slate-800">{r.icon} {r.label}</div>
                      <div className="text-[11px] text-slate-500">{r.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-start gap-2 rounded-xl bg-slate-50 px-2.5 py-2 text-[11px] text-slate-600">
                <input type="checkbox" className="mt-0.5" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
                <span>
                  我已阅读并同意（未满 14 周岁须由监护人同意）
                  <button type="button" onClick={() => setLegalTab('terms')} className="mx-0.5 font-bold text-indigo-600 hover:underline">《用户协议》</button>
                  与
                  <button type="button" onClick={() => setLegalTab('privacy')} className="mx-0.5 font-bold text-emerald-700 hover:underline">《儿童隐私保护政策》</button>
                </span>
              </label>
              {err && <div className="rounded-xl bg-rose-50 p-2.5 text-sm text-rose-600">{err}</div>}
              <button disabled={busy} onClick={submitRegister} className="btn mt-1 w-full bg-gradient-to-r from-slate-900 via-indigo-900 to-amber-600 py-3.5 text-white font-bold shadow-lg">
                <Sparkles className="h-4 w-4" />注册并开启专属星愿世界
              </button>
            </div>
          )}

          <div className="flex items-center justify-center gap-3 text-[11px] text-slate-400">
            <button type="button" onClick={() => setLegalTab('terms')} className="hover:text-slate-600 hover:underline">用户协议</button>
            <span>·</span>
            <button type="button" onClick={() => setLegalTab('privacy')} className="hover:text-slate-600 hover:underline">儿童隐私保护政策</button>
            <span>·</span>
            <span>JWT + scrypt 安全防护</span>
          </div>
        </div>
      </section>
      {legalTab && <LegalModal open={true} tab={legalTab} onClose={() => setLegalTab(null)} />}
      <ForgotPasswordModal open={forgotOpen} onClose={() => setForgotOpen(false)} onResetDone={(m) => setInfoMsg(m)} />
    </div>
  );
}
