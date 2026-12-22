import { useEffect, useState } from 'react';
import { Crown, Swords, Users } from 'lucide-react';
import type { Compare, FriendStat, Post } from '../types';
import { Card, Loading, SectionTitle, useApi, useApp } from '../components/common';
import PostCard from '../components/PostCard';

const PHRASES = ['太强了吧！', '一起加油 💪', '下次 PK 我不会输！', '向你学习 👍'];
const PODIUM = [
  { h: 'h-28', bg: 'from-slate-300 to-slate-400', medal: '🥈' },
  { h: 'h-36', bg: 'from-amber-300 to-yellow-500', medal: '🥇' },
  { h: 'h-20', bg: 'from-orange-300 to-orange-500', medal: '🥉' },
];

export default function FriendView() {
  const { user } = useApp();
  const board = useApi<FriendStat[]>('/friends/leaderboard');
  const posts = useApi<Post[]>('/posts');
  const friends = (board.data || []).filter((f) => !f.isChild);
  const [fid, setFid] = useState<number | null>(null);
  useEffect(() => { if (fid === null && friends.length) setFid(friends.find((f) => f.user_id === user.id)?.user_id ?? friends[0].user_id); }, [friends, fid, user.id]);
  const cmp = useApi<Compare>(fid ? `/friends/compare/${fid}` : null, [fid]);

  const top3 = (board.data || []).slice(0, 3);
  const podiumOrder = [top3[1], top3[0], top3[2]];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-5">
        {/* 排行榜 */}
        <Card className="xl:col-span-2">
          <SectionTitle icon={<Crown className="text-amber-500" />} title="小伙伴积分排行榜" />
          {!board.data ? <Loading /> : (
            <>
              <div className="flex items-end justify-center gap-3 rounded-3xl bg-gradient-to-b from-violet-100 to-orange-50 px-2 pt-6">
                {podiumOrder.map((f, i) => f && (
                  <div key={f.user_id} className="flex w-1/3 flex-col items-center">
                    <div className="text-3xl">{PODIUM[i].medal}</div>
                    <div className={`text-4xl ${i === 1 ? 'animate-floaty' : ''}`}>{f.avatar}</div>
                    <div className="font-bold">{f.name}{f.isChild && <span className="ml-1 text-xs text-sky-600">(小明)</span>}</div>
                    <div className="text-sm font-extrabold text-violet-600">{f.total} 分</div>
                    <div className={`mt-1 flex w-full items-start justify-center rounded-t-2xl bg-gradient-to-b ${PODIUM[i].bg} ${PODIUM[i].h} pt-2 text-3xl font-black text-white`}>{f.rank}</div>
                  </div>
                ))}
              </div>
              <ul className="mt-4 space-y-2">
                {board.data.map((f) => (
                  <li key={f.user_id} className={`flex items-center gap-3 rounded-2xl p-2.5 ${f.isChild ? 'border-2 border-sky-300 bg-sky-50' : f.user_id === user.id ? 'border-2 border-violet-300 bg-violet-50' : 'bg-slate-50'}`}>
                    <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-black ${f.rank! <= 3 ? 'bg-gradient-to-br from-violet-500 to-orange-400 text-white' : 'bg-slate-200 text-slate-600'}`}>{f.rank}</span>
                    <span className="text-2xl">{f.avatar}</span>
                    <div className="flex-1"><div className="font-bold">{f.name}{f.user_id === user.id && <span className="ml-1 text-xs text-violet-600">（我）</span>}</div><div className="text-xs text-slate-500">{f.motto}</div></div>
                    <span className="font-extrabold text-orange-500">{f.total}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>

        {/* PK 面板 */}
        <Card className="xl:col-span-3">
          <SectionTitle icon={<Swords className="text-orange-500" />} title="好友表现 PK 对比" />
          <div className="flex flex-wrap gap-2">
            {friends.map((f) => (
              <button key={f.user_id} onClick={() => setFid(f.user_id)} className={`rounded-full px-4 py-1.5 font-semibold transition ${fid === f.user_id ? 'bg-gradient-to-r from-violet-600 to-orange-500 text-white shadow' : 'bg-violet-50 text-violet-700 hover:bg-violet-100'}`}>{f.avatar} {f.name}</button>
            ))}
          </div>
          {!cmp.data ? <Loading /> : (
            <div className="mt-5">
              <div className="flex items-center justify-between rounded-3xl bg-gradient-to-r from-sky-100 via-white to-violet-100 p-4">
                <div className="text-center"><div className="text-5xl">{cmp.data.me.avatar}</div><div className="font-bold">{cmp.data.me.name}</div></div>
                <div className="text-center">
                  <div className="text-4xl font-black"><span className="text-sky-500">{cmp.data.score.me}</span> <span className="text-slate-300">:</span> <span className="text-violet-600">{cmp.data.score.friend}</span></div>
                  <div className="text-xs font-bold tracking-widest text-orange-500">VS</div>
                </div>
                <div className="text-center"><div className="text-5xl">{cmp.data.friend.avatar}</div><div className="font-bold">{cmp.data.friend.name}</div></div>
              </div>
              <div className="mt-4 space-y-3">
                {cmp.data.dims.map((d) => {
                  const max = Math.max(d.me, d.friend, 1);
                  return (
                    <div key={d.key}>
                      <div className="mb-1 flex justify-between text-sm font-semibold">
                        <span className={d.winner === 'me' ? 'text-sky-600' : 'text-slate-500'}>{d.me}{d.winner === 'me' && ' 👑'}</span>
                        <span className="text-slate-700">{d.label}</span>
                        <span className={d.winner === 'friend' ? 'text-violet-600' : 'text-slate-500'}>{d.winner === 'friend' && '👑 '}{d.friend}</span>
                      </div>
                      <div className="flex gap-1">
                        <div className="flex h-4 flex-1 justify-end overflow-hidden rounded-l-full bg-slate-100">
                          <div className="h-full rounded-l-full bg-gradient-to-l from-sky-400 to-sky-600 transition-all duration-700" style={{ width: `${(d.me / max) * 100}%` }} />
                        </div>
                        <div className="h-4 flex-1 overflow-hidden rounded-r-full bg-slate-100">
                          <div className="h-full rounded-r-full bg-gradient-to-r from-violet-500 to-orange-400 transition-all duration-700" style={{ width: `${(d.friend / max) * 100}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-5 rounded-3xl border-2 border-dashed border-orange-300 bg-orange-50 p-4 text-center font-semibold text-orange-700">🎤 {cmp.data.verdict}</div>
            </div>
          )}
        </Card>
      </div>

      <h2 className="section-title"><Users className="text-violet-500" />围观小明的动态</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        {(posts.data || []).map((p) => <PostCard key={p.id} post={p} quickPhrases={PHRASES} accent="bg-gradient-to-r from-violet-600 to-orange-500 text-white" />)}
      </div>
    </div>
  );
}
