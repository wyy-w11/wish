import { useState } from 'react';
import { Heart, Sparkles } from 'lucide-react';
import { api } from '../api';
import type { CrowdfundData, Post, Quota, Summary } from '../types';
import { Loading, Modal, celebrate, useApi, useApp } from '../components/common';
import PostCard from '../components/PostCard';

const PHRASES = ['好孙子，真棒！', '爷爷奶奶为你骄傲 ❤️', '注意身体，别太累', '周末来家里吃好吃的', '继续加油哦！'];

/** 爷爷奶奶视角：适老化大字号、高对比度、超大按钮 */
export default function GrandparentView() {
  const { user, toast, refresh } = useApp();
  const posts = useApi<Post[]>('/posts');
  const quota = useApi<Quota>('/grandparent/quota');
  const summary = useApi<Summary>('/child/summary');
  const crowdfund = useApi<CrowdfundData>('/crowdfund');
  const [bonusPost, setBonusPost] = useState<Post | null>(null);
  const [busy, setBusy] = useState(false);

  const boostWish = async (points: number) => {
    const gift = crowdfund.data?.gift;
    if (!gift) return;
    setBusy(true);
    try {
      await api.post('/crowdfund', { giftId: gift.id, points, message: `${user.name}帮乖孙助力「${gift.name}」+${points} 分！` });
      celebrate(true);
      toast(`🎉 ${user.name}成功为孙子的「${gift.name}」助力 +${points} 分，已通知全家！`, 'success');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const q = quota.data;
  const giveBonus = async (points: 2 | 5) => {
    if (!bonusPost) return;
    setBusy(true);
    try {
      const r = await api.post<{ quota: Quota; balance: number }>(`/posts/${bonusPost.id}/bonus`, { points });
      celebrate(true);
      toast(`🌟 ${user.name}给小明额外加了 ${points} 分！今日还剩 ${r.quota.remaining} 分额度`, 'success');
      setBonusPost(null);
      refresh();
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-6 text-lg">
      {/* 顶部大卡片 */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-4xl border-4 border-orange-300 bg-white p-6 shadow-lg md:col-span-2">
          <div className="text-3xl font-extrabold text-orange-800">{user.avatar} {user.name}，您好！</div>
          <div className="mt-2 text-2xl text-slate-800">
            孙子 <b>小明</b> 现在有 <span className="text-4xl font-black text-red-600">{summary.data?.balance ?? '…'}</span> 分，
            已连续打卡 <span className="text-4xl font-black text-red-600">{summary.data?.streak ?? '…'}</span> 天 👏
          </div>
          <div className="mt-2 text-xl text-slate-600">点一个 ❤️ 或说一句暖心话，就是对孩子最好的鼓励。</div>
        </div>
        <div className="rounded-4xl bg-gradient-to-br from-orange-600 to-red-600 p-6 text-white shadow-lg">
          <div className="flex items-center gap-2 text-2xl font-bold"><Sparkles className="h-7 w-7" />今日宠爱加分额度</div>
          {q ? (
            <>
              <div className="mt-2 text-6xl font-black">{q.remaining}<span className="text-2xl"> / {q.limit} 分</span></div>
              <div className="mt-3 h-5 w-full overflow-hidden rounded-full bg-white/30">
                <div className="h-full rounded-full bg-yellow-300 transition-all" style={{ width: `${q.limit ? (q.remaining / q.limit) * 100 : 0}%` }} />
              </div>
              <div className="mt-2 text-xl">今天已加 {q.used} 分{q.remaining === 0 ? '，明天再来吧 😊' : ''}</div>
            </>
          ) : <Loading />}
        </div>
      </div>

      {/* 爷爷奶奶适老化大按钮：全家心愿众筹助力 */}
      {crowdfund.data?.gift && (
        <div className="rounded-4xl border-4 border-pink-300 bg-gradient-to-r from-pink-50 via-orange-50 to-amber-50 p-6 shadow-lg">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="text-2xl font-extrabold text-pink-800">🎁 帮乖孙圆梦：{crowdfund.data.gift.icon} {crowdfund.data.gift.name}</div>
              <div className="mt-1 text-xl text-slate-700">
                全家人已累计助力 <b className="text-3xl text-pink-600">{crowdfund.data.totalBoost}</b> 分（当前总进度 {Math.min(crowdfund.data.balance, crowdfund.data.gift.cost)} / {crowdfund.data.gift.cost} 分）
              </div>
            </div>
            <div className="flex gap-3">
              <button disabled={busy} onClick={() => boostWish(10)} className="btn rounded-3xl bg-gradient-to-r from-pink-500 to-rose-500 px-6 py-4 text-2xl font-black text-white shadow-lg">
                🌟 助力 +10 分
              </button>
              <button disabled={busy} onClick={() => boostWish(20)} className="btn rounded-3xl bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-4 text-2xl font-black text-white shadow-lg">
                💖 助力 +20 分
              </button>
            </div>
          </div>
        </div>
      )}

      <h2 className="flex items-center gap-2 text-3xl font-extrabold text-orange-800"><Heart className="h-8 w-8 fill-red-500 text-red-500" />孙子最新表现</h2>
      {!posts.data ? <Loading /> : (
        <div className="grid gap-6 lg:grid-cols-2">
          {posts.data.map((p) => (
            <PostCard key={p.id} post={p} large quickPhrases={PHRASES} accent="bg-orange-600 hover:bg-orange-700 text-white"
              extra={
                <button onClick={() => setBonusPost(p)} disabled={!q || q.remaining < 2}
                  className="btn rounded-3xl bg-gradient-to-r from-amber-400 to-orange-500 px-8 py-4 text-2xl text-white shadow-lg hover:from-amber-500 hover:to-orange-600">
                  🌟 额外加分
                </button>
              } />
          ))}
        </div>
      )}

      <Modal open={!!bonusPost} onClose={() => setBonusPost(null)} title={<span className="text-2xl">🌟 给小明额外宠爱加分</span>}>
        {bonusPost && q && (
          <div className="space-y-4 text-center">
            <div className="rounded-3xl bg-orange-50 p-4 text-xl text-slate-800">“{bonusPost.content}”</div>
            <div className="text-2xl">今日剩余额度：<b className="text-4xl text-red-600">{q.remaining}</b> 分（上限 {q.limit} 分）</div>
            <div className="grid grid-cols-2 gap-4">
              {([2, 5] as const).map((n) => (
                <button key={n} disabled={busy} onClick={() => giveBonus(n)}
                  className={`btn rounded-3xl py-6 text-4xl font-black ${n > q.remaining ? 'bg-slate-200 text-slate-500' : 'bg-gradient-to-r from-orange-500 to-red-600 text-white shadow-xl'}`}>
                  +{n} 分
                </button>
              ))}
            </div>
            {q.remaining < 5 && <div className="rounded-2xl bg-red-50 p-3 text-lg font-bold text-red-700">⚠️ 额度不足 5 分时，+5 将被系统拦截</div>}
          </div>
        )}
      </Modal>
    </div>
  );
}
