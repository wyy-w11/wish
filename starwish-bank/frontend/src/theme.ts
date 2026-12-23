import type { Role } from './types';

export type VisualStyle = 'kawaii' | 'scifi' | 'guofeng' | 'fresh' | 'pop' | 'dream';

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
  introChapter: string;
  introTitle: string;
  introSub: string;
  introIcon: string;
  isDark?: boolean;
}

export const VISUAL_STYLES: Record<VisualStyle, StyleConfig> = {
  kawaii: {
    id: 'kawaii',
    name: '可爱软萌风',
    badge: '🍬 糖果云朵',
    desc: '站酷快乐体 + 飘浮云朵气球动态背景',
    cssClass: 'theme-kawaii',
    header: 'bg-gradient-to-r from-pink-500 via-sky-400 to-amber-400',
    sidebar: 'bg-white/92 border-pink-200 text-slate-800',
    sidebarActive: 'bg-gradient-to-r from-pink-500 to-sky-400 text-white shadow-md',
    accentText: 'text-pink-600',
    introBg: 'from-pink-400 via-sky-300 to-amber-200 text-slate-900',
    introChapter: 'CHAPTER 01 · CANDY CLOUD WORLD',
    introTitle: '推开魔法门 · 软萌星愿屋',
    introSub: '云朵气球缓缓升起，宇航员小星兽正在等你开启今日冒险！',
    introIcon: '🧸',
  },
  scifi: {
    id: 'scifi',
    name: '霸气科幻风',
    badge: '🚀 星际跃迁',
    desc: 'Orbitron 机甲体 + 飞船穿梭星海背景',
    cssClass: 'theme-scifi',
    header: 'bg-gradient-to-r from-slate-950 via-cyan-900 to-violet-900 border-b border-cyan-400/40',
    sidebar: 'bg-slate-950/92 border-cyan-500/35 text-slate-100',
    sidebarActive: 'bg-gradient-to-r from-cyan-500 to-violet-600 text-white shadow-[0_0_18px_rgba(34,211,238,0.5)]',
    accentText: 'text-cyan-300',
    introBg: 'from-slate-950 via-indigo-950 to-cyan-950 text-cyan-50',
    introChapter: 'STARWISH COMMAND · HYPERJUMP INITIATED',
    introTitle: '正在跃迁至星愿空间站',
    introSub: '全息导航已锁定 · 星际引擎点火 · 欢迎登舰！',
    introIcon: '🚀',
    isDark: true,
  },
  guofeng: {
    id: 'guofeng',
    name: '酷炫国风',
    badge: '🏮 水墨飞花',
    desc: '马善政毛笔楷书 + 微风红枫墨竹飘落',
    cssClass: 'theme-guofeng',
    header: 'bg-gradient-to-r from-red-900 via-amber-800 to-stone-900 border-b-2 border-amber-400/60',
    sidebar: 'bg-[#fdf8ec]/96 border-[#d6be90] text-stone-900',
    sidebarActive: 'bg-gradient-to-r from-red-800 to-amber-700 text-amber-50 shadow-md',
    accentText: 'text-red-900',
    introBg: 'from-[#2a1810] via-[#5c2c1d] to-[#b45309] text-amber-50',
    introChapter: '卷首 · 墨香传家',
    introTitle: '星愿书院 · 启卷',
    introSub: '清风拂竹叶，一笔一划记成长，满室皆温情',
    introIcon: '🏮',
  },
  fresh: {
    id: 'fresh',
    name: '清新森林风',
    badge: '🌿 晨风绿叶',
    desc: '思源宋体 + 森林微风吹落嫩叶动态背景',
    cssClass: 'theme-fresh',
    header: 'bg-gradient-to-r from-emerald-600 via-teal-500 to-sky-500',
    sidebar: 'bg-white/94 border-emerald-200 text-slate-800',
    sidebarActive: 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md',
    accentText: 'text-emerald-700',
    introBg: 'from-emerald-700 via-teal-600 to-sky-500 text-white',
    introChapter: 'MORNING FOREST · NEW DAY',
    introTitle: '晨风穿过森林 · 见证成长',
    introSub: '微风轻拂绿叶，记录孩子的每一次发光瞬间',
    introIcon: '🌿',
  },
  pop: {
    id: 'pop',
    name: '元气潮玩风',
    badge: '⚡ 波普星芒',
    desc: '站酷黄油潮玩体 + 活力星芒流动背景',
    cssClass: 'theme-pop',
    header: 'bg-gradient-to-r from-violet-600 via-fuchsia-500 to-orange-500',
    sidebar: 'bg-white/94 border-violet-200 text-slate-800',
    sidebarActive: 'bg-gradient-to-r from-violet-600 to-orange-500 text-white shadow-md',
    accentText: 'text-violet-700',
    introBg: 'from-violet-700 via-fuchsia-600 to-orange-500 text-white',
    introChapter: 'LEVEL UP · TEAM READY',
    introTitle: '元气打卡小队 · 出发！',
    introSub: '能量满格，和好朋友一起并肩冲榜、解锁新成就！',
    introIcon: '⚡',
  },
  dream: {
    id: 'dream',
    name: '梦幻魔法风',
    badge: '🔮 极光萤火',
    desc: '龙藏行书体 + 极光紫夜萤火虫飘舞',
    cssClass: 'theme-dream',
    header: 'bg-gradient-to-r from-purple-950 via-fuchsia-900 to-indigo-900 border-b border-fuchsia-400/40',
    sidebar: 'bg-[#1a1038]/94 border-purple-500/35 text-purple-50',
    sidebarActive: 'bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white shadow-[0_0_18px_rgba(217,70,239,0.5)]',
    accentText: 'text-fuchsia-300',
    introBg: 'from-[#0f0724] via-[#3b0764] to-[#701a75] text-fuchsia-100',
    introChapter: 'MYSTIC REALM · PORTAL OPEN',
    introTitle: '踏入极光魔法秘境',
    introSub: '萤火虫点亮星愿之门，每一个梦想都拥有魔法',
    introIcon: '🔮',
    isDark: true,
  },
};

export const ROLE_DEFAULT_STYLE: Record<Role, VisualStyle> = {
  child: 'kawaii',
  parent: 'fresh',
  grandparent: 'guofeng',
  friend: 'pop',
  admin: 'scifi',
};

export const ROLE_LABEL: Record<Role, string> = {
  admin: '管理员',
  child: '孩子',
  parent: '父母',
  grandparent: '爷爷奶奶',
  friend: '小伙伴',
};

export const THEMES: Record<Role, { label: string; emoji: string; subtitle: string; page: string; header: string; accentText: string }> = {
  child: { label: '小明（孩子）', emoji: '👦', subtitle: '星愿星球 · 攒积分换心愿', page: '', header: VISUAL_STYLES.kawaii.header, accentText: VISUAL_STYLES.kawaii.accentText },
  parent: { label: '父母视角', emoji: '👩', subtitle: '快捷打分 · 协力审核 · 成长看板', page: '', header: VISUAL_STYLES.fresh.header, accentText: VISUAL_STYLES.fresh.accentText },
  grandparent: { label: '爷爷奶奶关怀版', emoji: '👵', subtitle: '大白话大字 · 语音播报 · 轻松夸夸加分', page: '', header: VISUAL_STYLES.guofeng.header, accentText: VISUAL_STYLES.guofeng.accentText },
  friend: { label: '小伙伴视角', emoji: '👧', subtitle: '好友排行榜 · 五维度 PK · 群聊互动', page: '', header: VISUAL_STYLES.pop.header, accentText: VISUAL_STYLES.pop.accentText },
  admin: { label: '系统管理员', emoji: '🧑‍💼', subtitle: '任务与礼物库 · 心愿审批 · 审计日志', page: '', header: VISUAL_STYLES.scifi.header, accentText: VISUAL_STYLES.scifi.accentText },
};

export const CATEGORIES: string[] = ['学习习惯', '家务劳动', '运动健康', '早睡早起'];

export const CATEGORY_META: Record<string, { icon: string; color: string; bg: string }> = {
  学习习惯: { icon: '📚', color: '#0ea5e9', bg: 'bg-sky-100 text-sky-800' },
  家务劳动: { icon: '🧹', color: '#10b981', bg: 'bg-emerald-100 text-emerald-800' },
  运动健康: { icon: '⚽', color: '#f97316', bg: 'bg-orange-100 text-orange-800' },
  早睡早起: { icon: '🌙', color: '#8b5cf6', bg: 'bg-violet-100 text-violet-800' },
  宠爱加分: { icon: '💖', color: '#ec4899', bg: 'bg-pink-100 text-pink-800' },
  礼物兑换: { icon: '🎁', color: '#f43f5e', bg: 'bg-rose-100 text-rose-800' },
  期初结转: { icon: '✨', color: '#64748b', bg: 'bg-slate-100 text-slate-800' },
  星愿储蓄: { icon: '🐷', color: '#d97706', bg: 'bg-amber-100 text-amber-800' },
  心愿众筹: { icon: '🌟', color: '#ec4899', bg: 'bg-pink-100 text-pink-800' },
  幸运扭蛋: { icon: '🎰', color: '#7c3aed', bg: 'bg-violet-100 text-violet-800' },
  长辈提醒: { icon: '👵', color: '#ea580c', bg: 'bg-orange-100 text-orange-800' },
};
