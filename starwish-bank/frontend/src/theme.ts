import type { Role } from './types';

export type VisualStyle = 'kawaii' | 'scifi' | 'guofeng' | 'fresh' | 'pop';

export interface StyleConfig {
  id: VisualStyle;
  name: string;
  badge: string;
  desc: string;
  cssClass: string;
  header: string;
  sidebar: string;
  sidebarActive: string;
  accentText: string;
  introBg: string;
  introTitle: string;
  introSub: string;
  introIcon: string;
}

export const VISUAL_STYLES: Record<VisualStyle, StyleConfig> = {
  kawaii: {
    id: 'kawaii',
    name: '可爱软萌风',
    badge: '🍬 软萌糖果',
    desc: '站酷快乐体 + 奶油糖果波点，活泼童趣',
    cssClass: 'theme-kawaii',
    header: 'bg-gradient-to-r from-pink-400 via-sky-400 to-amber-300',
    sidebar: 'bg-white/85 border-pink-200/80 text-slate-700',
    sidebarActive: 'bg-gradient-to-r from-pink-400 to-sky-400 text-white shadow-md',
    accentText: 'text-pink-600',
    introBg: 'from-pink-300 via-sky-200 to-amber-200 text-slate-800',
    introTitle: '欢迎推开软萌星愿屋 ✨',
    introSub: '糖果云朵与宇航员小星兽正在等你打卡～',
    introIcon: '🧸',
  },
  scifi: {
    id: 'scifi',
    name: '霸气科幻风',
    badge: '🚀 赛博星际',
    desc: 'Orbitron 机甲字体 + 深空霓虹网格',
    cssClass: 'theme-scifi',
    header: 'bg-gradient-to-r from-slate-950 via-cyan-900 to-violet-900 border-b border-cyan-500/40',
    sidebar: 'bg-slate-900/90 border-cyan-500/30 text-slate-200',
    sidebarActive: 'bg-gradient-to-r from-cyan-500 to-violet-600 text-white shadow-[0_0_16px_rgba(34,211,238,0.45)]',
    accentText: 'text-cyan-400',
    introBg: 'from-slate-950 via-indigo-950 to-cyan-950 text-cyan-100',
    introTitle: '正在跃迁至星愿空间站',
    introSub: 'STARWISH COMMAND · 身份核验通过 · 全息系统启动',
    introIcon: '🛸',
  },
  guofeng: {
    id: 'guofeng',
    name: '酷炫国风',
    badge: '🏮 水墨丹青',
    desc: '毛笔楷书书法体 + 宣纸朱砂鎏金意境',
    cssClass: 'theme-guofeng',
    header: 'bg-gradient-to-r from-red-900 via-amber-800 to-stone-800 border-b-2 border-amber-400/60',
    sidebar: 'bg-[#fcf8ee]/95 border-[#dcc598] text-stone-800',
    sidebarActive: 'bg-gradient-to-r from-red-800 to-amber-700 text-amber-50 shadow-md',
    accentText: 'text-red-800',
    introBg: 'from-[#f4ead5] via-[#efe0be] to-[#e6cfa2] text-red-950',
    introTitle: '星愿书院 · 启卷',
    introSub: '一笔一划记成长，满室墨香寄温情',
    introIcon: '🏮',
  },
  fresh: {
    id: 'fresh',
    name: '清新治愈风',
    badge: '🌿 晨曦薄荷',
    desc: '思源宋体 + 鼠尾草绿晨曦网格，清爽舒心',
    cssClass: 'theme-fresh',
    header: 'bg-gradient-to-r from-emerald-600 via-teal-500 to-sky-500',
    sidebar: 'bg-white/90 border-emerald-200/80 text-slate-700',
    sidebarActive: 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md',
    accentText: 'text-emerald-700',
    introBg: 'from-emerald-100 via-teal-50 to-sky-100 text-emerald-950',
    introTitle: '晨光正好 · 见证成长',
    introSub: '每一份微小的坚持，都在悄悄发光',
    introIcon: '🌿',
  },
  pop: {
    id: 'pop',
    name: '元气潮玩风',
    badge: '⚡ 活力撞色',
    desc: '站酷黄油潮玩体 + 紫橙波普碰撞',
    cssClass: 'theme-pop',
    header: 'bg-gradient-to-r from-violet-600 via-fuchsia-500 to-orange-500',
    sidebar: 'bg-white/90 border-violet-200 text-slate-700',
    sidebarActive: 'bg-gradient-to-r from-violet-600 to-orange-500 text-white shadow-md',
    accentText: 'text-violet-700',
    introBg: 'from-violet-600 via-fuchsia-500 to-amber-400 text-white',
    introTitle: '元气打卡小队 · 集结！',
    introSub: '和好朋友一起并肩冲榜、解锁勋章！',
    introIcon: '⚡',
  },
};

export const ROLE_DEFAULT_STYLE: Record<Role, VisualStyle> = {
  child: 'kawaii',
  parent: 'fresh',
  grandparent: 'guofeng',
  friend: 'pop',
  admin: 'scifi',
};

export const THEMES: Record<Role, { label: string; emoji: string; subtitle: string; page: string; header: string; accentText: string }> = {
  child: {
    label: '小明（孩子）',
    emoji: '👦',
    subtitle: '星愿星球 · 攒积分换心愿',
    page: '',
    header: VISUAL_STYLES.kawaii.header,
    accentText: VISUAL_STYLES.kawaii.accentText,
  },
  parent: {
    label: '父母视角',
    emoji: '👩',
    subtitle: '快捷打分 · 协力审核 · 成长看板',
    page: '',
    header: VISUAL_STYLES.fresh.header,
    accentText: VISUAL_STYLES.fresh.accentText,
  },
  grandparent: {
    label: '爷爷奶奶关怀版',
    emoji: '👵',
    subtitle: '大白话大字 · 语音播报 · 轻松夸夸加分',
    page: '',
    header: VISUAL_STYLES.guofeng.header,
    accentText: VISUAL_STYLES.guofeng.accentText,
  },
  friend: {
    label: '小伙伴视角',
    emoji: '👧',
    subtitle: '好友排行榜 · 五维度 PK · 群聊互动',
    page: '',
    header: VISUAL_STYLES.pop.header,
    accentText: VISUAL_STYLES.pop.accentText,
  },
  admin: {
    label: '系统管理员',
    emoji: '🧑‍💼',
    subtitle: '任务与礼物库 · 系统规则 · 审计日志',
    page: '',
    header: VISUAL_STYLES.scifi.header,
    accentText: VISUAL_STYLES.scifi.accentText,
  },
};

export const ROLE_LABEL: Record<Role, string> = {
  admin: '管理员',
  child: '孩子',
  parent: '父母',
  grandparent: '爷爷奶奶',
  friend: '小伙伴',
};

export const CATEGORIES: string[] = ['学习习惯', '家务劳动', '运动健康', '早睡早起'];

export const CATEGORY_META: Record<string, { icon: string; color: string; bg: string }> = {
  学习习惯: { icon: '📚', color: '#0ea5e9', bg: 'bg-sky-100 text-sky-700' },
  家务劳动: { icon: '🧹', color: '#10b981', bg: 'bg-emerald-100 text-emerald-700' },
  运动健康: { icon: '⚽', color: '#f97316', bg: 'bg-orange-100 text-orange-700' },
  早睡早起: { icon: '🌙', color: '#8b5cf6', bg: 'bg-violet-100 text-violet-700' },
  宠爱加分: { icon: '💖', color: '#ec4899', bg: 'bg-pink-100 text-pink-700' },
  礼物兑换: { icon: '🎁', color: '#f43f5e', bg: 'bg-rose-100 text-rose-700' },
  期初结转: { icon: '✨', color: '#64748b', bg: 'bg-slate-100 text-slate-700' },
  星愿储蓄: { icon: '🐷', color: '#d97706', bg: 'bg-amber-100 text-amber-700' },
  心愿众筹: { icon: '🌟', color: '#ec4899', bg: 'bg-pink-100 text-pink-700' },
  幸运扭蛋: { icon: '🎰', color: '#7c3aed', bg: 'bg-violet-100 text-violet-700' },
  长辈提醒: { icon: '👵', color: '#ea580c', bg: 'bg-orange-100 text-orange-700' },
};
