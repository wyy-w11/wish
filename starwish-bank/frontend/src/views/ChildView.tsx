import { useMemo, useState } from 'react';
import { Gift as GiftIcon, Flame, Star, Trophy, Wallet, Sparkles, Lock, Send, History, ShoppingBag, PackageCheck, Clock, ArrowRight } from 'lucide-react';
import { api, ApiError } from '../api';
import type { Gift, PointLog, Post, Redemption, Summary, WishPlan } from '../types';
import { CATEGORIES, CATEGORY_META } from '../theme';
import { Card, Empty, Loading, Modal, Progress, SectionTitle, StatPill, celebrate, timeAgo, useApi, useApp } from '../components/common';
import PostCard from '../components/PostCard';
import GrowthPlanet, { BUILDING_LINES, getBuildingStage } from '../components/GrowthPlanet';
import WishPlannerModal from '../components/WishPlannerModal';
import { StarBankPanel, GachaAndCoopPanel } from '../components/StarBankAndPlay';
import WishProposalPanel from '../components/WishProposalPanel';
import WishWarehousePanel from '../components/WishWarehousePanel';
import TaskCheckinPanel from '../components/TaskCheckinPanel';
import GrowthReportCard from '../components/GrowthReportCard';

type GiftCat = '益智玩具' | '阅读文创' | '美食赏味' | '亲子出游' | '运动户外' | '家庭特权';
type Filter = 'all' | 'affordable' | GiftCat;

const GIFT_CAT_BADGE: Record<GiftCat, string> = {
  益智玩具: 'bg-pink-500/90 text-white',
  阅读文创: 'bg-sky-500/90 text-white',
  美食赏味: 'bg-amber-500/90 text-white',
  亲子出游: 'bg-emerald-500/90 text-white',
  运动户外: 'bg-orange-500/90 text-white',
  家庭特权: 'bg-violet-500/90 text-white',
};

function getGiftCategory(g: Gift): GiftCat {
  const s = `${g.name} ${g.description}`;
  if (/游乐园|电影|海洋馆|萌宠|动物园|海豚|科技馆|博物馆|乐园/.test(s)) return '亲子出游';
  if (/绘本|绘画|马克笔|书|故事|文具|百科|手账/.test(s)) return '阅读文创';
  if (/冰淇淋|肯德基|炸鸡|披萨|美食|蛋糕|奶茶|甜品|零食|大餐|烤肉|小丸子/.test(s)) return '美食赏味';
  if (/露营|帐篷|滑板|平衡车|轮滑|自行车|运动|球|泳|登山/.test(s)) return '运动户外';
  if (/家务|游戏|晚睡|特权|当家|豁免|夸|练习册/.test(s)) return '家庭特权';
  return g.type === 'toy' ? '益智玩具' : '家庭特权';
}

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: '益智玩具', label: '🧸 益智玩具' },
  { key: '阅读文创', label: '📚 阅读文创' },
  { key: '美食赏味', label: '🍔 美食赏味' },
  { key: '亲子出游', label: '🎡 亲子出游' },
  { key: '运动户外', label: '⛺ 运动户外' },
  { key: '家庭特权', label: '👑 家庭特权' },
  { key: 'affordable', label: '✅ 可兑换' },
];
const EMOJIS = ['🌟', '📚', '🧹', '🤸', '🌙', '🎨', '💪', '🏆'];

const FUNNY_PHOTO_CAPTIONS: Record<string, string> = {
  免做一次家务卡: '😎 今日合法躺平 · 甩手掌柜特权',
  周末打一天游戏: '🎮 合法开黑 · 快乐起飞',
  肯德基大餐: '🍗 热量炸弹 · 快乐翻倍',
  游乐园亲子一日游: '🎡 尖叫一整天 · 快乐出发',
};

export default function ChildView({ activeTab = 'overview', onNavigate }: { activeTab?: string; onNavigate?: (tab: string) => void }) {
  const { user, toast, refresh } = useApp();
  const summary = useApi<Summary>('/child/summary');
  const gifts = useApi<Gift[]>('/gifts');
  const logs = useApi<PointLog[]>('/logs?limit=15');
  const posts = useApi<Post[]>('/posts');
  const reds = useApi<Redemption[]>('/redemptions');
  const planRes = useApi<{ plan: WishPlan | null }>('/wish-plans/active');
  const [filter, setFilter] = useState<Filter>('all');
  const [picked, setPicked] = useState<Gift | null>(null);
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [plannerGiftId, setPlannerGiftId] = useState<number | undefined>(undefined);
  const [profileOpen, setProfileOpen] = useState(false);
  const [bioDraft, setBioDraft] = useState('');
  const [showBldDraft, setShowBldDraft] = useState(true);
  const [busy, setBusy] = useState(false);
  const [content, setContent] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [emoji, setEmoji] = useState('🌟');

  const s = summary.data;
  const list = useMemo(() => (gifts.data || []).filter((g) =>
    filter === 'all' ? true : filter === 'affordable' ? g.affordable : getGiftCategory(g) === filter), [gifts.data, filter]);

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

  const openProfile = () => {
    setBioDraft(s?.child.bio || user.bio || '');
    setShowBldDraft(Number(s?.child.show_buildings ?? user.show_buildings ?? 1) !== 0);
    setProfileOpen(true);
  };

  const saveProfile = async () => {
    setBusy(true);
    try {
      await api.put('/users/me/profile', { bio: bioDraft, show_buildings: showBldDraft });
      toast('✅ 个人介绍与高等级建筑展示设置已保存！', 'success');
      setProfileOpen(false);
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  if (!s) return <Loading />;
  const short = picked ? picked.cost - s.balance : 0;
  const catMap = Object.fromEntries(s.categories.map((c) => [c.category, c.points]));
  const unlockedHighBuildings = BUILDING_LINES.map((l) => ({ line: l, ...getBuildingStage(l, catMap[l.cat] || 0) })).filter((x) => x.cur.lv >= 2);
  const showBuildingsOnProfile = Number(s.child.show_buildings ?? 1) !== 0;

  return (
    <div className="space-y-6">
      {/* ==================== 分页 1：成长总览 ==================== */}
      {activeTab === 'overview' && (
        <>
          <div className="relative overflow-hidden rounded-4xl bg-gradient-to-r from-sky-500 via-sky-400 to-amber-400 p-6 text-white shadow-xl md:p-7">
            <div className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-white/20 blur-2xl" />
            <div className="relative flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="animate-floaty flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 border-white/70 bg-white/30 text-5xl shadow-lg">{user.avatar || s.child.avatar}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="brand-title text-3xl font-extrabold">Hi，{user.name || s.child.name}！</div>
                    <button onClick={openProfile} className="rounded-full bg-white/25 px-2.5 py-1 text-xs font-bold hover:bg-white/35">✏️ 个人介绍与建筑展示</button>
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-white/25 px-3 py-1 text-xs font-semibold">
                    {s.level.icon} Lv.{s.level.level} {s.level.title}
                  </div>
                  {(s.child.bio || user.bio) && <div className="mt-1 text-xs opacity-95">“{s.child.bio || user.bio}”</div>}
                  {showBuildingsOnProfile && unlockedHighBuildings.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {unlockedHighBuildings.map((b) => (
                        <span key={b.line.cat} className="rounded-full bg-amber-300/90 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-900 shadow-sm">
                          {b.cur.emoji} {b.cur.name} Lv.{b.cur.lv}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatPill icon={<Wallet />} label="可用积分" value={s.balance} />
                <StatPill icon={<Trophy />} label="累计积分" value={s.totalEarned} />
                <StatPill icon={<Flame />} label="连续打卡" value={`${s.streak} 天`} />
                <StatPill icon={<Star />} label="今日获得" value={`+${s.todayEarned}`} />
              </div>
            </div>
            {s.topWish && (
              <div className="relative mt-5 rounded-3xl bg-white/20 p-4 backdrop-blur">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
                  <span className="flex items-center gap-2"><Sparkles className="h-4 w-4" />头号心愿：<span className="text-lg">{s.topWish.icon} {s.topWish.name}</span></span>
                  <span>{Math.min(s.balance, s.topWish.cost)} / {s.topWish.cost} 分（{s.topWish.progress}%）</span>
                </div>
                <div className="h-3.5 w-full overflow-hidden rounded-full bg-white/30">
                  <div className="glow-bar h-full rounded-full transition-all duration-700" style={{ width: `${s.topWish.progress}%` }} />
                </div>
              </div>
            )}
          </div>

          {/* 快捷分层入口卡片 */}
          {onNavigate && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { tab: 'shop', icon: '🎁', title: '进入心愿兑换屋', sub: `${(gifts.data || []).length} 款实物好礼`, cls: 'from-pink-500 to-rose-400' },
                { tab: 'bank', icon: '🏦', title: '进入星愿银行', sub: `在存 ${s.savingsTotal || 0} 分生息`, cls: 'from-amber-500 to-orange-400' },
                { tab: 'play', icon: '🎰', title: '幸运扭蛋与协力', sub: '20 分抽惊喜盲盒', cls: 'from-violet-500 to-fuchsia-500' },
                { tab: 'feed', icon: '📸', title: '动态与勋章账本', sub: `已解锁 ${s.badges.filter((b) => b.unlocked).length} 枚勋章`, cls: 'from-sky-500 to-teal-400' },
              ].map((c) => (
                <button key={c.tab} onClick={() => onNavigate(c.tab)} className={`group flex items-center justify-between rounded-3xl bg-gradient-to-br ${c.cls} p-4 text-left text-white shadow-md transition hover:-translate-y-1 hover:shadow-xl`}>
                  <div>
                    <div className="text-2xl">{c.icon}</div>
                    <div className="mt-1 text-sm font-extrabold">{c.title}</div>
                    <div className="text-[11px] opacity-90">{c.sub}</div>
                  </div>
                  <ArrowRight className="h-5 w-5 opacity-75 transition group-hover:translate-x-1" />
                </button>
              ))}
            </div>
          )}

          <GrowthPlanet
            summary={s}
            plan={planRes.data?.plan || null}
            onOpenPlanner={() => { setPlannerGiftId(s.topWish?.id); setPlannerOpen(true); }}
          />
          <TaskCheckinPanel roleMode="child" />
          <GrowthReportCard childName={s.child.name} />
        </>
      )}

      {/* ==================== 分页 2：心愿兑换屋 ==================== */}
      {activeTab === 'shop' && (
        <div className="space-y-6">
          <WishProposalPanel />
          <div className="grid gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <SectionTitle icon={<ShoppingBag className="text-sky-500" />} title="心愿实物兑换屋" extra={
              <div className="flex flex-wrap items-center gap-1.5">
                {onNavigate && (
                  <button onClick={() => onNavigate('warehouse')} className="btn bg-gradient-to-r from-pink-500 to-amber-500 px-3 py-1 text-xs text-white shadow">
                    ＋ 去星愿仓库挑选
                  </button>
                )}
                {FILTERS.map((f) => (
                  <button key={f.key} onClick={() => setFilter(f.key)} className={`rounded-full px-3 py-1 text-xs font-semibold transition ${filter === f.key ? 'bg-sky-500 text-white shadow' : 'bg-sky-50 text-sky-700 hover:bg-sky-100'}`}>{f.label}</button>
                ))}
              </div>} />
            {gifts.loading && !gifts.data ? <Loading /> : list.length === 0 ? <Empty text="这个分类下暂时没有礼物" /> : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((g) => (
                  <div key={g.id} className={`group relative flex flex-col rounded-3xl border-2 p-3.5 transition hover:-translate-y-1 hover:shadow-lg ${g.is_top_wish ? 'border-amber-300 bg-gradient-to-b from-amber-50 to-white' : 'border-sky-100 bg-white'}`}>
                    {g.is_top_wish === 1 && <span className="absolute -top-3 left-4 z-10 rounded-full bg-amber-400 px-2.5 py-0.5 text-xs font-bold text-white shadow">⭐ 头号心愿</span>}
                    <div className="relative mb-2 overflow-hidden rounded-2xl">
                      {g.image_url ? (
                        <img src={g.image_url} alt={g.name} className="h-40 w-full object-cover transition duration-300 group-hover:scale-105" />
                      ) : (
                        <div className="flex h-40 items-center justify-center bg-gradient-to-br from-amber-50 to-sky-50 text-6xl">{g.icon}</div>
                      )}
                      {(() => {
                        const gc = getGiftCategory(g);
                        return <span className={`absolute right-2 top-2 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow ${GIFT_CAT_BADGE[gc]}`}>{gc}</span>;
                      })()}
                      {FUNNY_PHOTO_CAPTIONS[g.name] && (
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-2.5 py-1.5 text-[11px] font-bold text-amber-200">
                          {FUNNY_PHOTO_CAPTIONS[g.name]}
                        </div>
                      )}
                    </div>
                    <div className="mt-1 font-bold">{g.name}</div>
                    <div className="mt-1 line-clamp-2 flex-1 text-xs text-slate-500">{g.description}</div>
                    <div className="mt-2.5 flex items-center justify-between text-sm">
                      <span className="font-extrabold text-amber-500">⭐ {g.cost} 分</span>
                      <span className="text-xs text-slate-400">库存 {g.stock}</span>
                    </div>
                    <Progress value={g.progress ?? 0} className="mt-1.5 h-2" barClass={g.affordable ? 'bg-gradient-to-r from-emerald-400 to-emerald-500' : 'bg-gradient-to-r from-sky-400 to-amber-400'} />
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => setPicked(g)} className={`btn flex-1 text-xs ${g.affordable ? 'bg-gradient-to-r from-sky-500 to-amber-400 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        {g.affordable ? <><GiftIcon className="h-4 w-4" />兑换</> : <><Lock className="h-4 w-4" />查看</>}
                      </button>
                      <button onClick={() => { setPlannerGiftId(g.id); setPlannerOpen(true); }} className="btn bg-sky-50 px-3 text-xs text-sky-700 hover:bg-sky-100">🎯 定计划</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
          <Card>
            <SectionTitle icon={<PackageCheck className="text-sky-500" />} title="我的心愿兑换记录" />
            {(reds.data || []).length === 0 ? <Empty text="还没有兑换过心愿" /> : (
              <ul className="space-y-2.5">
                {(reds.data || []).map((r) => (
                  <li key={r.id} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
                    {r.image_url ? <img src={r.image_url} alt={r.gift_name} className="h-12 w-12 rounded-xl object-cover" /> : <span className="text-2xl">{r.icon}</span>}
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
      )}

      {/* ==================== 分页 2.5：星愿超级仓库与亲子砍价 ==================== */}
      {activeTab === 'warehouse' && <WishWarehousePanel mode="full" />}

      {/* ==================== 分页 3：星愿银行 ==================== */}
      {activeTab === 'bank' && <StarBankPanel mode="child" />}

      {/* ==================== 分页 4：扭蛋与协力 ==================== */}
      {activeTab === 'play' && <GachaAndCoopPanel roleMode="child" />}

      {/* ==================== 分页 5：动态、勋章与账本 ==================== */}
      {activeTab === 'feed' && (
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="space-y-4 xl:col-span-2">
            <Card>
              <SectionTitle icon={<Send className="text-sky-500" />} title="发布我的表现动态" />
              <textarea className="input min-h-[85px] resize-none" maxLength={300} placeholder="今天我做了什么值得骄傲的事？" value={content} onChange={(e) => setContent(e.target.value)} />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {CATEGORIES.map((c) => (
                  <button key={c} onClick={() => setCategory(c)} className={`rounded-full px-3 py-1 text-xs font-semibold ${category === c ? CATEGORY_META[c].bg + ' ring-2 ring-sky-300' : 'bg-slate-100 text-slate-500'}`}>{CATEGORY_META[c].icon} {c}</button>
                ))}
                {EMOJIS.map((e) => <button key={e} onClick={() => setEmoji(e)} className={`rounded-xl p-1 text-lg ${emoji === e ? 'bg-amber-100 ring-2 ring-amber-300' : ''}`}>{e}</button>)}
                <button onClick={publish} className="btn ml-auto bg-gradient-to-r from-sky-500 to-amber-400 text-white"><Send className="h-4 w-4" />发布</button>
              </div>
            </Card>
            {(posts.data || []).map((p) => <PostCard key={p.id} post={p} />)}
          </div>
          <div className="space-y-6">
            <Card>
              <SectionTitle icon={<Trophy className="text-amber-500" />} title="成长勋章墙" extra={<span className="text-xs text-slate-500">{s.badges.filter((b) => b.unlocked).length}/{s.badges.length}</span>} />
              <div className="grid grid-cols-2 gap-2.5">
                {s.badges.map((b) => (
                  <div key={b.id} className={`rounded-2xl border p-2.5 text-center ${b.unlocked ? 'border-amber-200 bg-amber-50/70' : 'border-dashed border-slate-200 bg-slate-50 opacity-70'}`}>
                    <div className="text-2xl">{b.unlocked ? b.icon : '🔒'}</div>
                    <div className="mt-1 text-xs font-bold">{b.name}</div>
                    <div className="text-[10px] text-slate-400">{b.unlocked ? '✅ 已解锁' : `${b.value}/${b.target}`}</div>
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <SectionTitle icon={<History className="text-sky-500" />} title="近期积分账本" />
              {!logs.data ? <Loading /> : (
                <ul className="space-y-2">
                  {logs.data.map((l) => {
                    const m = CATEGORY_META[l.category || ''] || CATEGORY_META['学习习惯'];
                    return (
                      <li key={l.id} className="flex items-center gap-2.5 rounded-2xl bg-slate-50 p-2.5">
                        <span className={`flex h-8 w-8 items-center justify-center rounded-xl text-base ${m.bg}`}>{m.icon}</span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold">{l.description}</div>
                          <div className="truncate text-[11px] text-slate-400">{l.operator_name} · {timeAgo(l.created_at)}</div>
                        </div>
                        <span className={`text-sm font-extrabold ${l.delta > 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{l.delta > 0 ? '+' : ''}{l.delta}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* 兑换确认弹窗 */}
      <Modal open={!!picked} onClose={() => setPicked(null)} title="🎁 兑换心愿礼物">
        {picked && (
          <div className="text-center">
            {picked.image_url ? <img src={picked.image_url} alt={picked.name} className="mx-auto h-44 w-full rounded-2xl object-cover shadow" /> : <div className="text-7xl">{picked.icon}</div>}
            <div className="mt-3 text-xl font-bold">{picked.name}</div>
            <div className="mt-1 text-sm text-slate-500">{picked.description}</div>
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-3xl bg-sky-50 p-3 text-sm">
              <div><div className="text-slate-500">所需积分</div><div className="text-xl font-extrabold text-amber-500">{picked.cost}</div></div>
              <div><div className="text-slate-500">当前积分</div><div className="text-xl font-extrabold text-sky-600">{s.balance}</div></div>
              <div><div className="text-slate-500">兑换后</div><div className={`text-xl font-extrabold ${short > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>{short > 0 ? '—' : s.balance - picked.cost}</div></div>
            </div>
            {short > 0 ? (
              <div className="mt-4 rounded-2xl border-2 border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-600">
                😢 积分不足，还差 <span className="text-lg">{short}</span> 分！
              </div>
            ) : (
              <div className="mt-4 rounded-2xl bg-emerald-50 p-3 text-sm text-emerald-700">兑换后将通知爸爸妈妈为你兑现心愿 💌</div>
            )}
            <div className="mt-5 flex gap-3">
              <button className="btn-ghost flex-1" onClick={() => setPicked(null)}>再想想</button>
              <button disabled={busy || short > 0} onClick={redeem} className={`btn flex-1 ${short > 0 ? 'bg-slate-300 text-slate-600' : 'bg-gradient-to-r from-sky-500 to-amber-400 text-white'}`}>
                {short > 0 ? <><Lock className="h-4 w-4" />积分不足</> : '确认兑换 🎉'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {gifts.data && (
        <WishPlannerModal open={plannerOpen} onClose={() => setPlannerOpen(false)} gifts={gifts.data} balance={s.balance} defaultGiftId={plannerGiftId} />
      )}

      {/* 个人介绍 & 高等级建筑展示开关弹窗 */}
      <Modal open={profileOpen} onClose={() => setProfileOpen(false)} title="✏️ 个人介绍与高等级建筑展示设置">
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">我的个性简介</label>
            <input className="input" maxLength={100} placeholder="例如：三年级小小宇航员，目标是建起星光图书馆大楼！" value={bioDraft} onChange={(e) => setBioDraft(e.target.value)} />
          </div>
          <label className="flex cursor-pointer items-center justify-between rounded-2xl border-2 border-amber-200 bg-amber-50 p-3.5">
            <div>
              <div className="text-sm font-bold text-slate-800">🏛️ 在个人介绍栏展示我的高等级建筑（Lv.2 及以上）</div>
              <div className="text-xs text-slate-500">开启后，你的木屋/书院/气派摩天大楼徽章将闪耀在主页名片上！</div>
            </div>
            <input type="checkbox" className="h-5 w-5 accent-amber-500" checked={showBldDraft} onChange={(e) => setShowBldDraft(e.target.checked)} />
          </label>
          <button disabled={busy} onClick={saveProfile} className="btn w-full bg-gradient-to-r from-sky-500 to-amber-400 py-3 text-white shadow">保存设置</button>
        </div>
      </Modal>
    </div>
  );
}
