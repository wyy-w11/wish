import { useMemo, useState } from 'react';
import { Search, Plus, Scale, Handshake, Sparkles, CheckCircle2 } from 'lucide-react';
import { api } from '../api';
import { WAREHOUSE_CATEGORIES, WISH_CATALOG, type CatalogWish } from '../data/wishCatalog';
import { Card, Empty, Modal, SectionTitle, celebrate, timeAgo, useApi, useApp } from './common';

interface BargainMsg {
  by: 'child' | 'parent';
  name: string;
  price: number;
  msg: string;
  at?: string;
}

interface WishNegotiation {
  id: number;
  name: string;
  category: string;
  type: 'toy' | 'privilege';
  icon: string;
  image_url?: string;
  description?: string;
  ref_cost: number;
  child_offer: number;
  parent_offer: number | null;
  threshold: number;
  last_by: 'child' | 'parent';
  status: 'negotiating' | 'agreed' | 'rejected';
  final_cost: number | null;
  deal_reason: string | null;
  history: BargainMsg[];
  diff: number | null;
  created_at: string;
}

export default function WishWarehousePanel({ mode = 'full' }: { mode?: 'full' | 'negotiationsOnly' }) {
  const { user, toast, refresh } = useApp();
  const negs = useApi<WishNegotiation[]>('/negotiations');
  const [cat, setCat] = useState<string>('全部');
  const [kw, setKw] = useState('');
  const [picked, setPicked] = useState<CatalogWish | null>(null);
  const [initOffer, setInitOffer] = useState(80);
  const [threshold, setThreshold] = useState(15);
  const [initMsg, setInitMsg] = useState('');
  const [counterPrices, setCounterPrices] = useState<Record<number, number>>({});
  const [counterMsgs, setCounterMsgs] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = kw.trim().toLowerCase();
    return WISH_CATALOG.filter((w) => {
      if (cat !== '全部' && w.category !== cat) return false;
      if (q && !(w.name + w.desc + w.category).toLowerCase().includes(q)) return false;
      return true;
    });
  }, [cat, kw]);

  const openStartModal = (w: CatalogWish) => {
    setPicked(w);
    setInitOffer(Math.max(10, Math.round(w.refCost * 0.8)));
    setThreshold(15);
    setInitMsg(`我从星愿仓库选了「${w.name}」，出价 ${Math.max(10, Math.round(w.refCost * 0.8))} 分行不行呀～`);
  };

  const startNegotiation = async () => {
    if (!picked) return;
    setBusy(true);
    try {
      await api.post('/negotiations', {
        name: picked.name,
        category: picked.category,
        type: picked.type,
        icon: picked.icon,
        imageUrl: picked.imageUrl || '',
        description: picked.desc,
        refCost: picked.refCost,
        offer: initOffer,
        threshold,
        message: initMsg.trim(),
      });
      celebrate();
      toast(`🏷️ 已向爸妈私聊 & 家庭群发起「${picked.name}」砍价协商！`, 'success');
      setPicked(null);
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const sendOffer = async (n: WishNegotiation) => {
    const defPrice = user.role === 'child'
      ? Math.min(n.parent_offer ?? n.ref_cost, n.child_offer + 10)
      : Math.max(n.child_offer, (n.parent_offer ?? n.ref_cost) - 10);
    const price = counterPrices[n.id] ?? defPrice;
    setBusy(true);
    try {
      const r = await api.post<{ autoAgreed: boolean; finalCost: number | null; dealReason: string }>(`/negotiations/${n.id}/offer`, {
        price,
        message: (counterMsgs[n.id] || '').trim() || undefined,
      });
      if (r.autoAgreed) {
        celebrate(true);
        toast(`🎉 砍价自动成交！「${n.name}」最终定价 ${r.finalCost} 分（${r.dealReason}），已加入心愿兑换屋！`, 'success');
      } else {
        toast(`⚖️ 已提交新报价 ${price} 分，已同步通知对方！`, 'info');
      }
      setCounterMsgs((m) => ({ ...m, [n.id]: '' }));
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const acceptOffer = async (n: WishNegotiation) => {
    setBusy(true);
    try {
      const r = await api.post<{ finalCost: number }>(`/negotiations/${n.id}/accept`);
      celebrate(true);
      toast(`🤝 双方达成共识！「${n.name}」按 ${r.finalCost} 分成功上架心愿兑换屋！`, 'success');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const isChild = user.role === 'child';

  return (
    <div className="space-y-6">
      {/* ==================== 亲子趣味砍价谈判桌 ==================== */}
      <Card>
        <SectionTitle
          icon={<Scale className="text-amber-500" />}
          title="亲子趣味砍价谈判桌（分差 ≤ 阈值自动取均值成交上架）"
          extra={<span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">{(negs.data || []).filter((x) => x.status === 'negotiating').length} 项协商中</span>}
        />
        {!negs.data || negs.data.length === 0 ? (
          <Empty text="目前没有进行中的砍价，快从下方 60 款星愿仓库挑一个发起砍价吧！" />
        ) : (
          <div className="space-y-4">
            {negs.data.map((n) => {
              const suggested = isChild
                ? (n.parent_offer ? Math.round((n.child_offer + n.parent_offer) / 2) : n.child_offer + 5)
                : (n.parent_offer ? Math.max(n.child_offer, n.parent_offer - 5) : Math.round((n.ref_cost + n.child_offer) / 2));
              const inputPrice = counterPrices[n.id] ?? suggested;
              return (
                <div key={n.id} className={`rounded-3xl border-2 p-4 ${n.status === 'negotiating' ? 'border-amber-300 bg-amber-50/40' : 'border-emerald-200 bg-emerald-50/40'}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="text-4xl">{n.icon}</span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-lg font-extrabold">{n.name}</span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">仓库参考 {n.ref_cost} 分</span>
                          <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-bold text-sky-700">自动成交阈值 ≤ {n.threshold} 分</span>
                          {n.status === 'agreed' && <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-xs font-bold text-white">✅ 已按 {n.final_cost} 分上架兑换屋</span>}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">{n.description} · 发起于 {timeAgo(n.created_at)}</div>
                      </div>
                    </div>

                    {/* 双方报价拉锯牌 */}
                    <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-2 shadow-sm border border-amber-200">
                      <div className="text-center">
                        <div className="text-[11px] text-slate-400">👦 小明出价</div>
                        <div className="text-xl font-black text-sky-600">{n.child_offer} 分</div>
                      </div>
                      <div className="px-2 text-center">
                        <div className="text-xs font-extrabold text-amber-600">VS</div>
                        {n.diff !== null && n.status === 'negotiating' && (
                          <div className="text-[10px] text-rose-500 font-bold">差 {n.diff} 分</div>
                        )}
                      </div>
                      <div className="text-center">
                        <div className="text-[11px] text-slate-400">👨 家长出价</div>
                        <div className="text-xl font-black text-emerald-600">{n.parent_offer !== null ? `${n.parent_offer} 分` : '待出价'}</div>
                      </div>
                    </div>
                  </div>

                  {/* 砍价聊天历史气泡 */}
                  <div className="mt-3 space-y-1.5 rounded-2xl bg-white/80 p-3 border border-slate-100">
                    {n.history.map((h, i) => (
                      <div key={i} className={`flex items-center gap-2 text-xs ${h.by === 'child' ? 'text-sky-800' : 'text-emerald-800'}`}>
                        <span className={`rounded-full px-2 py-0.5 font-bold ${h.by === 'child' ? 'bg-sky-100' : 'bg-emerald-100'}`}>
                          {h.by === 'child' ? '👦' : '👨'} {h.name} · {h.price}分
                        </span>
                        <span className="flex-1">{h.msg}</span>
                      </div>
                    ))}
                    {n.deal_reason && (
                      <div className="mt-1 flex items-center gap-1.5 rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800">
                        <CheckCircle2 className="h-4 w-4" /> {n.deal_reason}
                      </div>
                    )}
                  </div>

                  {/* 砍价操作栏 */}
                  {n.status === 'negotiating' && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-600">我的新报价：</span>
                      <input
                        type="number"
                        min={10}
                        max={5000}
                        className="input w-28 py-1.5 text-sm font-bold"
                        value={inputPrice}
                        onChange={(e) => setCounterPrices((p) => ({ ...p, [n.id]: Number(e.target.value) }))}
                      />
                      <input
                        className="input flex-1 min-w-[180px] py-1.5 text-sm"
                        placeholder="写一句砍价理由（同步推送私聊）"
                        value={counterMsgs[n.id] || ''}
                        onChange={(e) => setCounterMsgs((m) => ({ ...m, [n.id]: e.target.value }))}
                      />
                      <button disabled={busy} onClick={() => sendOffer(n)} className="btn bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs text-white shadow">
                        <Scale className="h-4 w-4" /> 提交还价
                      </button>
                      {(n.parent_offer !== null || !isChild) && (
                        <button disabled={busy} onClick={() => acceptOffer(n)} className="btn bg-emerald-600 px-4 py-2 text-xs text-white hover:bg-emerald-700">
                          <Handshake className="h-4 w-4" /> 同意对方报价成交
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* ==================== 60 款海量星愿超级仓库 ==================== */}
      {mode === 'full' && (
        <Card>
          <SectionTitle
            icon={<Sparkles className="text-pink-500" />}
            title={`星愿超级仓库（精选 ${WISH_CATALOG.length} 款海量心愿，搜到喜欢的点「＋」发起砍价加入兑换屋）`}
          />
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                className="input pl-9 text-sm"
                placeholder="搜愿望：乐高、无人机、滑板、披萨、海洋馆、免吃蔬菜..."
                value={kw}
                onChange={(e) => setKw(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {WAREHOUSE_CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setCat(c)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${cat === c ? 'bg-pink-500 text-white shadow' : 'bg-pink-50 text-pink-700 hover:bg-pink-100'}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <Empty text="没有搜到匹配的愿望，换个关键词试试吧～" />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map((w) => (
                <div key={w.id} className="group flex flex-col rounded-3xl border border-slate-200/80 bg-white p-3.5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-50 to-pink-50 text-3xl">{w.icon}</span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">{w.category}</span>
                  </div>
                  <div className="mt-2 font-extrabold text-slate-800">{w.name}</div>
                  <div className="mt-1 flex-1 text-xs text-slate-500">{w.desc}</div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-sm font-black text-amber-600">参考 ⭐ {w.refCost}</span>
                    <button
                      onClick={() => openStartModal(w)}
                      className="btn rounded-xl bg-gradient-to-r from-pink-500 to-amber-500 px-3 py-1.5 text-xs text-white shadow hover:scale-105"
                    >
                      <Plus className="h-3.5 w-3.5" /> 加入并砍价
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* 发起砍价弹窗 */}
      <Modal open={!!picked} onClose={() => setPicked(null)} title="⚖️ 发起亲子砍价 · 加入心愿兑换屋">
        {picked && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-2xl bg-amber-50 p-3">
              <span className="text-4xl">{picked.icon}</span>
              <div>
                <div className="text-lg font-extrabold">{picked.name}</div>
                <div className="text-xs text-slate-500">{picked.desc} · 仓库参考价 <b>{picked.refCost} 分</b></div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">我先出价（积分）</label>
                <input className="input font-bold" type="number" min={10} max={5000} value={initOffer} onChange={(e) => setInitOffer(Number(e.target.value))} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">自动均值成交阈值（分差 ≤）</label>
                <input className="input font-bold" type="number" min={5} max={50} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">给爸爸妈妈的砍价留言</label>
              <textarea className="input min-h-[70px] resize-none" maxLength={120} value={initMsg} onChange={(e) => setInitMsg(e.target.value)} />
            </div>
            <div className="rounded-2xl bg-sky-50 p-3 text-xs text-sky-800">
              💡 规则：提交后将同步私聊家长并在家庭群播报。比如爸爸出 <b>50</b>、小明出 <b>40</b>，分差 10 ≤ 阈值 {threshold} 分时，系统将<b>自动按双方平均值 45 分成交</b>并加入你的心愿兑换屋！
            </div>
            <button disabled={busy} onClick={startNegotiation} className="btn w-full bg-gradient-to-r from-pink-500 to-amber-500 py-3 text-white shadow-lg">
              🚀 发出报价 · 开始砍价！
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
