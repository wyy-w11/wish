import { useState } from 'react';
import { Compass, Sparkles, CheckCircle2, Circle, Target, Rocket } from 'lucide-react';
import type { Summary, WishPlan } from '../types';
import { Modal, Progress } from './common';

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
      { lv: 1, min: 1, name: '毛坯读书棚', desc: '简陋砖墙小棚配一盏小台灯', emoji: '🧱' },
      { lv: 2, min: 50, name: '温馨木屋书房', desc: '尖顶原木小屋，飘出淡淡书香', emoji: '🏡' },
      { lv: 3, min: 120, name: '青砖雅致书院', desc: '两层飞檐阁楼，藏书满架', emoji: '🏯' },
      { lv: 4, min: 220, name: '气派星光图书馆大楼', desc: '穹顶玻璃幕墙摩天知识圣殿', emoji: '🏛️' },
    ],
  },
  {
    cat: '家务劳动',
    title: '整洁糖果屋',
    color: 'from-emerald-400 to-teal-500',
    stages: [
      { lv: 0, min: 0, name: '杂乱小土坡', desc: '快来整理出第一块净土', emoji: '🪴' },
      { lv: 1, min: 1, name: '毛坯小砖房', desc: '刚刚打扫干净的小起居室', emoji: '🧱' },
      { lv: 2, min: 30, name: '田园温馨木屋', desc: '窗明几净的阳光小木屋', emoji: '🏠' },
      { lv: 3, min: 70, name: '精致花园洋房', desc: '带绿植露台的双层花园屋', emoji: '🏘️' },
      { lv: 4, min: 110, name: '梦幻糖果大城堡', desc: '闪耀童话尖塔的超级城堡', emoji: '🏰' },
    ],
  },
  {
    cat: '运动健康',
    title: '航天火箭基地',
    color: 'from-orange-400 to-rose-500',
    stages: [
      { lv: 0, min: 0, name: '平坦空操场', desc: '等待迈出运动第一步', emoji: '🏟️' },
      { lv: 1, min: 1, name: '简易起跑道', desc: '画上起跑线的热身小营地', emoji: '🏁' },
      { lv: 2, min: 40, name: '木质体能训练营', desc: '配备跳绳与单杠的活力营地', emoji: '⛺' },
      { lv: 3, min: 90, name: '星际火箭发射坪', desc: '蓄势待发的科幻发射塔架', emoji: '🚀' },
      { lv: 4, min: 140, name: '巨型未来航天中心', desc: '多轨星际空港与光束发射站', emoji: '🛰️' },
    ],
  },
  {
    cat: '早睡早起',
    title: '星月天文殿',
    color: 'from-violet-400 to-indigo-500',
    stages: [
      { lv: 0, min: 0, name: '静谧夜草地', desc: '按时睡觉点亮第一颗星', emoji: '🌾' },
      { lv: 1, min: 1, name: '小小露营帐篷', desc: '盖好小被子的温馨睡袋帐篷', emoji: '⛺' },
      { lv: 2, min: 25, name: '树屋观星小屋', desc: '建在月亮树上的木质观星房', emoji: '🌳' },
      { lv: 3, min: 55, name: '银月守望灯塔', desc: '每晚准时亮起的柔和星月塔', emoji: '🗼' },
      { lv: 4, min: 90, name: '璀璨星月天文殿堂', desc: '悬浮星环的皇家天文观象宫', emoji: '🌙' },
    ],
  },
];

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

/** 根据等级绘制不同的建筑矢量插画（0空地 -> 1毛坯 -> 2木屋 -> 3馆舍 -> 4气派摩天大楼） */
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
          {/* Lv.1 毛坯小砖棚 */}
          <rect x="18" y="24" width="28" height="18" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1.5" />
          <line x1="18" y1="30" x2="46" y2="30" stroke="#94a3b8" strokeWidth="1" />
          <line x1="18" y1="36" x2="46" y2="36" stroke="#94a3b8" strokeWidth="1" />
          <rect x="28" y="32" width="8" height="10" fill="#475569" />
          <polygon points="15,24 32,16 49,24" fill="#94a3b8" />
        </>
      )}
      {lv === 2 && (
        <>
          {/* Lv.2 温馨尖顶木屋 */}
          <rect x="16" y="22" width="32" height="20" rx="2" fill="#d97706" />
          <polygon points="12,23 32,10 52,23" fill="#b45309" />
          <rect x="28" y="30" width="8" height="12" rx="1" fill="#78350f" />
          <rect x="19" y="26" width="6" height="6" rx="1" fill="#fef08a" />
          <rect x="39" y="26" width="6" height="6" rx="1" fill="#fef08a" />
        </>
      )}
      {lv === 3 && (
        <>
          {/* Lv.3 两层典雅馆舍 */}
          <rect x="12" y="24" width="40" height="18" rx="2" fill="#e0f2fe" />
          <rect x="18" y="13" width="28" height="12" rx="1" fill="#bae6fd" />
          <polygon points="10,24 32,14 54,24" fill={accent} />
          <polygon points="16,13 32,5 48,13" fill={accent} />
          <rect x="28" y="31" width="8" height="11" fill="#0369a1" />
          <rect x="16" y="28" width="6" height="5" fill="#fde047" />
          <rect x="42" y="28" width="6" height="5" fill="#fde047" />
        </>
      )}
      {lv >= 4 && (
        <>
          {/* Lv.4 气派摩天地标大楼 + 穹顶 + 星光塔尖 */}
          <rect x="10" y="22" width="12" height="20" rx="1" fill="#38bdf8" opacity="0.85" />
          <rect x="42" y="22" width="12" height="20" rx="1" fill="#38bdf8" opacity="0.85" />
          <rect x="20" y="10" width="24" height="32" rx="2" fill={accent} />
          <path d="M22 10 Q32 0 42 10 Z" fill="#fbbf24" />
          <line x1="32" y1="2" x2="32" y2="6" stroke="#fef08a" strokeWidth="2" />
          <circle cx="32" cy="2" r="2" fill="#fef08a" />
          {[15, 21, 27, 33].map((y) => (
            <g key={y}>
              <rect x="24" y={y} width="5" height="3" fill="#fef9c3" />
              <rect x="35" y={y} width="5" height="3" fill="#fef9c3" />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

/** 随总积分进化的动态星球（0分光秃荒星 -> 100分绿洲 -> 300分小镇 -> 600+分高楼林立小人走动的未来都市星球） */
function EvolvingPlanetGraphic({ totalEarned, onClick, bouncing }: { totalEarned: number; onClick: () => void; bouncing: boolean }) {
  const tier = totalEarned >= 600 ? 3 : totalEarned >= 300 ? 2 : totalEarned >= 100 ? 1 : 0;
  const tierMeta = [
    { name: 'Lv.1 光秃小行星', grad1: '#94a3b8', grad2: '#475569', cat: '🥚' },
    { name: 'Lv.2 萌芽绿洲星', grad1: '#4ade80', grad2: '#0f766e', cat: '🐣' },
    { name: 'Lv.3 活力星愿小镇', grad1: '#38bdf8', grad2: '#1d4ed8', cat: '🐱' },
    { name: 'Lv.4 璀璨未来都市星', grad1: '#c084fc', grad2: '#1e1b4b', cat: '🦁' },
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

        {/* 外层轨道环 */}
        <ellipse cx="110" cy="118" rx="98" ry="30" fill="none" stroke="rgba(251,191,36,0.45)" strokeWidth="2" strokeDasharray="6 5" transform="rotate(-14 110 118)" />

        {/* 星球本体 */}
        <circle cx="110" cy="122" r="68" fill="url(#plGrad)" stroke="rgba(255,255,255,0.4)" strokeWidth="2" />

        {/* Stage 0：光秃秃的陨石坑 */}
        {tier === 0 && (
          <g opacity="0.45" fill="#1e293b">
            <ellipse cx="86" cy="118" rx="12" ry="8" />
            <ellipse cx="136" cy="136" rx="15" ry="10" />
            <circle cx="115" cy="96" r="6" />
          </g>
        )}

        {/* Stage 1+：长出草地与小树、第一间木屋 */}
        {tier >= 1 && (
          <g>
            <path d="M56 112 Q85 95 110 105 Q138 92 166 114 Q145 142 110 144 Q74 142 56 112 Z" fill="#22c55e" opacity="0.35" />
            {/* 顶部小树 */}
            <line x1="78" y1="68" x2="78" y2="56" stroke="#78350f" strokeWidth="3" />
            <circle cx="78" cy="52" r="8" fill="#4ade80" />
            {/* 小木屋 */}
            <rect x="132" y="54" width="16" height="14" fill="#f59e0b" />
            <polygon points="129,55 140,45 151,55" fill="#b45309" />
            {/* 星球上走动的小人 1 */}
            <g className="animate-bounce">
              <circle cx="96" cy="53" r="3.5" fill="#fef08a" />
              <line x1="96" y1="56.5" x2="96" y2="63" stroke="#fff" strokeWidth="2" />
            </g>
          </g>
        )}

        {/* Stage 2+：小镇建筑、风车与更多走动小人 */}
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

        {/* Stage 3：璀璨未来大都市高楼群 + 霓虹穹顶 + 环绕飞船 */}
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
            {/* 绕行小飞船 */}
            <text x="184" y="72" fontSize="20">🚀</text>
            <text x="16" y="156" fontSize="16">✨</text>
          </g>
        )}

        {/* 中心小星兽头像 */}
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
  const [petBounce, setPetBounce] = useState(false);
  const [speechIdx, setSpeechIdx] = useState(0);
  const [inspectLine, setInspectLine] = useState<BuildingLine | null>(null);

  const catMap = Object.fromEntries(summary.categories.map((c) => [c.category, c.points]));
  const weakest = [...summary.categories].sort((a, b) => a.points - b.points)[0];

  const lines = [
    summary.totalEarned === 0
      ? '星球还是光秃秃的荒星呢！快去完成第一个任务，建起毛坯小屋吧！'
      : summary.totalEarned >= 600
        ? '哇！你的星球已经进化成高楼林立、小人漫步的璀璨未来都市啦！'
        : `继续攒积分！达到 ${summary.totalEarned < 100 ? 100 : summary.totalEarned < 300 ? 300 : 600} 分星球就会解锁更繁华的城市景观！`,
    plan
      ? plan.remainingPoints > 0
        ? `距离「${plan.gift_name}」只差 ${plan.remainingPoints} 分，预计 ${plan.estimatedDays} 天拿下！`
        : `🎉 「${plan.gift_name}」积分已够，快去心愿兑换屋拿下吧！`
      : '点右边按钮，定制一份属于你的心愿计划吧！',
    weakest ? `点击任意建筑卡片可以查看“毛坯 → 木屋 → 大楼”升级蓝图，今天试试「${weakest.category}」吧～` : '今天也要元气满满哦！',
  ];

  const petClick = () => {
    setPetBounce(true);
    setSpeechIdx((i) => (i + 1) % lines.length);
    setTimeout(() => setPetBounce(false), 450);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-5">
      {/* 左：动态演化都市星球 + 四大建筑升级平台 */}
      <div className="relative overflow-hidden rounded-4xl bg-gradient-to-br from-indigo-950 via-slate-900 to-sky-950 p-6 text-white shadow-xl xl:col-span-3">
        <div className="relative flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xl font-extrabold text-amber-300">
              <Rocket className="h-5 w-5" /> 我的星愿演化都市星球 &amp; 建筑升级平台
            </div>
            <div className="text-xs text-sky-200/85">总积分驱动星球从光秃荒星进化为繁华都市 · 点击下方建筑查看 4 阶进化蓝图</div>
          </div>
        </div>

        <div className="relative mt-4 flex flex-col items-center gap-5 md:flex-row">
          <div className="flex flex-col items-center">
            <EvolvingPlanetGraphic totalEarned={summary.totalEarned} onClick={petClick} bouncing={petBounce} />
            <div className="mt-2.5 max-w-[235px] rounded-2xl border border-white/15 bg-white/10 px-3 py-2 text-center text-xs leading-relaxed text-sky-100 backdrop-blur">
              “{lines[speechIdx]}”
            </div>
          </div>

          {/* 四大分类 4 阶建筑升级卡片 */}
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
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-extrabold ${cur.lv >= 4 ? 'bg-amber-400 text-slate-900' : 'bg-white/20 text-sky-100'}`}>
                        Lv.{cur.lv} {cur.lv >= 4 ? '满级大楼' : ''}
                      </span>
                      <div className="mt-1 truncate text-sm font-extrabold">{cur.name}</div>
                      <div className="text-[11px] text-sky-200/80">{line.cat} · {pts} 分</div>
                    </div>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/20">
                    <div className={`h-full rounded-full bg-gradient-to-r ${line.color} transition-all duration-700`} style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-1 flex justify-between text-[10px] text-sky-200/80">
                    <span>{cur.desc}</span>
                    <span>{next ? `距 Lv.${next.lv} 差 ${next.min - pts}分` : '✨ 已满级'}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 右：个性化心愿达成计划器 */}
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
                {plan.recommendedTasks.map((t) => (
                  <li key={t.id} className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs ${t.doneToday ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-100 bg-white text-slate-700'}`}>
                    {t.doneToday ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" /> : <Circle className="h-4 w-4 shrink-0 text-slate-300" />}
                    <span className="text-base">{t.icon}</span>
                    <span className={`flex-1 font-semibold ${t.doneToday ? 'line-through opacity-75' : ''}`}>{t.name}</span>
                    <span className="font-extrabold text-amber-500">+{t.points}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* 建筑 4 阶进化蓝图详情弹窗 */}
      <Modal open={!!inspectLine} onClose={() => setInspectLine(null)} title={inspectLine ? `🏛️ ${inspectLine.title} · 建筑演化升级蓝图` : ''} wide>
        {inspectLine && (
          <div className="space-y-4">
            <div className="text-sm text-slate-600">
              当前「{inspectLine.cat}」累计积分：<b className="text-lg text-sky-600">{catMap[inspectLine.cat] || 0} 分</b>（高等级建筑会自动展示在你的个人简介名片中！）
            </div>
            <div className="grid gap-3 sm:grid-cols-5">
              {inspectLine.stages.map((st) => {
                const unlocked = (catMap[inspectLine.cat] || 0) >= st.min;
                return (
                  <div key={st.lv} className={`flex flex-col items-center rounded-3xl border-2 p-3 text-center ${unlocked ? 'border-amber-400 bg-amber-50/70 shadow' : 'border-dashed border-slate-200 bg-slate-50 opacity-60'}`}>
                    <div className="rounded-2xl bg-slate-900 p-2">
                      <BuildingGraphic lv={st.lv} accent="#38bdf8" />
                    </div>
                    <div className="mt-2 text-xs font-extrabold text-amber-700">Lv.{st.lv}</div>
                    <div className="mt-0.5 text-sm font-bold text-slate-800">{st.name}</div>
                    <div className="mt-1 text-[11px] text-slate-500">{st.desc}</div>
                    <div className="mt-auto pt-2 text-[11px] font-bold text-sky-600">{unlocked ? '✅ 已解锁' : `需 ${st.min} 分`}</div>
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
