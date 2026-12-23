import { useMemo, useState } from 'react';
import { Gift as GiftIcon, Flame, Star, Trophy, Wallet, Sparkles, Lock, Send, History, ShoppingBag, PackageCheck, Clock } from 'lucide-react';
import { api, ApiError } from '../api';
import type { Gift, PointLog, Post, Redemption, Summary, WishPlan } from '../types';
import { CATEGORIES, CATEGORY_META } from '../theme';
import { Card, Empty, Loading, Modal, Progress, SectionTitle, StatPill, celebrate, timeAgo, useApi, useApp } from '../components/common';
import PostCard from '../components/PostCard';
import GrowthPlanet from '../components/GrowthPlanet';
import WishPlannerModal from '../components/WishPlannerModal';
import { StarBankPanel, GachaAndCoopPanel } from '../components/StarBankAndPlay';

type Filter = 'all' | 'toy' | 'privilege' | 'affordable';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '全部' }, { key: 'toy', label: '🧸 实物玩具' }, { key: 'privilege', label: '👑 愿望特权' }, { key: 'affordable', label: '✅ 可兑换' },
];
const EMOJIS = ['🌟', '📚', '🧹', '🤸', '🌙', '🎨', '💪', '🏆'];

export default function ChildView() {
  const { toast, refresh } = useApp();
  const summary = useApi<Summary>('/child/summary');
  const gifts = useApi<Gift[]>('/gifts');
  const logs = useApi<PointLog[]>('/logs?limit=12');
  const posts = useApi<Post[]>('/posts');
  const reds = useApi<Redemption[]>('/redemptions');
  const planRes = useApi<{ plan: WishPlan | null }>('/wish-plans/active');
  const [filter, setFilter] = useState<Filter>('all');
  const [picked, setPicked] = useState<Gift | null>(null);
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [plannerGiftId, setPlannerGiftId] = useState<number | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [content, setContent] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [emoji, setEmoji] = useState('🌟');

  const s = summary.data;
  const list = useMemo(() => (gifts.data || []).filter((g) =>
    filter === 'all' ? true : filter === 'affordable' ? g.affordable : g.type === filter), [gifts.data, filter]);

  const redeem = async () => {
    if (!picked) return;
    setBusy(true);
    try {
      const r = await api.post<{ balance: number }>('/redemptions', { giftId: picked.id });
      celebrate(true);
      toast(`🎉 兑换成功！「${picked.name}」已提交，等爸爸妈妈兑现～ 剩余 ${r.balance} 分`, 'success');
      setPicked(null);
      refresh();
    } catch (e) {
      toast(e instanceof ApiError ? e.message : '兑换失败', 'error');
    } finally { setBusy(false); }
  };

  const publish = async () => {
    if (!content.trim()) return toast('写一写今天的精彩表现吧～', 'info');
    try {
      await api.post('/posts', { content, category, emoji });
      setContent('');
      celebrate();
      toast('📣 动态发布成功，家人和朋友们都能看到啦！', 'success');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); }
  };

  if (!s) return <Loading />;
  const short = picked ? picked.cost - s.balance : 0;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-4xl bg-gradient-to-r from-sky-500 via-sky-400 to-amber-400 p-6 text-white shadow-xl md:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-white/20 blur-2xl" />
        <div className="pointer-events-none absolute bottom-0 right-40 text-8xl opacity-20">⭐</div>
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center">
          <div className="flex items-center gap-5">
            <div className="animate-floaty flex h-24 w-24 items-center justify-center rounded-full border-4 border-white/70 bg-white/30 text-6xl shadow-lg">{s.child.avatar}</div>
            <div>
              <div className="text-3xl font-extrabold">Hi，{s.child.name}！</div>
              <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-white/25 px-3 py-1 text-sm font-semibold">
                {s.level.icon} Lv.{s.level.level} {s.level.title}
              </div>
              <div className="mt-2 w-56">
                <Progress value={s.level.progress} className="h-2" barClass="bg-white" />
                <div className="mt-1 text-xs opacity-90">{s.level.nextTitle ? `距「${s.level.nextTitle}」还差 ${(s.level.nextMin ?? 0) - s.totalEarned} 分` : '已达最高等级！'}</div>
              </div>
            </div>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-3 md:grid-cols-4">
            <StatPill icon={<Wallet />} label="可用积分" value={s.balance} />
            <StatPill icon={<Trophy />} label="累计积分" value={s.totalEarned} />
            <StatPill icon={<Flame />} label="连续打卡" value={`${s.streak} 天`} />
            <StatPill icon={<Star />} label="今日获得" value={`+${s.todayEarned}`} />
          </div>
        </div>
        {s.topWish && (
          <div className="relative mt-6 rounded-3xl bg-white/20 p-4 backdrop-blur">
            <div className="mb-2 flex items-center justify-between text-sm font-semibold">
              <span className="flex items-center gap-2"><Sparkles className="h-4 w-4" />头号心愿：<span className="text-lg">{s.topWish.icon} {s.topWish.name}</span></span>
              <span>{Math.min(s.balance, s.topWish.cost)} / {s.topWish.cost} 分（{s.topWish.progress}%）</span>
            </div>
            <div className="h-4 w-full overflow-hidden rounded-full bg-white/30">
              <div className="glow-bar h-full rounded-full transition-all duration-700" style={{ width: `${s.topWish.progress}%` }} />
            </div>
            <div className="mt-1 text-xs opacity-90">{s.balance >= s.topWish.cost ? '🎉 积分已够，快去商城兑换吧！' : `再攒 ${s.topWish.cost - s.balance} 分就能实现啦，加油！`}</div>
          </div>
        )}
      </div>

      {/* v2 创新亮点：互动成长星球 + 个性化心愿达成计划器 */}
      <GrowthPlanet
        summary={s}
        plan={planRes.data?.plan || null}
        onOpenPlanner={() => { setPlannerGiftId(s.topWish?.id); setPlannerOpen(true); }}
      />

      {/* v2 创新亮点：星愿扭蛋盲盒 & 亲子双人协力任务 */}
      <GachaAndCoopPanel roleMode="child" />

      {/* v2 创新亮点：儿童星愿银行（存钱罐生息 + 全家心愿众筹） */}
      <StarBankPanel mode="child" />

      <div className="grid gap-6 xl:grid-cols-3">
        {/* 心愿商城 */}
        <Card className="xl:col-span-2">
          <SectionTitle icon={<ShoppingBag className="text-sky-500" />} title="心愿礼物商城" extra={
            <div className="flex flex-wrap gap-1.5">{FILTERS.map((f) => (
              <button key={f.key} onClick={() => setFilter(f.key)} className={`rounded-full px-3 py-1 text-sm font-semibold transition ${filter === f.key ? 'bg-sky-500 text-white shadow' : 'bg-sky-50 text-sky-700 hover:bg-sky-100'}`}>{f.label}</button>
            ))}</div>} />
          {gifts.loading && !gifts.data ? <Loading /> : list.length === 0 ? <Empty text="这个分类下暂时没有礼物" /> : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((g) => (
                <div key={g.id} className={`group relative flex flex-col rounded-3xl border-2 p-4 transition hover:-translate-y-1 hover:shadow-lg ${g.is_top_wish ? 'border-amber-300 bg-gradient-to-b from-amber-50 to-white' : 'border-sky-100 bg-white'}`}>
                  {g.is_top_wish === 1 && <span className="absolute -top-3 left-4 rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-white shadow">⭐ 头号心愿</span>}
                  <div className="relative mb-2 overflow-hidden rounded-2xl">
                    {g.image_url ? (
                      <img src={g.image_url} alt={g.name} className="h-36 w-full object-cover transition duration-300 group-hover:scale-105" />
                    ) : (
                      <div className="flex h-36 items-center justify-center bg-gradient-to-br from-amber-50 to-sky-50 text-6xl transition group-hover:scale-110">{g.icon}</div>
                    )}
                    <span className={`absolute right-2 top-2 rounded-full px-2.5 py-0.5 text-xs font-semibold shadow-sm ${g.type === 'toy' ? 'bg-pink-500/90 text-white' : 'bg-indigo-500/90 text-white'}`}>{g.type === 'toy' ? '实物玩具' : '愿望特权'}</span>
                  </div>
                  <div className="mt-2 font-bold">{g.name}</div>
                  <div className="mt-1 line-clamp-2 flex-1 text-xs text-slate-500">{g.description}</div>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="font-extrabold text-amber-500">⭐ {g.cost}</span>
                    <span className="text-xs text-slate-400">库存 {g.stock}</span>
                  </div>
                  <Progress value={g.progress ?? 0} className="mt-2 h-2" barClass={g.affordable ? 'bg-gradient-to-r from-emerald-400 to-emerald-500' : 'bg-gradient-to-r from-sky-400 to-amber-400'} />
                  <div className="mt-1 text-xs text-slate-500">{g.affordable ? '积分充足，可以兑换！' : g.stock <= 0 ? '库存不足' : `还差 ${g.cost - s.balance} 分`}</div>
                  <div className="mt-3 flex gap-2">
                    <button onClick={() => setPicked(g)} className={`btn flex-1 text-xs ${g.affordable ? 'bg-gradient-to-r from-sky-500 to-amber-400 text-white' : 'bg-slate-100 text-slate-500'}`}>
                      {g.affordable ? <><GiftIcon className="h-4 w-4" />兑换</> : <><Lock className="h-4 w-4" />查看</>}
                    </button>
                    <button
                      onClick={() => { setPlannerGiftId(g.id); setPlannerOpen(true); }}
                      className="btn bg-sky-50 px-3 text-xs text-sky-700 hover:bg-sky-100"
                      title="为这个心愿定制攒分计划"
                    >
                      🎯 定计划
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* 勋章墙 */}
        <Card>
          <SectionTitle icon={<Trophy className="text-amber-500" />} title="我的成长勋章墙" extra={<span className="text-sm text-slate-500">{s.badges.filter((b) => b.unlocked).length}/{s.badges.length} 已解锁</span>} />
          <div className="grid grid-cols-2 gap-3">
            {s.badges.map((b) => (
              <div key={b.id} title={b.desc} className={`rounded-3xl border-2 p-3 text-center transition ${b.unlocked ? 'border-amber-200 bg-gradient-to-b from-amber-50 to-yellow-100 shadow' : 'border-dashed border-slate-200 bg-slate-50'}`}>
                <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full text-3xl ${b.unlocked ? 'bg-gradient-to-br from-amber-300 to-orange-400 shadow-glow' : 'bg-slate-200 grayscale opacity-50'}`}>{b.unlocked ? b.icon : '🔒'}</div>
                <div className={`mt-2 text-sm font-bold ${b.unlocked ? 'text-amber-700' : 'text-slate-400'}`}>{b.name}</div>
                <div className="text-[11px] text-slate-500">{b.desc}</div>
                {!b.unlocked && <Progress value={(b.value / b.target) * 100} className="mt-1 h-1.5" barClass="bg-slate-400" />}
                <div className="mt-0.5 text-[11px] text-slate-400">{b.unlocked ? '✅ 已解锁' : `${b.value}/${b.target}`}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* 发布动态 + 动态列表 */}
        <div className="space-y-4 xl:col-span-2">
          <Card>
            <SectionTitle icon={<Send className="text-sky-500" />} title="发布我的表现动态" />
            <textarea className="input min-h-[90px] resize-none" maxLength={300} placeholder="今天我做了什么值得骄傲的事？比如：主动帮妈妈洗碗、跳绳破纪录…" value={content} onChange={(e) => setContent(e.target.value)} />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {CATEGORIES.map((c) => (
                <button key={c} onClick={() => setCategory(c)} className={`rounded-full px-3 py-1 text-sm font-semibold ${category === c ? CATEGORY_META[c].bg + ' ring-2 ring-offset-1 ring-sky-300' : 'bg-slate-100 text-slate-500'}`}>{CATEGORY_META[c].icon} {c}</button>
              ))}
              <span className="mx-1 h-5 w-px bg-slate-200" />
              {EMOJIS.map((e) => <button key={e} onClick={() => setEmoji(e)} className={`rounded-xl p-1 text-xl ${emoji === e ? 'bg-amber-100 ring-2 ring-amber-300' : ''}`}>{e}</button>)}
              <button onClick={publish} className="btn ml-auto bg-gradient-to-r from-sky-500 to-amber-400 text-white"><Send className="h-4 w-4" />发布</button>
            </div>
          </Card>
          {(posts.data || []).map((p) => <PostCard key={p.id} post={p} />)}
        </div>

        <div className="space-y-6">
          {/* 积分明细 */}
          <Card>
            <SectionTitle icon={<History className="text-sky-500" />} title="近期积分明细" />
            {!logs.data ? <Loading /> : (
              <ul className="space-y-2">
                {logs.data.map((l) => {
                  const m = CATEGORY_META[l.category || ''] || CATEGORY_META['学习习惯'];
                  return (
                    <li key={l.id} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-2.5">
                      <span className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg ${m.bg}`}>{m.icon}</span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold">{l.description}</div>
                        <div className="truncate text-xs text-slate-400">{l.operator_avatar} {l.operator_name} · {timeAgo(l.created_at)}{l.comment ? ` · “${l.comment}”` : ''}</div>
                      </div>
                      <span className={`font-extrabold ${l.delta > 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{l.delta > 0 ? '+' : ''}{l.delta}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
          {/* 我的兑换 */}
          <Card>
            <SectionTitle icon={<PackageCheck className="text-sky-500" />} title="我的心愿兑换" />
            {(reds.data || []).length === 0 ? <Empty text="还没有兑换过心愿" /> : (
              <ul className="space-y-2">
                {(reds.data || []).map((r) => (
                  <li key={r.id} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-2.5">
                    <span className="text-2xl">{r.icon}</span>
                    <div className="flex-1"><div className="text-sm font-semibold">{r.gift_name}</div><div className="text-xs text-slate-400">-{r.cost} 分 · {timeAgo(r.created_at)}</div></div>
                    {r.status === 'pending'
                      ? <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700"><Clock className="h-3 w-3" />待兑现</span>
                      : <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">✅ 已兑现</span>}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {/* 兑换弹窗 */}
      <Modal open={!!picked} onClose={() => setPicked(null)} title="🎁 兑换心愿礼物">
        {picked && (
          <div className="text-center">
            <div className="text-7xl">{picked.icon}</div>
            <div className="mt-2 text-xl font-bold">{picked.name}</div>
            <div className="mt-1 text-sm text-slate-500">{picked.description}</div>
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-3xl bg-sky-50 p-3 text-sm">
              <div><div className="text-slate-500">所需积分</div><div className="text-xl font-extrabold text-amber-500">{picked.cost}</div></div>
              <div><div className="text-slate-500">当前积分</div><div className="text-xl font-extrabold text-sky-600">{s.balance}</div></div>
              <div><div className="text-slate-500">兑换后</div><div className={`text-xl font-extrabold ${short > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>{short > 0 ? '—' : s.balance - picked.cost}</div></div>
            </div>
            {short > 0 ? (
              <div className="mt-4 rounded-2xl border-2 border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-600">
                😢 积分不足，还差 <span className="text-lg">{short}</span> 分！多完成几个任务就能实现啦～
              </div>
            ) : (
              <div className="mt-4 rounded-2xl bg-emerald-50 p-3 text-sm text-emerald-700">兑换后将通知爸爸妈妈为你兑现心愿 💌</div>
            )}
            <div className="mt-5 flex gap-3">
              <button className="btn-ghost flex-1" onClick={() => setPicked(null)}>再想想</button>
              {/* 前端拦截积分不足；后端 /api/redemptions 同样做二次校验 */}
              <button disabled={busy || short > 0} onClick={redeem} className={`btn flex-1 ${short > 0 ? 'bg-slate-300 text-slate-600' : 'bg-gradient-to-r from-sky-500 to-amber-400 text-white'}`}>
                {short > 0 ? <><Lock className="h-4 w-4" />积分不足，无法兑换</> : '确认兑换 🎉'}
              </button>
            </div>
          </div>
        )}
      </Modal>
      {/* 个性化心愿达成计划器弹窗 */}
      {gifts.data && (
        <WishPlannerModal
          open={plannerOpen}
          onClose={() => setPlannerOpen(false)}
          gifts={gifts.data}
          balance={s.balance}
          defaultGiftId={plannerGiftId}
        />
      )}
    </div>
  );
}
