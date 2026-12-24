import { useState } from 'react';
import {
  PiggyBank, Users, Sparkles, Handshake, Gift as GiftIcon, CheckCircle2, RotateCcw,
  Landmark, TrendingUp, Heart, Calculator, AlertTriangle, FastForward
} from 'lucide-react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api';
import type { CoopTask, CrowdfundData, GachaLog, GachaPrize, SavingsDeposit } from '../types';
import { Card, Empty, Modal, Progress, SectionTitle, celebrate, timeAgo, useApi, useApp } from './common';

interface BankFundItem {
  code: string;
  name: string;
  icon: string;
  risk_level: string;
  description: string;
  nav: number;
  history: { day: string; nav: number }[];
  holding: { units: number; costPoints: number; marketValue: number; profit: number };
}

interface BankCharityLog {
  id: number;
  target_name: string;
  points: number;
  message: string;
  created_at: string;
}

interface BankOverview {
  balance: number;
  activePrincipal: number;
  totalEarnedInterest: number;
  deposits: SavingsDeposit[];
  funds: BankFundItem[];
  fundMarketValue: number;
  fundCost: number;
  fundProfit: number;
  charityTotal: number;
  charityLogs: BankCharityLog[];
  totalNetWorth: number;
}

const TERMS = [
  { days: 3, rate: 0.05, rateLabel: '5%', label: '3 天体验存', tip: '短期试水，体验利息' },
  { days: 7, rate: 0.10, rateLabel: '10%', label: '7 天梦想存', tip: '稳健增值，人气推荐' },
  { days: 14, rate: 0.20, rateLabel: '20%', label: '14 天超级存', tip: '长期复利，收益最高' },
];

const CHARITY_GOALS = ['给爷爷奶奶买甜橙基金', '帮妈妈买一束康乃馨', '周末全家手工饺子材料费', '班级图书角捐书基金'];

const RARITY_BADGE = {
  common: { text: '普通', cls: 'bg-sky-100 text-sky-700' },
  rare: { text: '稀有', cls: 'bg-violet-100 text-violet-700' },
  epic: { text: 'SSR 锦鲤', cls: 'bg-gradient-to-r from-amber-400 to-rose-500 text-white' },
};

export function StarBankPanel({ mode }: { mode: 'child' | 'supporter' }) {
  const { user, toast, refresh } = useApp();
  const overview = useApi<BankOverview>('/bank/overview');
  const cf = useApi<CrowdfundData>('/crowdfund');

  const [subTab, setSubTab] = useState<'savings' | 'funds' | 'charity' | 'crowdfund'>(mode === 'supporter' ? 'crowdfund' : 'savings');
  const [amount, setAmount] = useState(50);
  const [termDays, setTermDays] = useState(7);
  const [fundAmount, setFundAmount] = useState(30);
  const [charityTarget, setCharityTarget] = useState(CHARITY_GOALS[0]);
  const [charityPts, setCharityPts] = useState(10);
  const [charityMsg, setCharityMsg] = useState('');
  const [boostPts, setBoostPts] = useState(15);
  const [boostMsg, setBoostMsg] = useState('');
  const [calcPrincipal, setCalcPrincipal] = useState(50);
  const [calcPeriods, setCalcPeriods] = useState(4);
  const [busy, setBusy] = useState(false);

  const ov = overview.data;
  const gift = cf.data?.gift;
  const totalBoost = cf.data?.totalBoost || 0;
  const bal = ov?.balance ?? cf.data?.balance ?? 0;
  const pct = gift ? Math.min(100, Math.round((bal / Math.max(1, gift.cost)) * 100)) : 0;

  const deposit = async () => {
    setBusy(true);
    try {
      await api.post('/bank/savings', { principal: amount, termDays });
      celebrate();
      toast(`🏦 定期存单开立成功！存入 ${amount} 分（${termDays} 天定期），到期将自动计息！`, 'success');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const settle = async (id: number) => {
    setBusy(true);
    try {
      const r = await api.post<{ totalBack: number }>(`/bank/savings/${id}/settle`);
      celebrate(true);
      toast(`💰 到期结息成功！本息合计 +${r.totalBack} 分已入账活期钱包！`, 'success');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const earlyWithdraw = async (d: SavingsDeposit) => {
    const penalty = d.principal >= 20 ? 2 : 0;
    if (!confirm(`未到期提前支取将按活期 0 息计算，并扣除 ${penalty} 分违约手续费（损失预计利息 +${d.expected_interest} 分），确定提前取出吗？`)) return;
    setBusy(true);
    try {
      const r = await api.post<{ back: number; penalty: number }>(`/bank/savings/${d.id}/early-withdraw`);
      toast(`⚠️ 已提前支取，返还 ${r.back} 分（扣手续费 ${r.penalty} 分，无定期利息）。下次坚持到期更划算哦！`, 'info');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const buyFund = async (code: string, name: string) => {
    setBusy(true);
    try {
      await api.post('/bank/funds/buy', { code, points: fundAmount });
      celebrate();
      toast(`📈 已申购「${name}」${fundAmount} 分！记得关注净值波动、分散投资哦～`, 'success');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const sellFund = async (code: string, name: string) => {
    setBusy(true);
    try {
      const r = await api.post<{ proceeds: number; profit: number }>('/bank/funds/sell', { code });
      if (r.profit >= 0) celebrate(true);
      toast(`💵 已赎回「${name}」到账 ${r.proceeds} 分（本次投资${r.profit >= 0 ? `盈利 +${r.profit}` : `亏损 ${r.profit}`} 分）`, r.profit >= 0 ? 'success' : 'info');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const nextMarketDay = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ changes: { name: string; pct: number }[] }>('/bank/funds/next-day');
      const summaryTxt = r.changes.map((c) => `${c.name} ${c.pct >= 0 ? '+' : ''}${c.pct}%`).join(' ｜ ');
      toast(`📊 市场推进一个交易日：${summaryTxt}`, 'info');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const donateCharity = async () => {
    setBusy(true);
    try {
      await api.post('/bank/charity', { targetName: charityTarget, points: charityPts, message: charityMsg.trim() || undefined });
      celebrate(true);
      toast(`❤️ 感谢你的爱心！已向「${charityTarget}」捐出 ${charityPts} 分并播报至家庭群！`, 'success');
      setCharityMsg('');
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

  // 复利计算器（按 7 天 10% 复利 vs 单利对比）
  const compoundFinal = Math.round(calcPrincipal * Math.pow(1.1, calcPeriods));
  const simpleFinal = Math.round(calcPrincipal * (1 + 0.1 * calcPeriods));

  const totalNet = ov ? Math.max(1, ov.totalNetWorth) : 1;
  const pCash = ov ? Math.round((ov.balance / totalNet) * 100) : 100;
  const pSave = ov ? Math.round((ov.activePrincipal / totalNet) * 100) : 0;
  const pFund = ov ? Math.max(0, 100 - pCash - pSave) : 0;

  return (
    <div className="space-y-6">
      {/* 真实感银行电子存折 & 四账户资产总览 */}
      <div className="relative overflow-hidden rounded-4xl bg-gradient-to-br from-slate-900 via-amber-950 to-slate-900 p-6 text-white shadow-xl">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-amber-300 uppercase">
              <Landmark className="h-4 w-4" /> STARWISH CHILDREN&apos;S BANK · 账号 SWB-100002
            </div>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="text-4xl font-black text-amber-300">{ov ? ov.totalNetWorth : bal}</span>
              <span className="text-sm text-amber-100/80">星愿总资产（活期 + 定期 + 基金市值）</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur">
              <div className="text-[11px] text-sky-200">💳 活期零花</div>
              <div className="text-lg font-extrabold">{ov?.balance ?? bal} 分</div>
            </div>
            <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur">
              <div className="text-[11px] text-amber-200">🐷 定期储蓄</div>
              <div className="text-lg font-extrabold">{ov?.activePrincipal ?? 0} 分</div>
            </div>
            <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur">
              <div className="text-[11px] text-emerald-200">📈 基金市值</div>
              <div className="text-lg font-extrabold">
                {ov?.fundMarketValue ?? 0}
                {ov && ov.fundCost > 0 && (
                  <span className={`ml-1 text-xs ${ov.fundProfit >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    ({ov.fundProfit >= 0 ? '+' : ''}{ov.fundProfit})
                  </span>
                )}
              </div>
            </div>
            <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur">
              <div className="text-[11px] text-pink-200">❤️ 爱心公益</div>
              <div className="text-lg font-extrabold">{ov?.charityTotal ?? 0} 分</div>
            </div>
          </div>
        </div>

        {/* 资产配置比例条（四账户财商法则） */}
        <div className="relative mt-4">
          <div className="mb-1 flex justify-between text-[11px] text-amber-100/80">
            <span>资产配置健康条（花一点 · 存一点 · 投一点 · 爱一点）</span>
            <span>活期 {pCash}% ｜ 定期 {pSave}% ｜ 基金 {pFund}%</span>
          </div>
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/15">
            <div className="bg-sky-400 transition-all duration-500" style={{ width: `${pCash}%` }} />
            <div className="bg-amber-400 transition-all duration-500" style={{ width: `${pSave}%` }} />
            <div className="bg-emerald-400 transition-all duration-500" style={{ width: `${pFund}%` }} />
          </div>
        </div>
      </div>

      {/* 银行四大业务子导航 */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'savings', icon: <PiggyBank className="h-4 w-4" />, label: '定期存钱罐 & 复利课' },
          { key: 'funds', icon: <TrendingUp className="h-4 w-4" />, label: '模拟成长基金（净值波动）' },
          { key: 'crowdfund', icon: <Users className="h-4 w-4" />, label: '全家心愿众筹' },
          { key: 'charity', icon: <Heart className="h-4 w-4" />, label: '家庭爱心公益罐' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setSubTab(t.key as typeof subTab)}
            className={`btn text-xs sm:text-sm ${subTab === t.key ? 'bg-amber-500 text-white shadow-md' : 'bg-white text-slate-700 hover:bg-amber-50'}`}
          >
            {t.icon}{t.label}
          </button>
        ))}
      </div>

      {/* ==================== 子页 1：定期存钱罐 + 提前支取规则 + 复利计算器 ==================== */}
      {subTab === 'savings' && (
        <div className="grid gap-6 xl:grid-cols-5">
          <Card className="xl:col-span-3">
            <SectionTitle
              icon={<PiggyBank className="text-amber-500" />}
              title="定期储蓄存单（保本高息 · 契约精神）"
              extra={ov && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700">累计已赚利息 +{ov.totalEarnedInterest} 分</span>}
            />
            {mode === 'child' && (
              <div className="mb-4 rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-4 space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  {TERMS.map((t) => (
                    <button key={t.days} onClick={() => setTermDays(t.days)}
                      className={`rounded-2xl border-2 p-2.5 text-center transition ${termDays === t.days ? 'border-amber-500 bg-white shadow' : 'border-transparent bg-white/60'}`}>
                      <div className="text-xs font-bold text-slate-700">{t.label}</div>
                      <div className="text-lg font-extrabold text-amber-600">+{t.rateLabel}</div>
                      <div className="text-[10px] text-slate-400">{t.tip}</div>
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-600">存入金额：</span>
                  {[20, 50, 100].map((v) => (
                    <button key={v} onClick={() => setAmount(v)} className={`rounded-full px-3 py-1 text-xs font-bold ${amount === v ? 'bg-amber-500 text-white' : 'bg-white text-amber-700 border border-amber-200'}`}>{v} 分</button>
                  ))}
                  <input
                    type="number"
                    min={10}
                    max={Math.max(10, bal)}
                    value={amount}
                    onChange={(e) => setAmount(Math.max(10, Number(e.target.value)))}
                    className="input w-24 py-1 text-center text-xs font-bold"
                  />
                  <button disabled={busy} onClick={deposit} className="btn ml-auto bg-gradient-to-r from-amber-500 to-orange-500 text-xs text-white shadow">
                    🏦 开立定期存单
                  </button>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-amber-800">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  提示：坚持到期可拿满利息（本笔预计 +{Math.max(1, Math.round(amount * (TERMS.find((x) => x.days === termDays)?.rate || 0.1)))} 分）；若中途提前支取按 0 息退回并扣 2 分手续费。
                </div>
              </div>
            )}

            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {!ov || ov.deposits.length === 0 ? <Empty text="还没有定期存单，存入闲置积分体验生息吧！" /> : ov.deposits.map((d) => (
                <div key={d.id} className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 ${d.status === 'active' ? 'border-amber-200 bg-amber-50/40' : 'border-slate-100 bg-slate-50'}`}>
                  <div>
                    <div className="text-sm font-bold">
                      存单 #{d.id} · 本金 {d.principal} 分（{d.term_days} 天）
                      <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">
                        {d.expected_interest > 0 ? `预计息 +${d.expected_interest} 分` : '已提前支取'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">开立于 {timeAgo(d.created_at)} · {d.status === 'matured' ? '✅ 已结清' : `到期日 ${d.matures_at.slice(0, 10)}`}</div>
                  </div>
                  {d.status === 'active' && (
                    <div className="flex gap-1.5">
                      <button disabled={busy} onClick={() => settle(d.id)} className="btn bg-emerald-500 px-3 py-1.5 text-xs text-white hover:bg-emerald-600">
                        💰 到期结息
                      </button>
                      <button disabled={busy} onClick={() => earlyWithdraw(d)} className="btn bg-slate-200 px-2.5 py-1.5 text-xs text-slate-700 hover:bg-rose-100 hover:text-rose-700">
                        提前支取
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>

          {/* 财商小课堂：交互式复利计算器 */}
          <Card className="xl:col-span-2">
            <SectionTitle icon={<Calculator className="text-sky-500" />} title="财商小课堂：复利的魔法" />
            <div className="space-y-4 text-sm">
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-600">
                  <span>初始本金</span><span className="text-amber-600">{calcPrincipal} 分</span>
                </div>
                <input type="range" min={20} max={300} step={10} value={calcPrincipal} onChange={(e) => setCalcPrincipal(Number(e.target.value))} className="mt-1 w-full" />
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-600">
                  <span>连续滚存期数（每期 7 天 +10%）</span><span className="text-sky-600">{calcPeriods} 期</span>
                </div>
                <input type="range" min={1} max={12} value={calcPeriods} onChange={(e) => setCalcPeriods(Number(e.target.value))} className="mt-1 w-full" />
              </div>
              <div className="grid grid-cols-2 gap-3 rounded-3xl bg-sky-50 p-3.5 text-center">
                <div>
                  <div className="text-xs text-slate-500">普通单利到期</div>
                  <div className="mt-1 text-2xl font-extrabold text-slate-700">{simpleFinal} 分</div>
                </div>
                <div>
                  <div className="text-xs text-emerald-700 font-bold">✨ 利滚利（复利）</div>
                  <div className="mt-1 text-2xl font-black text-emerald-600">{compoundFinal} 分</div>
                </div>
              </div>
              <div className="rounded-2xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                <b>💡 复利比单利多赚了 +{compoundFinal - simpleFinal} 分！</b><br />
                把赚到的利息继续存进去生息，就像滚雪球一样越滚越大，这就是爱因斯坦说的“世界第八大奇迹”！
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ==================== 子页 2：模拟成长基金（净值波动与分散投资） ==================== */}
      {subTab === 'funds' && (
        <Card>
          <SectionTitle
            icon={<TrendingUp className="text-emerald-600" />}
            title="儿童模拟成长基金（理解风险与收益）"
            extra={
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-500">单次申购：</span>
                {[20, 30, 50].map((v) => (
                  <button key={v} onClick={() => setFundAmount(v)} className={`rounded-full px-2.5 py-1 text-xs font-bold ${fundAmount === v ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-600'}`}>{v}分</button>
                ))}
                <button disabled={busy} onClick={nextMarketDay} className="btn bg-indigo-600 px-3 py-1.5 text-xs text-white shadow hover:bg-indigo-700">
                  <FastForward className="h-3.5 w-3.5" /> 模拟下一交易日
                </button>
              </div>
            }
          />
          <div className="grid gap-5 lg:grid-cols-2">
            {(ov?.funds || []).map((f) => (
              <div key={f.code} className="rounded-3xl border-2 border-slate-100 bg-slate-50/60 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-base font-extrabold text-slate-800">
                      <span className="text-2xl">{f.icon}</span> {f.name}
                    </div>
                    <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${f.code === 'BOND' ? 'bg-emerald-100 text-emerald-700' : 'bg-violet-100 text-violet-700'}`}>
                      {f.risk_level}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-400">最新净值</div>
                    <div className="text-2xl font-black text-indigo-700">{f.nav.toFixed(3)}</div>
                  </div>
                </div>
                <div className="text-xs text-slate-500">{f.description}</div>
                <div className="h-36 w-full rounded-2xl bg-white p-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={f.history} margin={{ top: 6, right: 12, left: -24, bottom: 0 }}>
                      <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                      <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(v: number) => `净值 ${v}`} />
                      <Line type="monotone" dataKey="nav" stroke={f.code === 'BOND' ? '#10b981' : '#7c3aed'} strokeWidth={2.5} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white px-3 py-2 text-xs">
                  <div>
                    持仓：<b>{f.holding.marketValue} 分</b>
                    <span className="ml-2 text-slate-400">（成本 {f.holding.costPoints}）</span>
                    {f.holding.costPoints > 0 && (
                      <span className={`ml-2 font-extrabold ${f.holding.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {f.holding.profit >= 0 ? `+${f.holding.profit}` : f.holding.profit} 分
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    <button disabled={busy} onClick={() => buyFund(f.code, f.name)} className="btn bg-emerald-500 px-3 py-1 text-xs text-white">申购 {fundAmount} 分</button>
                    {f.holding.units > 0 && (
                      <button disabled={busy} onClick={() => sellFund(f.code, f.name)} className="btn bg-amber-500 px-3 py-1 text-xs text-white">全部赎回</button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-2xl bg-indigo-50 px-4 py-2.5 text-xs text-indigo-800">
            <b>🎓 财商小贴士：</b>高收益往往伴随高波动！把一部分积分放进保本的「定期存钱罐」，一部分试水「稳健国债宝」和「科技探索基金」，这就是大人们常说的<b>“不要把所有鸡蛋放在同一个篮子里”</b>。
          </div>
        </Card>
      )}

      {/* ==================== 子页 3：全家心愿众筹 ==================== */}
      {subTab === 'crowdfund' && (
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

              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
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
      )}

      {/* ==================== 子页 4：家庭爱心公益罐 ==================== */}
      {subTab === 'charity' && (
        <Card>
          <SectionTitle
            icon={<Heart className="text-rose-500" />}
            title="家庭爱心公益罐（学会分享与感恩）"
            extra={<span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700">累计献爱心 {ov?.charityTotal ?? 0} 分</span>}
          />
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-3 rounded-3xl border border-rose-200 bg-rose-50/50 p-4">
              <div className="text-xs font-bold text-rose-800">选择一个家庭温暖小目标：</div>
              <div className="flex flex-wrap gap-1.5">
                {CHARITY_GOALS.map((g) => (
                  <button key={g} onClick={() => setCharityTarget(g)} className={`rounded-full px-3 py-1 text-xs font-bold ${charityTarget === g ? 'bg-rose-500 text-white' : 'bg-white text-rose-700 border border-rose-200'}`}>
                    {g}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-600">捐出积分：</span>
                {[5, 10, 20].map((v) => (
                  <button key={v} onClick={() => setCharityPts(v)} className={`rounded-full px-3 py-1 text-xs font-bold ${charityPts === v ? 'bg-rose-500 text-white' : 'bg-white text-rose-700'}`}>{v} 分</button>
                ))}
              </div>
              <input className="input text-sm" maxLength={80} placeholder="写一句给家人的暖心话（可选）" value={charityMsg} onChange={(e) => setCharityMsg(e.target.value)} />
              <button disabled={busy} onClick={donateCharity} className="btn w-full bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow">
                ❤️ 存入爱心公益罐（-{charityPts} 分）
              </button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {(ov?.charityLogs || []).length === 0 ? <Empty text="还没有爱心记录，捐出第一笔小爱心吧！" /> : ov!.charityLogs.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 px-3 py-2.5 text-xs">
                  <div>
                    <div className="font-bold text-slate-800">❤️ {c.target_name}</div>
                    <div className="text-slate-500">{c.message} · {timeAgo(c.created_at)}</div>
                  </div>
                  <span className="font-extrabold text-rose-600">+{c.points} 爱心</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}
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
          title="星愿幸运扭蛋"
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
          title="亲子协力挑战"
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
