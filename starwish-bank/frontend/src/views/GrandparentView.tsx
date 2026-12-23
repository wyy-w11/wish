import { useState } from 'react';
import { Heart, Sparkles, Volume2, PlusCircle, MinusCircle } from 'lucide-react';
import { api } from '../api';
import type { CrowdfundData, Post, Quota, Summary } from '../types';
import { Loading, Modal, celebrate, useApi, useApp } from '../components/common';
import PostCard from '../components/PostCard';
import WishProposalPanel from '../components/WishProposalPanel';

const PHRASES = ['乖孙真能干！', '爷爷奶奶为你骄傲 ❤️', '注意保护眼睛别太累', '周末来家里吃大饺子', '继续加油哦！'];

const QUICK_ADD_ITEMS = [
  { label: '🍚 乖乖把饭吃光光', delta: 2 },
  { label: '📚 认真写作业不拖拉', delta: 2 },
  { label: '🧹 主动帮忙收拾屋子', delta: 5 },
  { label: '😴 晚上按时上床睡觉', delta: 2 },
];

const QUICK_DEDUCT_ITEMS = [
  { label: '📱 看手机/平板太久了', delta: -2 },
  { label: '🍬 饭前偷吃太多零食', delta: -2 },
];

function speakChinese(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'zh-CN';
  u.rate = 0.88;
  window.speechSynthesis.speak(u);
}

/** 真正的长辈关怀模式：去娱乐干扰、大白话概括、超大加减分项目直选 + 中文语音播报 */
export default function GrandparentView({ activeTab = 'overview' }: { activeTab?: string }) {
  const { user, toast, refresh } = useApp();
  const posts = useApi<Post[]>('/posts');
  const quota = useApi<Quota>('/grandparent/quota');
  const summary = useApi<Summary>('/child/summary');
  const crowdfund = useApi<CrowdfundData>('/crowdfund');
  const [bonusPost, setBonusPost] = useState<Post | null>(null);
  const [busy, setBusy] = useState(false);

  const q = quota.data;
  const s = summary.data;

  const quickAdjust = async (item: string, delta: number) => {
    setBusy(true);
    try {
      const r = await api.post<{ balance: number }>('/grandparent/quick-adjust', { item, delta });
      if (delta > 0) celebrate(true);
      const msg = delta > 0
        ? `已经给乖孙加上 ${delta} 分（${item}），现在一共有 ${r.balance} 分啦！`
        : `已记录提醒扣 ${Math.abs(delta)} 分（${item}），现在还有 ${r.balance} 分。`;
      toast(msg, delta > 0 ? 'success' : 'info');
      speakChinese(msg);
      refresh();
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally { setBusy(false); }
  };

  const boostWish = async (points: number) => {
    const gift = crowdfund.data?.gift;
    if (!gift) return;
    setBusy(true);
    try {
      await api.post('/crowdfund', { giftId: gift.id, points, message: `${user.name}帮乖孙买「${gift.name}」助力 +${points} 分！` });
      celebrate(true);
      const msg = `太好啦！${user.name}帮乖孙的${gift.name}助力了 ${points} 分，已经发到家庭群里了！`;
      toast(`🎉 ${msg}`, 'success');
      speakChinese(msg);
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const giveBonus = async (points: 2 | 5) => {
    if (!bonusPost) return;
    setBusy(true);
    try {
      const r = await api.post<{ quota: Quota }>(`/posts/${bonusPost.id}/bonus`, { points });
      celebrate(true);
      toast(`🌟 已给乖孙加了 ${points} 分！今天还能再加 ${r.quota.remaining} 分`, 'success');
      setBonusPost(null);
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const readSummaryAloud = () => {
    if (!s) return;
    const wishText = s.topWish
      ? s.balance >= s.topWish.cost
        ? `分数已经够换他最想要的${s.topWish.name}啦！`
        : `离他最想要的${s.topWish.name}还差 ${s.topWish.cost - s.balance} 分。`
      : '';
    speakChinese(`${user.name}您好！乖孙小明现在一共攒了 ${s.balance} 分，已经连续乖乖打卡 ${s.streak} 天了。${wishText}`);
  };

  return (
    <div className="space-y-6 text-xl">
      {/* ==================== 分页 1：乖孙近况与快捷加减分 ==================== */}
      {activeTab === 'overview' && (
        <>
          {/* 大白话总结卡 + 语音朗读 */}
          <div className="rounded-4xl border-4 border-red-800/30 bg-[#fffdf7] p-6 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="brand-title text-4xl font-extrabold text-red-900">{user.avatar} {user.name}，您好！</div>
                <div className="mt-3 text-2xl leading-relaxed text-stone-800">
                  乖孙 <b>小明</b> 现在一共攒了 <span className="text-4xl font-black text-red-700">{s?.balance ?? '…'}</span> 分，
                  已经连续乖乖打卡 <span className="text-4xl font-black text-red-700">{s?.streak ?? '…'}</span> 天了！
                </div>
                {q && (
                  <div className="mt-2 text-xl text-amber-800">
                    您今天还可以夸奖加分 <b className="text-3xl text-red-600">{q.remaining}</b> 分（每天最多加 {q.limit} 分）
                  </div>
                )}
              </div>
              <button
                onClick={readSummaryAloud}
                className="btn rounded-3xl bg-gradient-to-r from-red-700 to-amber-600 px-7 py-5 text-2xl font-black text-white shadow-xl hover:scale-105"
              >
                <Volume2 className="h-8 w-8" /> 语音念给我听
              </button>
            </div>
          </div>

          {/* 极简加分 / 扣分项目直选（无任何复杂图表和娱乐干扰） */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-4xl border-4 border-emerald-500/40 bg-white p-6 shadow-md">
              <div className="mb-4 flex items-center gap-2 text-3xl font-extrabold text-emerald-800">
                <PlusCircle className="h-8 w-8 text-emerald-600" /> 夸奖加分（点一下就加上）
              </div>
              <div className="grid gap-3">
                {QUICK_ADD_ITEMS.map((it) => (
                  <button
                    key={it.label}
                    disabled={busy}
                    onClick={() => quickAdjust(it.label, it.delta)}
                    className="flex items-center justify-between rounded-3xl border-2 border-emerald-200 bg-emerald-50 px-5 py-4 text-left text-2xl font-bold text-emerald-900 transition hover:bg-emerald-100 active:scale-95"
                  >
                    <span>{it.label}</span>
                    <span className="rounded-2xl bg-emerald-600 px-4 py-1.5 text-2xl font-black text-white">+{it.delta} 分</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              <div className="rounded-4xl border-4 border-amber-500/40 bg-white p-6 shadow-md">
                <div className="mb-4 flex items-center gap-2 text-3xl font-extrabold text-amber-900">
                  <MinusCircle className="h-8 w-8 text-amber-600" /> 温馨提醒（小扣分）
                </div>
                <div className="grid gap-3">
                  {QUICK_DEDUCT_ITEMS.map((it) => (
                    <button
                      key={it.label}
                      disabled={busy}
                      onClick={() => quickAdjust(it.label, it.delta)}
                      className="flex items-center justify-between rounded-3xl border-2 border-amber-200 bg-amber-50 px-5 py-4 text-left text-2xl font-bold text-amber-950 transition hover:bg-amber-100 active:scale-95"
                    >
                      <span>{it.label}</span>
                      <span className="rounded-2xl bg-amber-600 px-4 py-1.5 text-2xl font-black text-white">{it.delta} 分</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 帮乖孙圆梦大按钮 */}
              {crowdfund.data?.gift && (
                <div className="rounded-4xl border-4 border-red-400 bg-gradient-to-r from-red-50 to-amber-50 p-6 shadow-md">
                  <div className="text-2xl font-extrabold text-red-900">🎁 帮乖孙早点买到：{crowdfund.data.gift.name}</div>
                  <div className="mt-1 text-xl text-stone-700">
                    全家人已一起帮他攒了 <b className="text-3xl text-red-600">{crowdfund.data.totalBoost}</b> 分
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <button disabled={busy} onClick={() => boostWish(10)} className="btn rounded-3xl bg-red-600 py-5 text-2xl font-black text-white shadow-lg">
                      🌟 助力 +10 分
                    </button>
                    <button disabled={busy} onClick={() => boostWish(20)} className="btn rounded-3xl bg-amber-600 py-5 text-2xl font-black text-white shadow-lg">
                      💖 助力 +20 分
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
          <WishProposalPanel />
        </>
      )}

      {/* ==================== 分页 2：听动态与大字夸夸 ==================== */}
      {activeTab === 'posts' && (
        <div className="space-y-5">
          <h2 className="flex items-center gap-2 text-3xl font-extrabold text-red-900">
            <Heart className="h-8 w-8 fill-red-600 text-red-600" /> 乖孙最近发的好表现
          </h2>
          {!posts.data ? <Loading /> : (
            <div className="grid gap-6 lg:grid-cols-2">
              {posts.data.map((p) => (
                <PostCard
                  key={p.id}
                  post={p}
                  large
                  quickPhrases={PHRASES}
                  accent="bg-red-700 hover:bg-red-800 text-white"
                  extra={
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => speakChinese(`小明说：${p.content}`)}
                        className="btn rounded-3xl bg-amber-100 px-5 py-3 text-xl font-bold text-amber-900"
                      >
                        <Volume2 className="h-6 w-6" /> 读给我听
                      </button>
                      <button
                        onClick={() => setBonusPost(p)}
                        disabled={!q || q.remaining < 2}
                        className="btn rounded-3xl bg-gradient-to-r from-red-600 to-amber-500 px-6 py-3 text-xl font-black text-white shadow-lg"
                      >
                        <Sparkles className="h-6 w-6" /> 夸奖加分
                      </button>
                    </div>
                  }
                />
              ))}
            </div>
          )}
        </div>
      )}

      <Modal open={!!bonusPost} onClose={() => setBonusPost(null)} title={<span className="text-2xl">🌟 给乖孙夸奖加分</span>}>
        {bonusPost && q && (
          <div className="space-y-4 text-center">
            <div className="rounded-3xl bg-amber-50 p-4 text-xl text-stone-800">“{bonusPost.content}”</div>
            <div className="text-2xl">今天还能加：<b className="text-4xl text-red-600">{q.remaining}</b> 分</div>
            <div className="grid grid-cols-2 gap-4">
              {([2, 5] as const).map((n) => (
                <button key={n} disabled={busy} onClick={() => giveBonus(n)}
                  className={`btn rounded-3xl py-6 text-4xl font-black ${n > q.remaining ? 'bg-slate-200 text-slate-500' : 'bg-gradient-to-r from-red-600 to-amber-500 text-white shadow-xl'}`}>
                  +{n} 分
                </button>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
