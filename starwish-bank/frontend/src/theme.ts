import type { Role } from './types';

export interface Theme {
  role: Role;
  label: string;
  emoji: string;
  subtitle: string;
  page: string; // 页面背景渐变
  header: string; // 顶部栏渐变
  accent: string; // 主按钮
  accentText: string;
  soft: string; // 浅色块
  ring: string;
  chip: string; // 切换栏激活态
}

export const THEMES: Record<Role, Theme> = {
  child: {
    role: 'child', label: '小明视角', emoji: '👦', subtitle: '天空蓝 + 暖阳金 · 我的成长星球',
    page: 'bg-gradient-to-br from-sky-100 via-sky-50 to-amber-100',
    header: 'bg-gradient-to-r from-sky-500 via-sky-400 to-amber-400',
    accent: 'bg-gradient-to-r from-sky-500 to-amber-400 hover:from-sky-600 hover:to-amber-500 text-white',
    accentText: 'text-sky-600', soft: 'bg-sky-50 border-sky-100', ring: 'ring-sky-300',
    chip: 'bg-gradient-to-r from-sky-500 to-amber-400 text-white shadow-lg',
  },
  parent: {
    role: 'parent', label: '父母视角', emoji: '👩', subtitle: '薄荷绿 + 温馨蓝 · 成长打分工作台',
    page: 'bg-gradient-to-br from-emerald-50 via-teal-50 to-sky-100',
    header: 'bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500',
    accent: 'bg-gradient-to-r from-emerald-500 to-sky-500 hover:from-emerald-600 hover:to-sky-600 text-white',
    accentText: 'text-emerald-600', soft: 'bg-emerald-50 border-emerald-100', ring: 'ring-emerald-300',
    chip: 'bg-gradient-to-r from-emerald-500 to-sky-500 text-white shadow-lg',
  },
  grandparent: {
    role: 'grandparent', label: '爷爷奶奶视角', emoji: '👴', subtitle: '大字号 · 高对比 · 暖心宠爱',
    page: 'bg-gradient-to-br from-orange-50 via-amber-50 to-red-50',
    header: 'bg-gradient-to-r from-orange-600 via-red-500 to-orange-500',
    accent: 'bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 text-white',
    accentText: 'text-orange-700', soft: 'bg-orange-50 border-orange-200', ring: 'ring-orange-400',
    chip: 'bg-gradient-to-r from-orange-600 to-red-500 text-white shadow-lg',
  },
  friend: {
    role: 'friend', label: '朋友们视角', emoji: '👧', subtitle: '元气紫 + 竞技橙 · 一起 PK 一起进步',
    page: 'bg-gradient-to-br from-violet-100 via-fuchsia-50 to-orange-100',
    header: 'bg-gradient-to-r from-violet-600 via-fuchsia-500 to-orange-400',
    accent: 'bg-gradient-to-r from-violet-600 to-orange-500 hover:from-violet-700 hover:to-orange-600 text-white',
    accentText: 'text-violet-600', soft: 'bg-violet-50 border-violet-100', ring: 'ring-violet-300',
    chip: 'bg-gradient-to-r from-violet-600 to-orange-500 text-white shadow-lg',
  },
  admin: {
    role: 'admin', label: '系统管理员', emoji: '🧑‍💼', subtitle: '专业深蓝 · 数据看板与规则中心',
    page: 'bg-gradient-to-br from-slate-100 via-blue-50 to-indigo-100',
    header: 'bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-800',
    accent: 'bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-800 hover:to-indigo-800 text-white',
    accentText: 'text-blue-800', soft: 'bg-blue-50 border-blue-100', ring: 'ring-blue-300',
    chip: 'bg-gradient-to-r from-blue-800 to-indigo-700 text-white shadow-lg',
  },
};

export const ROLE_ORDER: Role[] = ['child', 'parent', 'grandparent', 'friend', 'admin'];

export const ROLE_LABEL: Record<Role, string> = {
  admin: '管理员', child: '小明', parent: '父母', grandparent: '爷爷奶奶', friend: '朋友',
};

export const CATEGORY_META: Record<string, { color: string; icon: string; bg: string }> = {
  学习习惯: { color: '#0ea5e9', icon: '📚', bg: 'bg-sky-100 text-sky-700' },
  家务劳动: { color: '#10b981', icon: '🧹', bg: 'bg-emerald-100 text-emerald-700' },
  运动健康: { color: '#f97316', icon: '🏃', bg: 'bg-orange-100 text-orange-700' },
  早睡早起: { color: '#8b5cf6', icon: '🌙', bg: 'bg-violet-100 text-violet-700' },
  宠爱加分: { color: '#ef4444', icon: '❤️', bg: 'bg-rose-100 text-rose-700' },
  礼物兑换: { color: '#64748b', icon: '🎁', bg: 'bg-slate-100 text-slate-700' },
  期初结转: { color: '#64748b', icon: '💼', bg: 'bg-slate-100 text-slate-700' },
};

export const CATEGORIES = ['学习习惯', '家务劳动', '运动健康', '早睡早起'];
