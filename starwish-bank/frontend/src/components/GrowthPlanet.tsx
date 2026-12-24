import { useEffect, useState } from 'react';
import { Compass, Sparkles, CheckCircle2, Circle, Target, Rocket, RefreshCw } from 'lucide-react';
import type { Summary, WishPlan } from '../types';
import { Modal, Progress, useApp } from './common';

export interface BuildingStage {
  lv: number;
  min: number;
  name: string;
  desc: string;
  emoji: string;
}

export interface BuildingLine {
  cat: string;
  title: string;
  color: string;
  stages: BuildingStage[];
}

export const BUILDING_LINES: BuildingLine[] = [
  {
    cat: '学习习惯',
    title: '知识图书馆',
    color: 'from-sky-400 to-blue-500',
    stages: [
      { lv: 0, min: 0, name: '荒芜空地', desc: '等待放进第一本书籍', emoji: '🌱' },
      { lv: 1, min: 40, name: '毛坯读书棚', desc: '简陋砖墙小棚配一盏台灯', emoji: '🧱' },
      { lv: 2, min: 100, name: '原木小书屋', desc: '尖顶原木小屋飘出淡淡书香', emoji: '🏡' },
      { lv: 3, min: 180, name: '砖瓦阅览室', desc: '整洁安静的社区小书房', emoji: '🏠' },
      { lv: 4, min: 280, name: '青砖雅致书院', desc: '两层青砖院落藏书满架', emoji: '🏯' },
      { lv: 5, min: 400, name: '飞檐藏书阁', desc: '古韵飞檐三层典藏书楼', emoji: '🏮' },
      { lv: 6, min: 550, name: '阳光玻璃图书馆', desc: '通透采光的现代学习馆', emoji: '🏢' },
      { lv: 7, min: 720, name: '学院钟楼大厅', desc: '庄严时钟塔与全景阅览厅', emoji: '🕰️' },
      { lv: 8, min: 920, name: '双塔智慧中心', desc: '连廊双子塔知识科研地标', emoji: '🏙️' },
      { lv: 9, min: 1180, name: '穹顶星光图书馆', desc: '流光穹顶摩天知识圣殿', emoji: '🏛️' },
      { lv: 10, min: 1500, name: '宇宙知识圣殿', desc: '悬浮星环终极人类智慧塔', emoji: '🌌' },
    ],
  },
  {
    cat: '家务劳动',
    title: '整洁糖果屋',
    color: 'from-emerald-400 to-teal-500',
    stages: [
      { lv: 0, min: 0, name: '杂乱小土坡', desc: '快来整理出第一块净土', emoji: '🪴' },
      { lv: 1, min: 35, name: '毛坯小砖房', desc: '刚刚打扫干净的小起居室', emoji: '🧱' },
      { lv: 2, min: 90, name: '田园温馨木屋', desc: '窗明几净的阳光小木屋', emoji: '🏡' },
      { lv: 3, min: 160, name: '暖阳红瓦房', desc: '花香满院的整洁砖瓦屋', emoji: '🏠' },
      { lv: 4, min: 250, name: '精致花园洋房', desc: '带绿植露台的双层花园屋', emoji: '🏘️' },
      { lv: 5, min: 360, name: '糖果甜品工坊', desc: '飘满烘焙香气的甜蜜小楼', emoji: '🧁' },
      { lv: 6, min: 500, name: '彩绘阳光别墅', desc: '彩色玻璃窗与喷泉庭院', emoji: '🏡' },
      { lv: 7, min: 660, name: '童话风车庄园', desc: '旋转风车与大草坪庄园', emoji: '🎡' },
      { lv: 8, min: 850, name: '奶油尖塔城堡', desc: '童话尖塔双翼梦幻城堡', emoji: '🏰' },
      { lv: 9, min: 1100, name: '皇家糖果宫殿', desc: '金顶璀璨的星光甜心宫', emoji: '👑' },
      { lv: 10, min: 1400, name: '云端糖果帝国', desc: '彩虹星环环绕的云端仙境', emoji: '🌈' },
    ],
  },
  {
    cat: '运动健康',
    title: '航天火箭基地',
    color: 'from-orange-400 to-rose-500',
    stages: [
      { lv: 0, min: 0, name: '平坦空操场', desc: '等待迈出运动第一步', emoji: '🏟️' },
      { lv: 1, min: 35, name: '简易起跑道', desc: '画上起跑线的热身小营地', emoji: '🏁' },
      { lv: 2, min: 90, name: '木质训练营', desc: '配备跳绳单杠的活力营地', emoji: '⛺' },
      { lv: 3, min: 160, name: '社区户外球场', desc: '挥洒汗水的标准塑胶场', emoji: '⚽' },
      { lv: 4, min: 250, name: '活力健身馆', desc: '专业器械齐全的运动大厅', emoji: '🏋️' },
      { lv: 5, min: 360, name: '综合体育中心', desc: '流线型屋顶奥林匹克场馆', emoji: '🏅' },
      { lv: 6, min: 500, name: '火箭组装厂房', desc: '制造星际飞船的巨型车间', emoji: '🛠️' },
      { lv: 7, min: 660, name: '星际火箭发射坪', desc: '蓄势待发的科幻发射塔架', emoji: '🚀' },
      { lv: 8, min: 850, name: '轨道航天空港', desc: '多轨起降的太空航站楼', emoji: '🛸' },
      { lv: 9, min: 1100, name: '量子推进基地', desc: '高能光束环绕的未来基地', emoji: '⚡' },
      { lv: 10, min: 1400, name: '银河星际总署', desc: '横跨星海的终极太空枢纽', emoji: '🛰️' },
    ],
  },
  {
    cat: '早睡早起',
    title: '星月天文殿',
    color: 'from-violet-400 to-indigo-500',
    stages: [
      { lv: 0, min: 0, name: '静谧夜草地', desc: '按时睡觉点亮第一颗星', emoji: '🌾' },
      { lv: 1, min: 30, name: '露营小帐篷', desc: '盖好小被子的温馨帐篷', emoji: '⛺' },
      { lv: 2, min: 80, name: '树屋观星房', desc: '建在月亮树上的木质小屋', emoji: '🌳' },
      { lv: 3, min: 140, name: '萤火观星亭', desc: '夏夜萤火围绕的安静凉亭', emoji: '🏮' },
      { lv: 4, min: 220, name: '银月守望灯塔', desc: '每晚准时亮起的柔和灯塔', emoji: '🗼' },
      { lv: 5, min: 320, name: '星空圆顶屋', desc: '装有天文望远镜的圆顶房', emoji: '🔭' },
      { lv: 6, min: 450, name: '极光观测台', desc: '仰望极光流淌的高山台站', emoji: '🌠' },
      { lv: 7, min: 600, name: '弦月天文馆', desc: '全景星象仪与月相回廊', emoji: '🏛️' },
      { lv: 8, min: 780, name: '星座悬空阁', desc: '十二星座流光点缀的云阁', emoji: '✨' },
      { lv: 9, min: 1000, name: '皇家星环殿堂', desc: '悬浮金月星环的观象圣殿', emoji: '🌙' },
      { lv: 10, min: 1300, name: '永恒月神圣殿', desc: '守护好梦的星河终极神殿', emoji: '🪐' },
    ],
  },
];

// 按四大偏好分类内置的丰富可替换任务库（确保“换一个”永远有新鲜任务可选）
const CURATED_TASK_POOL: Record<string, { name: string; icon: string; points: number; category: string }[]> = {
  学习习惯: [
    { name: '按时完成家庭作业', icon: '📝', points: 10, category: '学习习惯' },
    { name: '课外阅读 30 分钟', icon: '📖', points: 8, category: '学习习惯' },
    { name: '认真练字一页', icon: '✍️', points: 6, category: '学习习惯' },
    { name: '背诵一首古诗词', icon: '📜', points: 6, category: '学习习惯' },
    { name: '口算练习 20 题全对', icon: '🔢', points: 8, category: '学习习惯' },
    { name: '跟读英语绘本 15 分钟', icon: '🔤', points: 7, category: '学习习惯' },
    { name: '整理今日错题本', icon: '📒', points: 9, category: '学习习惯' },
    { name: '睡前预习明天新课', icon: '💡', points: 7, category: '学习习惯' },
  ],
  家务劳动: [
    { name: '整理自己的房间', icon: '🧹', points: 8, category: '家务劳动' },
    { name: '饭后主动帮忙洗碗', icon: '🍽️', points: 6, category: '家务劳动' },
    { name: '垃圾分类并倒垃圾', icon: '♻️', points: 5, category: '家务劳动' },
    { name: '给家里绿植浇水', icon: '🪴', points: 4, category: '家务劳动' },
    { name: '自己叠好被子与衣物', icon: '🛏️', points: 6, category: '家务劳动' },
    { name: '帮忙擦拭餐桌与茶几', icon: '🧽', points: 5, category: '家务劳动' },
    { name: '把鞋子整齐摆进鞋柜', icon: '👟', points: 4, category: '家务劳动' },
    { name: '当一次买菜拎包小帮手', icon: '🧺', points: 7, category: '家务劳动' },
  ],
  运动健康: [
    { name: '跳绳 500 下', icon: '🪢', points: 8, category: '运动健康' },
    { name: '户外运动 1 小时', icon: '⚽', points: 10, category: '运动健康' },
    { name: '做一套眼保健操', icon: '👀', points: 5, category: '运动健康' },
    { name: '亲子慢跑或骑行 20 分钟', icon: '🚴', points: 9, category: '运动健康' },
    { name: '拉伸热身 15 分钟', icon: '🤸', points: 6, category: '运动健康' },
    { name: '喝足 6 杯温开水', icon: '💧', points: 5, category: '运动健康' },
    { name: '打羽毛球/乒乓球半小时', icon: '🏸', points: 9, category: '运动健康' },
    { name: '光盘不挑食吃光蔬菜', icon: '🥦', points: 7, category: '运动健康' },
  ],
  早睡早起: [
    { name: '21:30 前准时上床睡觉', icon: '🌙', points: 6, category: '早睡早起' },
    { name: '7:00 前自己起床不赖床', icon: '⏰', points: 6, category: '早睡早起' },
    { name: '睡前 30 分钟不看电子屏', icon: '📵', points: 7, category: '早睡早起' },
    { name: '晚间认真刷牙洗脸', icon: '🪥', points: 5, category: '早睡早起' },
    { name: '提前收拾好明天书包', icon: '🎒', points: 6, category: '早睡早起' },
    { name: '午休安静闭眼 20 分钟', icon: '😴', points: 5, category: '早睡早起' },
    { name: '独立关灯乖乖入睡', icon: '🌟', points: 7, category: '早睡早起' },
    { name: '早起自主穿衣洗漱完毕', icon: '☀️', points: 6, category: '早睡早起' },
  ],
};

export function getBuildingStage(line: BuildingLine, points: number) {
  let cur = line.stages[0];
  let next: BuildingStage | null = line.stages[1] || null;
  for (let i = 0; i < line.stages.length; i++) {
    if (points >= line.stages[i].min) {
      cur = line.stages[i];
      next = line.stages[i + 1] || null;
    }
  }
  const pct = next
    ? Math.min(100, Math.round(((points - cur.min) / Math.max(1, next.min - cur.min)) * 100))
    : 100;
  return { cur, next, pct };
}

/** 11 阶段渐进式建筑矢量插画（Lv.0 空地 → Lv.1 毛坯 → … → Lv.10 宇宙星环终极圣殿） */
function BuildingGraphic({ lv, accent }: { lv: number; accent: string }) {
  return (
    <svg viewBox="0 0 64 48" className="h-12 w-16 shrink-0">
      <rect x="2" y="42" width="60" height="4" rx="2" fill="rgba(255,255,255,0.22)" />
      {lv === 0 && (
        <>
          <circle cx="24" cy="40" r="4" fill="#94a3b8" opacity="0.6" />
          <circle cx="38" cy="41" r="3" fill="#64748b" opacity="0.6" />
          <path d="M32 42 L32 32 M32 35 Q37 31 39 34 M32 36 Q27 32 25 35" stroke="#4ade80" strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      )}
      {lv === 1 && (
        <>
          <rect x="20" y="26" width="24" height="16" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1.5" />
          <line x1="20" y1="32" x2="44" y2="32" stroke="#94a3b8" strokeWidth="1" />
          <rect x="29" y="34" width="6" height="8" fill="#475569" />
          <polygon points="17,26 32,19 47,26" fill="#94a3b8" />
        </>
      )}
      {lv === 2 && (
        <>
          <rect x="17" y="23" width="30" height="19" rx="2" fill="#d97706" />
          <polygon points="13,24 32,11 51,24" fill="#b45309" />
          <rect x="28" y="31" width="8" height="11" rx="1" fill="#78350f" />
          <rect x="20" y="27" width="5" height="5" rx="1" fill="#fef08a" />
          <rect x="39" y="27" width="5" height="5" rx="1" fill="#fef08a" />
        </>
      )}
      {lv === 3 && (
        <>
          <rect x="14" y="22" width="36" height="20" rx="2" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.2" />
          <polygon points="10,23 32,10 54,23" fill="#ea580c" />
          <rect x="44" y="12" width="4" height="8" fill="#9a3412" />
          <rect x="28" y="31" width="8" height="11" fill="#92400e" />
          <rect x="18" y="26" width="6" height="6" rx="1" fill="#38bdf8" />
          <rect x="40" y="26" width="6" height="6" rx="1" fill="#38bdf8" />
        </>
      )}
      {lv === 4 && (
        <>
          <rect x="12" y="24" width="40" height="18" rx="2" fill="#e0f2fe" />
          <rect x="18" y="13" width="28" height="12" rx="1" fill="#bae6fd" />
          <polygon points="10,24 32,14 54,24" fill={accent} />
          <polygon points="16,13 32,5 48,13" fill={accent} />
          <rect x="28" y="31" width="8" height="11" fill="#0369a1" />
          <rect x="16" y="28" width="6" height="5" fill="#fde047" />
          <rect x="42" y="28" width="6" height="5" fill="#fde047" />
        </>
      )}
      {lv === 5 && (
        <>
          <rect x="14" y="28" width="36" height="14" fill="#fee2e2" />
          <rect x="19" y="18" width="26" height="10" fill="#fecaca" />
          <rect x="24" y="10" width="16" height="8" fill="#fca5a5" />
          <path d="M9 28 Q32 21 55 28 Z" fill="#b91c1c" />
          <path d="M14 18 Q32 12 50 18 Z" fill="#dc2626" />
          <path d="M19 10 Q32 3 45 10 Z" fill="#f59e0b" />
          <rect x="29" y="33" width="6" height="9" fill="#7f1d1d" />
        </>
      )}
      {lv === 6 && (
        <>
          <rect x="10" y="16" width="44" height="26" rx="3" fill="#0ea5e9" opacity="0.9" />
          <rect x="14" y="19" width="36" height="18" rx="2" fill="#bae6fd" opacity="0.8" />
          <line x1="26" y1="19" x2="26" y2="37" stroke="#0284c7" strokeWidth="1.2" />
          <line x1="38" y1="19" x2="38" y2="37" stroke="#0284c7" strokeWidth="1.2" />
          <line x1="14" y1="28" x2="50" y2="28" stroke="#0284c7" strokeWidth="1.2" />
          <path d="M10 16 Q32 7 54 16 Z" fill={accent} />
        </>
      )}
      {lv === 7 && (
        <>
          <rect x="12" y="24" width="40" height="18" rx="2" fill="#e2e8f0" />
          <rect x="24" y="8" width="16" height="34" rx="2" fill={accent} />
          <polygon points="22,8 32,1 42,8" fill="#fbbf24" />
          <circle cx="32" cy="17" r="4.5" fill="#fef9c3" stroke="#0f172a" strokeWidth="1" />
          <line x1="32" y1="17" x2="32" y2="14" stroke="#0f172a" strokeWidth="1" />
          <line x1="32" y1="17" x2="34.5" y2="17" stroke="#0f172a" strokeWidth="1" />
          <rect x="15" y="29" width="6" height="6" fill="#fef08a" />
          <rect x="43" y="29" width="6" height="6" fill="#fef08a" />
        </>
      )}
      {lv === 8 && (
        <>
          <rect x="12" y="10" width="14" height="32" rx="2" fill={accent} />
          <rect x="38" y="10" width="14" height="32" rx="2" fill={accent} />
          <rect x="24" y="21" width="16" height="6" fill="#38bdf8" />
          <polygon points="12,10 19,3 26,10" fill="#fbbf24" />
          <polygon points="38,10 45,3 52,10" fill="#fbbf24" />
          {[14, 21, 28, 35].map((y) => (
            <g key={y}>
              <rect x="16" y={y} width="6" height="3" fill="#fef9c3" />
              <rect x="42" y={y} width="6" height="3" fill="#fef9c3" />
            </g>
          ))}
        </>
      )}
      {lv === 9 && (
        <>
          <rect x="9" y="21" width="12" height="21" rx="1" fill="#38bdf8" opacity="0.85" />
          <rect x="43" y="21" width="12" height="21" rx="1" fill="#38bdf8" opacity="0.85" />
          <rect x="20" y="10" width="24" height="32" rx="2" fill={accent} />
          <path d="M21 10 Q32 0 43 10 Z" fill="#fbbf24" />
          <line x1="32" y1="1" x2="32" y2="5" stroke="#fef08a" strokeWidth="2" />
          <circle cx="32" cy="1.5" r="2" fill="#fef08a" />
          {[15, 21, 27, 33].map((y) => (
            <g key={y}>
              <rect x="24" y={y} width="5" height="3" fill="#fef9c3" />
              <rect x="35" y={y} width="5" height="3" fill="#fef9c3" />
            </g>
          ))}
        </>
      )}
      {lv >= 10 && (
        <>
          <ellipse cx="32" cy="16" rx="27" ry="6" fill="none" stroke="#fbbf24" strokeWidth="1.6" strokeDasharray="4 3" />
          <rect x="8" y="22" width="12" height="20" rx="2" fill="#818cf8" />
          <rect x="44" y="22" width="12" height="20" rx="2" fill="#818cf8" />
          <rect x="19" y="8" width="26" height="34" rx="3" fill={accent} stroke="#fef08a" strokeWidth="1.2" />
          <path d="M20 8 Q32 -2 44 8 Z" fill="#fbbf24" />
          <circle cx="32" cy="3" r="2.6" fill="#fef08a" />
          {[13, 19, 25, 31, 36].map((y) => (
            <g key={y}>
              <rect x="23" y={y} width="6" height="2.8" fill="#fef9c3" />
              <rect x="35" y={y} width="6" height="2.8" fill="#fef9c3" />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

/** 随总积分进化的 5 阶动态星球（0 荒星 → 200 绿洲 → 600 小镇 → 1500 都市 → 3000+ 星河帝国） */
function EvolvingPlanetGraphic({ totalEarned, onClick, bouncing }: { totalEarned: number; onClick: () => void; bouncing: boolean }) {
  const tier = totalEarned >= 3000 ? 4 : totalEarned >= 1500 ? 3 : totalEarned >= 600 ? 2 : totalEarned >= 200 ? 1 : 0;
  const tierMeta = [
    { name: 'Lv.1 光秃小行星', grad1: '#94a3b8', grad2: '#475569', cat: '🥚' },
    { name: 'Lv.2 萌芽绿洲星', grad1: '#4ade80', grad2: '#0f766e', cat: '🐣' },
    { name: 'Lv.3 活力星愿小镇', grad1: '#38bdf8', grad2: '#1d4ed8', cat: '🐱' },
    { name: 'Lv.4 璀璨未来都市星', grad1: '#c084fc', grad2: '#1e1b4b', cat: '🦁' },
    { name: 'Lv.5 银河传奇帝国星', grad1: '#fbbf24', grad2: '#4c1d95', cat: '👑' },
  ][tier];

  return (
    <button
      type="button"
      onClick={onClick}
      title="点我互动！积分越多星球越繁华"
      className={`group relative flex flex-col items-center transition duration-300 hover:scale-105 ${bouncing ? 'scale-110 -translate-y-1' : ''}`}
    >
      <svg viewBox="0 0 220 220" className="h-52 w-52 drop-shadow-[0_0_28px_rgba(56,189,248,0.45)]">
        <defs>
          <radialGradient id="plGrad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor={tierMeta.grad1} />
            <stop offset="100%" stopColor={tierMeta.grad2} />
          </radialGradient>
        </defs>
        <ellipse cx="110" cy="118" rx="98" ry="30" fill="none" stroke="rgba(251,191,36,0.45)" strokeWidth="2" strokeDasharray="6 5" transform="rotate(-14 110 118)" />
        {tier >= 4 && (
          <ellipse cx="110" cy="118" rx="105" ry="38" fill="none" stroke="rgba(56,189,248,0.55)" strokeWidth="2" transform="rotate(16 110 118)" />
        )}
        <circle cx="110" cy="122" r="68" fill="url(#plGrad)" stroke="rgba(255,255,255,0.4)" strokeWidth="2" />
        {tier === 0 && (
          <g opacity="0.45" fill="#1e293b">
            <ellipse cx="86" cy="118" rx="12" ry="8" />
            <ellipse cx="136" cy="136" rx="15" ry="10" />
            <circle cx="115" cy="96" r="6" />
          </g>
        )}
        {tier >= 1 && (
          <g>
            <path d="M56 112 Q85 95 110 105 Q138 92 166 114 Q145 142 110 144 Q74 142 56 112 Z" fill="#22c55e" opacity="0.35" />
            <line x1="78" y1="68" x2="78" y2="56" stroke="#78350f" strokeWidth="3" />
            <circle cx="78" cy="52" r="8" fill="#4ade80" />
            <rect x="132" y="54" width="16" height="14" fill="#f59e0b" />
            <polygon points="129,55 140,45 151,55" fill="#b45309" />
            <g className="animate-bounce">
              <circle cx="96" cy="53" r="3.5" fill="#fef08a" />
              <line x1="96" y1="56.5" x2="96" y2="63" stroke="#fff" strokeWidth="2" />
            </g>
          </g>
        )}
        {tier >= 2 && (
          <g>
            <rect x="52" y="68" width="14" height="22" rx="1" fill="#38bdf8" />
            <rect x="55" y="72" width="3" height="3" fill="#fef08a" />
            <rect x="60" y="72" width="3" height="3" fill="#fef08a" />
            <rect x="152" y="66" width="15" height="24" rx="1" fill="#f472b6" />
            <g className="animate-pulse">
              <circle cx="122" cy="52" r="3.5" fill="#f472b6" />
              <line x1="122" y1="55.5" x2="122" y2="62" stroke="#fff" strokeWidth="2" />
            </g>
          </g>
        )}
        {tier >= 3 && (
          <g>
            <rect x="97" y="24" width="26" height="34" rx="2" fill="#38bdf8" stroke="#bae6fd" strokeWidth="1.2" />
            <path d="M99 24 Q110 11 121 24 Z" fill="#fbbf24" />
            <rect x="103" y="30" width="4" height="4" fill="#fef08a" />
            <rect x="113" y="30" width="4" height="4" fill="#fef08a" />
            <rect x="103" y="39" width="4" height="4" fill="#fef08a" />
            <rect x="113" y="39" width="4" height="4" fill="#fef08a" />
            <rect x="70" y="42" width="16" height="26" rx="1" fill="#818cf8" />
            <rect x="134" y="40" width="16" height="28" rx="1" fill="#f59e0b" />
            <text x="184" y="72" fontSize="20">🚀</text>
            <text x="16" y="156" fontSize="16">✨</text>
          </g>
        )}
        <circle cx="110" cy="126" r="30" fill="rgba(255,255,255,0.22)" stroke="rgba(255,255,255,0.65)" strokeWidth="2" />
        <text x="110" y="138" textAnchor="middle" fontSize="34">{tierMeta.cat}</text>
      </svg>
      <span className="mt-1 rounded-full bg-amber-400/90 px-3 py-0.5 text-xs font-extrabold text-slate-900 shadow">
        {tierMeta.name}（累计 {totalEarned} 分）
      </span>
    </button>
  );
}

export default function GrowthPlanet({
  summary,
  plan,
  onOpenPlanner,
}: {
  summary: Summary;
  plan: WishPlan | null;
  onOpenPlanner: () => void;
}) {
  const { toast } = useApp();
  const [petBounce, setPetBounce] = useState(false);
  const [speechIdx, setSpeechIdx] = useState(0);
  const [inspectLine, setInspectLine] = useState<BuildingLine | null>(null);
  const [swappedTasks, setSwappedTasks] = useState<Record<number, { name: string; icon: string; points: number; category: string }>>({});

  // 计划变更时重置本地替换记录
  useEffect(() => {
    setSwappedTasks({});
  }, [plan?.id, plan?.created_at]);

  const catMap = Object.fromEntries(summary.categories.map((c) => [c.category, c.points]));
  const weakest = [...summary.categories].sort((a, b) => a.points - b.points)[0];

  const nextPlanetThreshold = summary.totalEarned < 200 ? 200 : summary.totalEarned < 600 ? 600 : summary.totalEarned < 1500 ? 1500 : 3000;
  const lines = [
    summary.totalEarned === 0
      ? '星球还是光秃秃的荒星呢！快去攒积分建起第一座建筑吧！'
      : summary.totalEarned >= 3000
        ? '哇！你的星球已经进化成银河传奇帝国星啦！'
        : `继续攒积分！达到 ${nextPlanetThreshold} 分星球就会解锁更繁华的景观！`,
    plan
      ? plan.remainingPoints > 0
        ? `距离「${plan.gift_name}」只差 ${plan.remainingPoints} 分，预计 ${plan.estimatedDays} 天拿下！`
        : `🎉 「${plan.gift_name}」积分已够，快去心愿兑换屋拿下吧！`
      : '点右边按钮，定制一份属于你的心愿计划吧！',
    weakest ? `建筑最高可升至 Lv.10 终极圣殿！今天试试「${weakest.category}」吧～` : '今天也要元气满满哦！',
  ];

  const petClick = () => {
    setPetBounce(true);
    setSpeechIdx((i) => (i + 1) % lines.length);
    setTimeout(() => setPetBounce(false), 450);
  };

  // 按已选偏好分类智能“换一个”任务
  const swapOneTask = (idx: number, currentCat?: string) => {
    if (!plan) return;
    const allowedCats: string[] = (plan.focusAreas && plan.focusAreas.length > 0)
      ? plan.focusAreas
      : Object.keys(CURATED_TASK_POOL);

    const shownNames = new Set(
      plan.recommendedTasks.map((t, i) => (swappedTasks[i]?.name || t.name))
    );

    // 优先同分类替换，其次从已选偏好分类池中抽取未展示的任务
    const sameCatPool = (currentCat && CURATED_TASK_POOL[currentCat])
      ? CURATED_TASK_POOL[currentCat].filter((x) => !shownNames.has(x.name))
      : [];
    const prefPool = allowedCats
      .flatMap((c) => CURATED_TASK_POOL[c] || [])
      .filter((x) => !shownNames.has(x.name));

    const candidates = sameCatPool.length > 0 ? sameCatPool : prefPool;
    if (candidates.length === 0) {
      toast('当前偏好分类下的任务已全部轮换过一轮啦！', 'info');
      return;
    }
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    setSwappedTasks((prev) => ({ ...prev, [idx]: pick }));
    toast(`已换为「${pick.name}」（${pick.category}）`, 'success');
  };

  return (
    <div className="grid gap-6 xl:grid-cols-5">
      {/* 左：动态演化都市星球 + 四大 10 级建筑升级平台 */}
      <div className="relative overflow-hidden rounded-4xl bg-gradient-to-br from-indigo-950 via-slate-900 to-sky-950 p-6 text-white shadow-xl xl:col-span-3">
        <div className="relative flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xl font-extrabold text-amber-300">
              <Rocket className="h-5 w-5" /> 我的星愿星球
            </div>
            <div className="text-xs text-sky-200/85">点击建筑可查看 10 级演化图鉴</div>
          </div>
        </div>

        <div className="relative mt-4 flex flex-col items-center gap-5 md:flex-row">
          <div className="flex flex-col items-center">
            <EvolvingPlanetGraphic totalEarned={summary.totalEarned} onClick={petClick} bouncing={petBounce} />
            <div className="mt-2.5 max-w-[235px] rounded-2xl border border-white/15 bg-white/10 px-3 py-2 text-center text-xs leading-relaxed text-sky-100 backdrop-blur">
              “{lines[speechIdx]}”
            </div>
          </div>

          {/* 四大分类 10 级建筑升级卡片 */}
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 w-full">
            {BUILDING_LINES.map((line) => {
              const pts = catMap[line.cat] || 0;
              const { cur, next, pct } = getBuildingStage(line, pts);
              const accentHex = line.cat === '学习习惯' ? '#38bdf8' : line.cat === '家务劳动' ? '#10b981' : line.cat === '运动健康' ? '#f97316' : '#a78bfa';
              return (
                <button
                  key={line.cat}
                  type="button"
                  onClick={() => setInspectLine(line)}
                  className="rounded-3xl border border-white/15 bg-white/10 p-3.5 text-left backdrop-blur transition hover:bg-white/20 hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <BuildingGraphic lv={cur.lv} accent={accentHex} />
                    <div className="flex-1 min-w-0">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-extrabold ${cur.lv >= 10 ? 'bg-amber-400 text-slate-900' : cur.lv >= 5 ? 'bg-sky-400/30 text-amber-200' : 'bg-white/20 text-sky-100'}`}>
                        Lv.{cur.lv} / 10 {cur.lv >= 10 ? '👑 满级' : ''}
                      </span>
                      <div className="mt-1 truncate text-sm font-extrabold">{cur.name}</div>
                      <div className="text-[11px] text-sky-200/80">{line.cat} · {pts} 分</div>
                    </div>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/20">
                    <div className={`h-full rounded-full bg-gradient-to-r ${line.color} transition-all duration-700`} style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-1 flex justify-between gap-1 text-[10px] text-sky-200/80">
                    <span className="truncate">{cur.desc}</span>
                    <span className="shrink-0">{next ? `距 Lv.${next.lv} 差 ${next.min - pts}分` : '✨ 已满级'}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 右：个性化心愿达成计划器（支持按偏好一键换任务） */}
      <div className="flex flex-col justify-between rounded-4xl border-2 border-sky-200 bg-gradient-to-b from-sky-50 via-white to-amber-50/40 p-6 shadow-lg xl:col-span-2">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-lg font-extrabold text-sky-800">
              <Compass className="h-5 w-5 text-sky-500" /> 我的专属心愿计划
            </div>
            <button onClick={onOpenPlanner} className="btn rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-500 px-3 py-1.5 text-xs text-white shadow">
              <Sparkles className="h-3.5 w-3.5" /> {plan ? '重新定制' : '定制计划'}
            </button>
          </div>
          {!plan ? (
            <div className="mt-6 rounded-3xl border-2 border-dashed border-sky-200 bg-white p-5 text-center">
              <div className="text-4xl">🎯</div>
              <div className="mt-2 font-bold text-slate-700">还没定制专属心愿计划</div>
              <div className="mt-1 text-xs text-slate-500">选一个最想要的礼物，回答 3 个小问题，系统为你生成每日攒分路线图！</div>
              <button onClick={onOpenPlanner} className="btn mt-4 bg-gradient-to-r from-sky-500 to-amber-400 text-white shadow">立即开始定制计划</button>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <div className="rounded-3xl bg-white p-3.5 shadow-sm border border-sky-100">
                <div className="flex items-center justify-between text-sm font-bold">
                  <span className="flex items-center gap-1.5 text-slate-800"><Target className="h-4 w-4 text-amber-500" />{plan.gift?.icon || '🎁'} {plan.gift_name}</span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-700">
                    {plan.remainingPoints === 0 ? '🎉 可立即兑换' : `预计 ${plan.estimatedDays} 天达成`}
                  </span>
                </div>
                <div className="mt-2.5">
                  <div className="mb-1 flex justify-between text-xs text-slate-500">
                    <span>今日计划进度：{plan.todayEarned} / {plan.daily_target} 分</span>
                    <span className="font-bold text-sky-600">{plan.todayProgress}%</span>
                  </div>
                  <Progress value={plan.todayProgress} className="h-2" barClass="bg-gradient-to-r from-sky-400 to-emerald-400" />
                </div>
              </div>
              <ul className="space-y-1.5">
                {plan.recommendedTasks.map((t, idx) => {
                  const activeTask = swappedTasks[idx] || t;
                  return (
                    <li key={`${t.id}-${idx}`} className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs ${t.doneToday && !swappedTasks[idx] ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-100 bg-white text-slate-700'}`}>
                      {t.doneToday && !swappedTasks[idx] ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" /> : <Circle className="h-4 w-4 shrink-0 text-slate-300" />}
                      <span className="text-base">{activeTask.icon}</span>
                      <span className={`flex-1 truncate font-semibold ${t.doneToday && !swappedTasks[idx] ? 'line-through opacity-75' : ''}`}>{activeTask.name}</span>
                      <span className="shrink-0 font-extrabold text-amber-500">+{activeTask.points}</span>
                      <button
                        type="button"
                        onClick={() => swapOneTask(idx, activeTask.category)}
                        title="不喜欢这个？按已选偏好换一个"
                        className="shrink-0 rounded-xl bg-slate-100 p-1.5 text-slate-500 transition hover:bg-sky-100 hover:text-sky-600 active:rotate-180"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* 建筑 10 级进化图鉴详情弹窗 */}
      <Modal open={!!inspectLine} onClose={() => setInspectLine(null)} title={inspectLine ? `🏛️ ${inspectLine.title} · 10 级演化升级图鉴` : ''} wide>
        {inspectLine && (
          <div className="space-y-4">
            <div className="text-sm text-slate-600">
              当前「{inspectLine.cat}」累计积分：<b className="text-lg text-sky-600">{catMap[inspectLine.cat] || 0} 分</b>
            </div>
            <div className="grid max-h-[62vh] gap-2.5 overflow-y-auto pr-1 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
              {inspectLine.stages.map((st) => {
                const unlocked = (catMap[inspectLine.cat] || 0) >= st.min;
                return (
                  <div key={st.lv} className={`flex flex-col items-center rounded-3xl border-2 p-2.5 text-center ${unlocked ? 'border-amber-400 bg-amber-50/70 shadow-sm' : 'border-dashed border-slate-200 bg-slate-50 opacity-65'}`}>
                    <div className="rounded-2xl bg-slate-900 p-1.5">
                      <BuildingGraphic lv={st.lv} accent="#38bdf8" />
                    </div>
                    <div className="mt-1.5 text-xs font-extrabold text-amber-700">Lv.{st.lv}</div>
                    <div className="mt-0.5 text-xs font-bold text-slate-800">{st.name}</div>
                    <div className="mt-0.5 text-[10px] text-slate-500">{st.desc}</div>
                    <div className="mt-auto pt-1.5 text-[10px] font-bold text-sky-600">{unlocked ? '✅ 已解锁' : `需 ${st.min} 分`}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
