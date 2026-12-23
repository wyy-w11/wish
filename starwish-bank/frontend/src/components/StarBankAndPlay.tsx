import { useState } from 'react';
import { PiggyBank, Users, Sparkles, Handshake, Gift as GiftIcon, CheckCircle2, RotateCcw } from 'lucide-react';
import { api } from '../api';
import type { CoopTask, CrowdfundData, GachaLog, GachaPrize, SavingsData } from '../types';
import { Card, Empty, Modal, Progress, SectionTitle, celebrate, timeAgo, useApi, useApp } from './common';

const TERMS = [
  { days: 3, rate: '5%', label: '3 天体验存' },
  { days: 7, rate: '10%', label: '7 天梦想存' },
  { days: 14, rate: '20%', label: '14 天超级存' },
];

const RARITY_BADGE = {
  common: { text: '普通', cls: 'bg-sky-100 text-sky-700' },
  rare: { text: '稀有', cls: 'bg-violet-100 text-violet-700' },
  epic: { text: 'SSR 锦鲤', cls: 'bg-gradient-to-r from-amber-400 to-rose-500 text-white' },
};

export function StarBankPanel({ mode }: { mode: 'child' | 'supporter' }) {
  const { user, toast, refresh } = useApp();
  const savings = useApi<SavingsData>('/bank/savings');
  const cf = useApi<CrowdfundData>('/crowdfund');
  const [amount, setAmount] = useState(30);
  const [termDays, setTermDays] = useState(7);
  const [boostPts, setBoostPts] = useState(15);
  const [boostMsg, setBoostMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const deposit = async () => {
    setBusy(true);
    try {
      await api.post('/bank/savings', { principal: amount, termDays });
      celebrate();
      toast(`🐷 已存入 ${amount} 分到星愿存钱罐（${termDays} 天定期生息）！`, 'success');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const settle = async (id: number) => {
    setBusy(true);
    try {
      const r = await api.post<{ totalBack: number }>(`/bank/savings/${id}/settle`);
      celebrate(true);
      toast(`💰 存单结息成功！本息合计 +${r.totalBack} 分已入账！`, 'success');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const boost = async () => {
    if (!cf.data?.gift) return;
    setBusy(true);
    try {
      await api.post('/crowdfund', { giftId: cf.data.gift.id, points: boostPts, message: boostMsg.trim() || undefined });
      celebrate(true);
      toast(`🌟 ${user.name}为「${cf.data.gift.name}」众筹助力 +${boostPts} 分，并已播报至家庭群！`, 'success');
      setBoostMsg('');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const sv = savings.data;
  const gift = cf.data?.gift;
  const totalBoost = cf.data?.totalBoost || 0;
  const bal = cf.data?.balance || 0;
  const pct = gift ? Math.min(100, Math.round((bal / Math.max(1, gift.cost)) * 100)) : 0;

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      {/* 左：星愿存钱罐（财商定期储蓄） */}
      <Card>
        <SectionTitle
          icon={<PiggyBank className="text-amber-500" />}
          title="儿童星愿存钱罐（定期储蓄生息）"
          extra={sv && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700">在存 {sv.activePrincipal} 分 · 累计利息 +{sv.totalEarnedInterest}</span>}
        />
        {mode === 'child' && (
          <div className="mb-4 rounded-3xl bg-gradient-to-r from-amber-50 to-orange-50 p-4 border border-amber-200/70">
            <div className="grid grid-cols-3 gap-2">
              {TERMS.map((t) => (
                <button key={t.days} onClick={() => setTermDays(t.days)}
                  className={`rounded-2xl border-2 p-2.5 text-center transition ${termDays === t.days ? 'border-amber-500 bg-white shadow' : 'border-transparent bg-white/60'}`}>
                  <div className="text-xs font-bold text-slate-700">{t.label}</div>
                  <div className="text-lg font-extrabold text-amber-600">+{t.rate}</div>
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-600">存入分值：</span>
              {[20, 50, 100].map((v) => (
                <button key={v} onClick={() => setAmount(v)} className={`rounded-full px-3 py-1 text-xs font-bold ${amount === v ? 'bg-amber-500 text-white' : 'bg-white text-amber-700 border border-amber-200'}`}>{v} 分</button>
              ))}
              <button disabled={busy} onClick={deposit} className="btn ml-auto bg-gradient-to-r from-amber-500 to-orange-500 text-xs text-white shadow">
                🐷 立即存入
              </button>
            </div>
          </div>
        )}
        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
          {!sv || sv.deposits.length === 0 ? <Empty text="还没有定期存单，存入积分赚利息吧！" /> : sv.deposits.map((d) => (
            <div key={d.id} className={`flex items-center justify-between gap-3 rounded-2xl border p-3 ${d.status === 'active' ? 'border-amber-200 bg-amber-50/40' : 'border-slate-100 bg-slate-50'}`}>
              <div>
                <div className="text-sm font-bold">
                  本金 {d.principal} 分 · {d.term_days} 天定期
                  <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">利息 +{d.expected_interest} 分</span>
                </div>
                <div className="text-xs text-slate-400">存入于 {timeAgo(d.created_at)} · {d.status === 'matured' ? '✅ 已本息到账' : `预计到期 ${d.matures_at.slice(0, 10)}`}</div>
              </div>
              {d.status === 'active' && (
                <button disabled={busy} onClick={() => settle(d.id)} className="btn bg-emerald-500 px-3 py-1.5 text-xs text-white hover:bg-emerald-600">
                  💰 结算利息
                </button>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* 右：全家心愿众筹助力 */}
      <Card>
        <SectionTitle
          icon={<Users className="text-pink-500" />}
          title="全家心愿众筹（共筑头号心愿）"
          extra={<span className="rounded-full bg-pink-100 px-3 py-1 text-xs font-bold text-pink-700">家人已助力 +{totalBoost} 分</span>}
        />
        {gift ? (
          <div className="space-y-4">
            <div className="rounded-3xl bg-gradient-to-r from-pink-50 via-rose-50 to-amber-50 p-4 border border-pink-200/70">
              <div className="flex items-center justify-between">
                <div className="font-extrabold text-slate-800">{gift.icon} {gift.name}</div>
                <div className="text-sm font-extrabold text-pink-600">{Math.min(bal, gift.cost)} / {gift.cost} 分</div>
              </div>
              <Progress value={pct} className="mt-2 h-3" barClass="bg-gradient-to-r from-pink-400 via-rose-400 to-amber-400" />
              <div className="mt-1.5 flex justify-between text-xs text-slate-500">
                <span>含家人众筹助力 <b>{totalBoost} 分</b></span>
                <span>{bal >= gift.cost ? '🎉 已集齐！' : `还差 ${gift.cost - bal} 分`}</span>
              </div>
            </div>

            {mode === 'supporter' && (
              <div className="rounded-3xl border border-pink-200 bg-white p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-600">投星助力：</span>
                  {[10, 15, 20, 30].map((v) => (
                    <button key={v} onClick={() => setBoostPts(v)} className={`rounded-full px-3 py-1 text-xs font-bold ${boostPts === v ? 'bg-pink-500 text-white' : 'bg-pink-50 text-pink-700'}`}>+{v} 分</button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input className="input text-sm" maxLength={80} placeholder="写一句暖心助力寄语（可选）" value={boostMsg} onChange={(e) => setBoostMsg(e.target.value)} />
                  <button disabled={busy} onClick={boost} className="btn shrink-0 bg-gradient-to-r from-pink-500 to-amber-500 text-white shadow">
                    🌟 助力
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {(cf.data?.records || []).length === 0 ? <Empty text="快邀请爸爸妈妈、爷爷奶奶来助力吧！" /> : cf.data!.records.map((r) => (
                <div key={r.id} className="flex items-center gap-2.5 rounded-2xl bg-slate-50 px-3 py-2 text-xs">
                  <span className="text-xl">{r.supporter_avatar}</span>
                  <div className="flex-1">
                    <b>{r.supporter_name}</b> <span className="text-slate-500">{r.message}</span>
                  </div>
                  <span className="font-extrabold text-pink-600">+{r.points}</span>
                </div>
              ))}
            </div>
          </div>
        ) : <Empty text="暂无头号心愿" />}
      </Card>
    </div>
  );
}

export function GachaAndCoopPanel({ roleMode }: { roleMode: 'child' | 'parent' }) {
  const { toast, refresh } = useApp();
  const prizes = useApi<GachaPrize[]>('/gacha/prizes');
  const logs = useApi<GachaLog[]>('/gacha/logs');
  const coops = useApi<CoopTask[]>('/coop');
  const [shaking, setShaking] = useState(false);
  const [wonPrize, setWonPrize] = useState<GachaPrize | null>(null);
  const [busy, setBusy] = useState(false);

  const drawGacha = async () => {
    setBusy(true);
    setShaking(true);
    try {
      await new Promise((r) => setTimeout(r, 750));
      const res = await api.post<{ prize: GachaPrize; balance: number }>('/gacha/draw');
      setShaking(false);
      setWonPrize(res.prize);
      celebrate(true);
      refresh();
    } catch (e) {
      setShaking(false);
      toast((e as Error).message, 'error');
    } finally { setBusy(false); }
  };

  const fulfillGacha = async (id: number, name: string) => {
    try {
      await api.post(`/gacha/logs/${id}/fulfill`);
      celebrate();
      toast(`✅ 已核销扭蛋奖品「${name}」`, 'success');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); }
  };

  const requestCoop = async (c: CoopTask) => {
    try {
      await api.post(`/coop/${c.id}/request`, { note: `我准备好和${c.partner_role}一起完成「${c.title}」啦！` });
      celebrate();
      toast(`🤝 已向家庭群发起协力邀请，等${c.partner_role}确认即可拿双倍 +${c.double_points} 分！`, 'success');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); }
  };

  const confirmCoop = async (c: CoopTask) => {
    try {
      await api.post(`/coop/${c.id}/confirm`);
      celebrate(true);
      toast(`🎉 亲子协力达成！已触发双倍星光 +${c.double_points} 分！`, 'success');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); }
  };

  const resetCoop = async (c: CoopTask) => {
    try {
      await api.post(`/coop/${c.id}/reset`);
      toast(`🔄 已重置「${c.title}」，下周可以继续挑战！`, 'info');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      {/* 左：星愿幸运扭蛋机 */}
      <Card>
        <SectionTitle
          icon={<Sparkles className="text-violet-500" />}
          title="星愿幸运扭蛋盲盒（20 分/次）"
          extra={<span className="text-xs text-slate-500">共 {(prizes.data || []).length} 款惊喜奖品</span>}
        />
        {roleMode === 'child' && (
          <div className="mb-4 flex flex-col items-center rounded-3xl bg-gradient-to-br from-violet-100 via-fuchsia-50 to-amber-50 p-5 border-2 border-violet-200/70">
            <div className={`flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-5xl text-white shadow-xl ${shaking ? 'animate-bounce' : ''}`}>
              🎰
            </div>
            <div className="mt-2 text-sm font-bold text-violet-900">花 20 星愿积分，抽取随机小特权或锦鲤积分！</div>
            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              {(prizes.data || []).slice(0, 5).map((p) => (
                <span key={p.id} className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 shadow-sm">{p.icon} {p.name}</span>
              ))}
            </div>
            <button disabled={busy} onClick={drawGacha} className="btn mt-4 bg-gradient-to-r from-violet-600 to-fuchsia-500 px-8 py-2.5 text-base text-white shadow-lg hover:scale-105">
              <GiftIcon className="h-5 w-5" /> {shaking ? '扭蛋滚动中...' : '消耗 20 分 · 立即扭一发！'}
            </button>
          </div>
        )}

        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {(logs.data || []).length === 0 ? <Empty text="还没有扭蛋记录，试试手气吧！" /> : logs.data!.map((l) => (
            <div key={l.id} className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-2.5 text-xs">
              <span className="text-2xl">{l.prize_icon}</span>
              <div className="flex-1">
                <div className="flex items-center gap-1.5 font-bold text-slate-800">
                  {l.prize_name}
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${RARITY_BADGE[l.rarity]?.cls}`}>{RARITY_BADGE[l.rarity]?.text}</span>
                </div>
                <div className="text-slate-400">{timeAgo(l.created_at)}</div>
              </div>
              {l.status === 'fulfilled' ? (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-700">✅ 已兑现</span>
              ) : roleMode === 'parent' ? (
                <button onClick={() => fulfillGacha(l.id, l.prize_name)} className="btn bg-violet-500 px-3 py-1 text-xs text-white">核销兑现</button>
              ) : (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-700">⏳ 待父母兑现</span>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* 右：亲子双人协力任务 */}
      <Card>
        <SectionTitle
          icon={<Handshake className="text-emerald-500" />}
          title="亲子双人协力挑战（双倍星光）"
          extra={<span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">共同完成 ×2 积分</span>}
        />
        <div className="space-y-3">
          {(coops.data || []).map((c) => (
            <div key={c.id} className={`rounded-3xl border-2 p-3.5 transition ${c.status === 'pending_parent' ? 'border-amber-300 bg-amber-50/60' : c.status === 'completed' ? 'border-emerald-200 bg-emerald-50/50' : 'border-slate-100 bg-white'}`}>
              <div className="flex items-start gap-3">
                <span className="text-3xl">{c.icon}</span>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-800">{c.title}</span>
                    <span className="rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-2 py-0.5 text-[11px] font-extrabold text-white">双倍 +{c.double_points} 分</span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">{c.description} · 搭档：{c.partner_role}</div>
                  {c.note && <div className="mt-1 rounded-xl bg-white/80 px-2.5 py-1 text-xs text-amber-800">💬 {c.note}</div>}
                </div>
                <div className="shrink-0">
                  {c.status === 'open' && roleMode === 'child' && (
                    <button onClick={() => requestCoop(c)} className="btn bg-sky-500 px-3 py-1.5 text-xs text-white hover:bg-sky-600">发起协力</button>
                  )}
                  {c.status === 'open' && roleMode === 'parent' && (
                    <button onClick={() => confirmCoop(c)} className="btn bg-emerald-500 px-3 py-1.5 text-xs text-white">直接确认</button>
                  )}
                  {c.status === 'pending_parent' && roleMode === 'child' && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-700">⏳ 待家长确认</span>
                  )}
                  {c.status === 'pending_parent' && roleMode === 'parent' && (
                    <button onClick={() => confirmCoop(c)} className="btn bg-gradient-to-r from-emerald-500 to-teal-500 px-3 py-1.5 text-xs text-white shadow">
                      <CheckCircle2 className="h-3.5 w-3.5" /> 确认双倍加分
                    </button>
                  )}
                  {c.status === 'completed' && (
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700">✅ 已达成</span>
                      {roleMode === 'parent' && (
                        <button onClick={() => resetCoop(c)} title="重置任务" className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* 扭蛋中奖弹窗 */}
      <Modal open={!!wonPrize} onClose={() => setWonPrize(null)} title="🎉 恭喜扭出幸运盲盒！">
        {wonPrize && (
          <div className="space-y-3 text-center">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-fuchsia-400 text-6xl shadow-lg">
              {wonPrize.icon}
            </div>
            <div className="text-2xl font-extrabold text-slate-800">{wonPrize.name}</div>
            <div className="text-sm text-slate-500">{wonPrize.description}</div>
            <div className="rounded-2xl bg-violet-50 p-3 text-xs font-semibold text-violet-700">
              {wonPrize.reward_points > 0 ? `✨ 积分奖励 +${wonPrize.reward_points} 分已自动入账！` : '🎁 特权已存入中奖记录，快找爸爸妈妈核销吧！'}
            </div>
            <button onClick={() => setWonPrize(null)} className="btn w-full bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white">开心收下！</button>
          </div>
        )}
      </Modal>
    </div>
  );
}
