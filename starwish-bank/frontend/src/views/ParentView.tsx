import { useEffect, useMemo, useState } from 'react';
import { Area, Bar, BarChart, CartesianGrid, Cell, Legend, Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ComposedChart } from 'recharts';
import { ClipboardCheck, Gift, LineChart as LineIcon, PieChart as PieIcon, Star, CheckCircle2, Wallet, Clock } from 'lucide-react';
import { api } from '../api';
import type { CategoryTotal, PointLog, Redemption, Setting, Summary, Task, TrendPoint } from '../types';
import { CATEGORIES, CATEGORY_META } from '../theme';
import { Card, Empty, Loading, SectionTitle, celebrate, timeAgo, useApi, useApp } from '../components/common';
import { StarBankPanel, GachaAndCoopPanel } from '../components/StarBankAndPlay';
import WishProposalPanel from '../components/WishProposalPanel';
import WishWarehousePanel from '../components/WishWarehousePanel';
import TaskCheckinPanel from '../components/TaskCheckinPanel';
import GrowthReportCard from '../components/GrowthReportCard';

const PRAISE = ['太棒了！👍', '进步很大！', '认真负责 💯', '坚持就是胜利', '妈妈为你骄傲 ❤️', '自觉性真强', '继续保持哦', '超出预期 🌟'];

export default function ParentView({ activeTab = 'score' }: { activeTab?: string }) {
  const { user, toast, refresh } = useApp();
  const tasks = useApi<Task[]>('/tasks');
  const summary = useApi<Summary>('/child/summary');
  const trend = useApi<TrendPoint[]>('/stats/trend?days=14');
  const cats = useApi<CategoryTotal[]>('/stats/categories');
  const reds = useApi<Redemption[]>('/redemptions');
  const logs = useApi<PointLog[]>('/logs?limit=8&type=task');
  const settings = useApi<Setting[]>('/settings');
  const maxPts = Number(settings.data?.find((s) => s.key === 'parent_max_task_points')?.value || 30);

  const [cat, setCat] = useState(CATEGORIES[0]);
  const [taskId, setTaskId] = useState<number | null>(null);
  const [points, setPoints] = useState(5);
  const [tags, setTags] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const catTasks = useMemo(() => (tasks.data || []).filter((t) => t.category === cat), [tasks.data, cat]);
  const task = (tasks.data || []).find((t) => t.id === taskId) || null;
  useEffect(() => { if (task) setPoints(task.points); }, [taskId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!catTasks.find((t) => t.id === taskId) && catTasks[0]) setTaskId(catTasks[0].id); }, [catTasks]); // eslint-disable-line react-hooks/exhaustive-deps

  const stars = task ? Math.max(1, Math.min(5, Math.round((points / Math.max(task.points, 1)) * 3))) : 3;
  const setStars = (n: number) => task && setPoints(Math.max(1, Math.min(maxPts, Math.round((task.points * n) / 3))));

  const submit = async () => {
    if (!task) return toast('请先选择一个任务', 'info');
    setBusy(true);
    try {
      const comment = [...tags, note.trim()].filter(Boolean).join(' ');
      const r = await api.post<{ balance: number }>('/scores', { taskId: task.id, points, comment });
      celebrate();
      toast(`✅ 已为小明加 ${points} 分「${task.name}」，当前可用 ${r.balance} 分`, 'success');
      setTags([]); setNote('');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const fulfill = async (r: Redemption) => {
    try {
      await api.post(`/redemptions/${r.id}/fulfill`);
      celebrate();
      toast(`🎁 已确认发放「${r.gift_name}」，心愿已兑现！`, 'success');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); }
  };

  const pending = (reds.data || []).filter((r) => r.status === 'pending');
  const done = (reds.data || []).filter((r) => r.status === 'fulfilled');
  const s = summary.data;

  return (
    <div className="space-y-6">
      {/* 概览 */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { icon: <Wallet />, label: '小明可用积分', value: s?.balance ?? '-', cls: 'from-emerald-500 to-teal-500' },
          { icon: <Star />, label: '今日已获得', value: s ? `+${s.todayEarned}` : '-', cls: 'from-teal-500 to-sky-500' },
          { icon: <Clock />, label: '待兑现心愿', value: pending.length, cls: 'from-sky-500 to-blue-500' },
          { icon: <CheckCircle2 />, label: '连续打卡', value: s ? `${s.streak} 天` : '-', cls: 'from-emerald-400 to-lime-500' },
        ].map((k) => (
          <div key={k.label} className={`rounded-3xl bg-gradient-to-br ${k.cls} p-4 text-white shadow-lg`}>
            <div className="flex items-center gap-2 text-sm opacity-90">{k.icon}{k.label}</div>
            <div className="mt-1 text-3xl font-extrabold">{k.value}</div>
          </div>
        ))}
      </div>

      {activeTab === 'score' && (
      <div className="grid gap-6 xl:grid-cols-5">
        {/* 打分工作台 */}
        <Card className="xl:col-span-3">
          <SectionTitle icon={<ClipboardCheck className="text-emerald-500" />} title="快捷任务打分工作台" extra={<span className="text-sm text-slate-500">打分人：{user.avatar} {user.name}</span>} />
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button key={c} onClick={() => setCat(c)} className={`rounded-2xl px-4 py-2 text-sm font-bold transition ${cat === c ? 'bg-gradient-to-r from-emerald-500 to-sky-500 text-white shadow' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}>{CATEGORY_META[c].icon} {c}</button>
            ))}
          </div>
          {tasks.loading && !tasks.data ? <Loading /> : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {catTasks.map((t) => (
                <button key={t.id} onClick={() => setTaskId(t.id)} className={`flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition ${taskId === t.id ? 'border-emerald-400 bg-emerald-50 shadow' : 'border-slate-100 bg-white hover:border-emerald-200'}`}>
                  <span className="text-3xl">{t.icon}</span>
                  <div className="flex-1"><div className="font-bold">{t.name}</div><div className="text-xs text-slate-500">{t.description}</div></div>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-sm font-bold text-emerald-700">+{t.points}</span>
                </button>
              ))}
              {catTasks.length === 0 && <Empty text="该分类暂无任务，请管理员添加" />}
            </div>
          )}

          {task && (
            <div className="mt-5 space-y-4 rounded-3xl bg-gradient-to-br from-emerald-50 to-sky-50 p-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="text-sm font-semibold text-slate-600">完成质量</div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} onClick={() => setStars(n)}><Star className={`h-7 w-7 ${n <= stars ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} /></button>
                  ))}
                </div>
                <div className="ml-auto text-3xl font-extrabold text-emerald-600">+{points}<span className="text-base"> 分</span></div>
              </div>
              <div>
                <input type="range" min={1} max={maxPts} value={points} onChange={(e) => setPoints(Number(e.target.value))} className="w-full" />
                <div className="flex justify-between text-xs text-slate-400"><span>1 分</span><span>标准 {task.points} 分</span><span>上限 {maxPts} 分</span></div>
              </div>
              <div>
                <div className="mb-2 text-sm font-semibold text-slate-600">快捷夸夸</div>
                <div className="flex flex-wrap gap-2">
                  {PRAISE.map((p) => (
                    <button key={p} onClick={() => setTags((t) => t.includes(p) ? t.filter((x) => x !== p) : [...t, p])}
                      className={`rounded-full px-3 py-1 text-sm font-medium transition ${tags.includes(p) ? 'bg-emerald-500 text-white' : 'bg-white text-emerald-700 border border-emerald-200 hover:bg-emerald-50'}`}>{p}</button>
                  ))}
                </div>
              </div>
              <textarea className="input min-h-[70px] resize-none focus:ring-emerald-300" maxLength={150} placeholder="手写一句评价（可选）：例如今天主动收拾了玩具，真懂事！" value={note} onChange={(e) => setNote(e.target.value)} />
              <button disabled={busy} onClick={submit} className="btn w-full bg-gradient-to-r from-emerald-500 to-sky-500 py-3 text-lg text-white shadow-lg">
                <CheckCircle2 className="h-5 w-5" />确认打分，实时入账 +{points}
              </button>
            </div>
          )}
        </Card>

        {/* 兑现审核 */}
        <Card className="xl:col-span-2">
          <SectionTitle icon={<Gift className="text-sky-500" />} title="礼物兑换兑现审核" extra={<span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700">{pending.length} 待兑现</span>} />
          {pending.length === 0 ? <Empty text="暂无待兑现的心愿 🎉" /> : (
            <ul className="space-y-3">
              {pending.map((r) => (
                <li key={r.id} className="flex items-center gap-3 rounded-2xl border-2 border-amber-200 bg-amber-50 p-3">
                  <span className="text-3xl">{r.icon}</span>
                  <div className="flex-1"><div className="font-bold">{r.gift_name}</div><div className="text-xs text-slate-500">小明 · 已扣 {r.cost} 分 · {timeAgo(r.created_at)}</div></div>
                  <button onClick={() => fulfill(r)} className="btn bg-gradient-to-r from-emerald-500 to-sky-500 text-sm text-white">确认发奖</button>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5 mb-2 text-sm font-semibold text-slate-500">已兑现记录</div>
          <ul className="space-y-2">
            {done.map((r) => (
              <li key={r.id} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-2.5 text-sm">
                <span className="text-xl">{r.icon}</span>
                <span className="flex-1">{r.gift_name}</span>
                <span className="text-xs text-emerald-600">✅ {r.fulfilled_by_name} · {r.fulfilled_at?.slice(5, 16)}</span>
              </li>
            ))}
            {done.length === 0 && <Empty text="暂无" />}
          </ul>
          <div className="mt-5 mb-2 text-sm font-semibold text-slate-500">最近打分</div>
          <ul className="space-y-2">
            {(logs.data || []).map((l) => (
              <li key={l.id} className="flex items-center gap-2 rounded-2xl bg-slate-50 p-2 text-sm">
                <span>{CATEGORY_META[l.category || '']?.icon}</span>
                <span className="flex-1 truncate">{l.description}<span className="text-xs text-slate-400"> · {l.operator_name} · {timeAgo(l.created_at)}</span></span>
                <span className="font-bold text-emerald-600">+{l.delta}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      )}

      {activeTab === 'review' && (
        <div className="space-y-6">
          <TaskCheckinPanel roleMode="parent" />
          <WishWarehousePanel mode="negotiationsOnly" />
          <WishProposalPanel />
          <GachaAndCoopPanel roleMode="parent" />
        </div>
      )}
      {activeTab === 'bank' && <StarBankPanel mode="supporter" />}

      {/* 数据看板 */}
      {activeTab === 'stats' && (
      <div className="space-y-6">
      <GrowthReportCard childName={s?.child.name || '小明'} />
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <SectionTitle icon={<LineIcon className="text-emerald-500" />} title="近 14 天积分趋势" />
          <div className="h-72">
            {trend.data && (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={trend.data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gEarn" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity={0.5} /><stop offset="100%" stopColor="#10b981" stopOpacity={0.05} /></linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis yAxisId="l" tick={{ fontSize: 12 }} />
                  <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 12 }} />
                  <Tooltip contentStyle={{ borderRadius: 16 }} />
                  <Legend />
                  <Area yAxisId="l" type="monotone" dataKey="earned" name="当日获得" stroke="#10b981" fill="url(#gEarn)" strokeWidth={2} />
                  <Bar yAxisId="l" dataKey="spent" name="当日兑换" fill="#f87171" radius={[6, 6, 0, 0]} barSize={14} />
                  <Line yAxisId="r" type="monotone" dataKey="balance" name="可用余额" stroke="#0ea5e9" strokeWidth={3} dot={{ r: 3 }} />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
        <Card>
          <SectionTitle icon={<PieIcon className="text-sky-500" />} title="任务分类占比" />
          <div className="h-48">
            {cats.data && (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={cats.data} dataKey="points" nameKey="category" innerRadius={45} outerRadius={75} paddingAngle={3} label={({ percent }) => `${Math.round((percent ?? 0) * 100)}%`}>
                    {cats.data.map((c) => <Cell key={c.category} fill={CATEGORY_META[c.category].color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 16 }} formatter={(v: number) => `${v} 分`} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="h-36">
            {cats.data && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cats.data} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: 16 }} formatter={(v: number) => `${v} 次`} />
                  <Bar dataKey="count" name="完成次数" radius={[8, 8, 0, 0]}>
                    {cats.data.map((c) => <Cell key={c.category} fill={CATEGORY_META[c.category].color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>
      </div>
      )}
    </div>
  );
}
