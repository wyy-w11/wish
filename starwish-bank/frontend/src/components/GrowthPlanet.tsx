import { useState } from 'react';
import { Compass, Sparkles, CheckCircle2, Circle, Target, Rocket } from 'lucide-react';
import type { Summary, WishPlan } from '../types';
import { Progress } from './common';

const PET_STAGES = [
  { min: 0, name: '星光萌芽蛋', emoji: '🥚', aura: 'from-sky-300 to-indigo-400', tip: '每天打卡帮我破壳成长吧！' },
  { min: 200, name: '星愿小灵兽', emoji: '🐣', aura: 'from-amber-300 to-pink-400', tip: '哇！你已经攒了好多星光啦！' },
  { min: 500, name: '火箭宇航喵', emoji: '🐱', aura: 'from-violet-400 to-sky-400', tip: '系好安全带，准备飞向目标心愿！' },
  { min: 1000, name: '银河小队长', emoji: '🦊', aura: 'from-amber-400 to-orange-500', tip: '坚持习惯的你就是银河最亮的星！' },
  { min: 2000, name: '宇宙守护神兽', emoji: '🐉', aura: 'from-yellow-300 to-rose-500', tip: '终极形态已解锁，太厉害啦！' },
];

const LANDMARKS = [
  { cat: '学习习惯', name: '星光图书馆', icon: '🏛️', target: 150, color: 'from-sky-400 to-blue-500' },
  { cat: '家务劳动', name: '整洁糖果屋', icon: '🏡', target: 60, color: 'from-emerald-400 to-teal-500' },
  { cat: '运动健康', name: '能量火箭台', icon: '🚀', target: 100, color: 'from-orange-400 to-rose-500' },
  { cat: '早睡早起', name: '月亮许愿树', icon: '🌙', target: 60, color: 'from-violet-400 to-indigo-500' },
];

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
  const [hearts, setHearts] = useState<number[]>([]);
  const [speechIdx, setSpeechIdx] = useState(0);

  let stage = PET_STAGES[0];
  for (const st of PET_STAGES) {
    if (summary.totalEarned >= st.min) stage = st;
  }

  const catMap = Object.fromEntries(summary.categories.map((c) => [c.category, c.points]));
  const weakest = [...summary.categories].sort((a, b) => a.points - b.points)[0];

  const lines = [
    stage.tip,
    plan
      ? plan.remainingPoints > 0
        ? `距离「${plan.gift_name}」只差 ${plan.remainingPoints} 分，预计 ${plan.estimatedDays} 天拿下！`
        : `🎉 耶！「${plan.gift_name}」积分已经够啦，快去商城兑换吧！`
      : '点右边按钮，让我帮你定制一份专属心愿计划吧！',
    weakest ? `悄悄告诉你：「${weakest.category}」建筑还差一点能量，今天试试看～` : '今天也要元气满满哦！',
    summary.savingsTotal ? `存钱罐里还有 ${summary.savingsTotal} 分正在生利息，小小理财家太棒了！` : '闲置积分存进星愿存钱罐还能赚利息哦！',
  ];

  const petClick = () => {
    setPetBounce(true);
    setSpeechIdx((i) => (i + 1) % lines.length);
    const id = Date.now();
    setHearts((h) => [...h.slice(-4), id]);
    setTimeout(() => setPetBounce(false), 450);
    setTimeout(() => setHearts((h) => h.filter((x) => x !== id)), 1200);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-5">
      {/* 左：互动成长星球 & 电子小星兽 */}
      <div className="relative overflow-hidden rounded-4xl bg-gradient-to-br from-indigo-950 via-slate-900 to-sky-950 p-6 text-white shadow-xl xl:col-span-3">
        {/* 星空装饰 */}
        <div className="pointer-events-none absolute inset-0 opacity-40">
          <div className="absolute left-8 top-6 h-1.5 w-1.5 rounded-full bg-yellow-200 animate-pulse" />
          <div className="absolute right-16 top-10 h-2 w-2 rounded-full bg-sky-200 animate-pulse" />
          <div className="absolute left-1/3 top-4 h-1 w-1 rounded-full bg-white" />
          <div className="absolute bottom-12 right-12 h-1.5 w-1.5 rounded-full bg-amber-300 animate-pulse" />
          <div className="absolute -right-12 -top-12 h-52 w-52 rounded-full bg-sky-500/20 blur-3xl" />
          <div className="absolute -bottom-16 -left-10 h-52 w-52 rounded-full bg-violet-500/20 blur-3xl" />
        </div>

        <div className="relative flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-lg font-extrabold text-amber-300">
              <Rocket className="h-5 w-5" /> 我的星愿成长星球
            </div>
            <div className="text-xs text-sky-200/80">完成不同分类任务点亮 4 座星球地标，点击小星兽可互动鼓励</div>
          </div>
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">
            {stage.emoji} {stage.name}
          </span>
        </div>

        <div className="relative mt-5 flex flex-col items-center gap-5 md:flex-row">
          {/* 星球主体 + 点击互动小星兽 */}
          <div className="relative flex flex-col items-center">
            <button
              type="button"
              onClick={petClick}
              title="点我互动！"
              className={`group relative flex h-40 w-40 items-center justify-center rounded-full bg-gradient-to-br ${stage.aura} shadow-[0_0_50px_rgba(56,189,248,0.45)] transition duration-300 hover:scale-105 ${petBounce ? 'scale-110 -translate-y-2' : ''}`}
            >
              {/* 行星光环 */}
              <div className="pointer-events-none absolute -inset-3 rounded-full border-2 border-dashed border-amber-300/50 animate-[spin_24s_linear_infinite]" />
              <div className="pointer-events-none absolute inset-2 rounded-full border border-white/30" />
              <span className="select-none text-7xl drop-shadow-lg transition group-hover:rotate-6">{stage.emoji}</span>
              {hearts.map((id) => (
                <span key={id} className="pointer-events-none absolute -top-2 animate-bounce text-2xl">💖</span>
              ))}
            </button>
            <div className="mt-3 max-w-[230px] rounded-2xl border border-white/15 bg-white/10 px-3 py-2 text-center text-xs leading-relaxed text-sky-100 backdrop-blur">
              “{lines[speechIdx]}”
              <div className="mt-0.5 text-[10px] text-amber-300/90">👆 点击小星兽切换互动台词</div>
            </div>
          </div>

          {/* 星球 4 座成长地标建筑 */}
          <div className="grid flex-1 grid-cols-2 gap-3 w-full">
            {LANDMARKS.map((lm) => {
              const pts = catMap[lm.cat] || 0;
              const pct = Math.min(100, Math.round((pts / lm.target) * 100));
              const lv = pts >= lm.target ? 3 : pts >= lm.target * 0.5 ? 2 : pts > 0 ? 1 : 0;
              return (
                <div key={lm.cat} className="rounded-3xl border border-white/15 bg-white/10 p-3 backdrop-blur transition hover:bg-white/15">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">{lm.icon}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${lv >= 3 ? 'bg-amber-400 text-slate-900' : 'bg-white/15 text-sky-100'}`}>
                      {lv >= 3 ? '✨ 满级点亮' : `Lv.${lv}`}
                    </span>
                  </div>
                  <div className="mt-1.5 text-sm font-bold">{lm.name}</div>
                  <div className="text-[11px] text-sky-200/80">{lm.cat} · {pts} 分</div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/20">
                    <div className={`h-full rounded-full bg-gradient-to-r ${lm.color} transition-all duration-700`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 右：个性化心愿达成计划器卡片 */}
      <div className="flex flex-col justify-between rounded-4xl border-2 border-sky-200 bg-gradient-to-b from-sky-50 via-white to-amber-50/40 p-6 shadow-lg xl:col-span-2">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-lg font-extrabold text-sky-800">
              <Compass className="h-5 w-5 text-sky-500" /> 我的专属心愿计划
            </div>
            <button
              onClick={onOpenPlanner}
              className="btn rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-500 px-3 py-1.5 text-xs text-white shadow"
            >
              <Sparkles className="h-3.5 w-3.5" /> {plan ? '重新定制' : '定制计划'}
            </button>
          </div>

          {!plan ? (
            <div className="mt-6 rounded-3xl border-2 border-dashed border-sky-200 bg-white p-5 text-center">
              <div className="text-4xl">🎯</div>
              <div className="mt-2 font-bold text-slate-700">还没定制专属心愿计划</div>
              <div className="mt-1 text-xs text-slate-500">选一个最想要的礼物，回答 3 个小问题，系统为你生成每日攒分路线图！</div>
              <button onClick={onOpenPlanner} className="btn mt-4 bg-gradient-to-r from-sky-500 to-amber-400 text-white shadow">
                立即开始定制计划
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <div className="rounded-3xl bg-white p-3.5 shadow-sm border border-sky-100">
                <div className="flex items-center justify-between text-sm font-bold">
                  <span className="flex items-center gap-1.5 text-slate-800">
                    <Target className="h-4 w-4 text-amber-500" />
                    {plan.gift?.icon || '🎁'} {plan.gift_name}
                  </span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-700">
                    {plan.remainingPoints === 0 ? '🎉 可立即兑换' : `预计 ${plan.estimatedDays} 天达成`}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {plan.focusAreas.map((a) => (
                    <span key={a} className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">#{a}</span>
                  ))}
                  <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
                    {plan.pace === 'sprint' ? '🚀 冲刺节奏' : '🌱 轻松节奏'} · 每日 {plan.daily_target} 分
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

              <div>
                <div className="mb-1.5 text-xs font-bold text-slate-500">系统推荐今日行动清单</div>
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
              {plan.motto && (
                <div className="rounded-2xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                  💪 宣言：{plan.motto}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
