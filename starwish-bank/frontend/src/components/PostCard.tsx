import { useState, type ReactNode } from 'react';
import { Heart, MessageCircle, Send } from 'lucide-react';
import { api } from '../api';
import type { Post } from '../types';
import { CATEGORY_META, ROLE_LABEL } from '../theme';
import { timeAgo, useApp } from './common';

interface Props {
  post: Post;
  large?: boolean;
  quickPhrases?: string[];
  accent?: string;
  extra?: ReactNode;
  onChanged?: (p: Post) => void;
}

const ROLE_TAG: Record<string, string> = {
  parent: 'bg-emerald-100 text-emerald-700',
  grandparent: 'bg-orange-100 text-orange-700',
  friend: 'bg-violet-100 text-violet-700',
  child: 'bg-sky-100 text-sky-700',
  admin: 'bg-blue-100 text-blue-800',
};

/** 表现动态卡片：小明 / 爷爷奶奶（大字号） / 朋友们 共用 */
export default function PostCard({ post, large = false, quickPhrases = [], accent = 'bg-sky-500 text-white', extra, onChanged }: Props) {
  const { user, toast, refresh } = useApp();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(large);
  const cat = CATEGORY_META[post.category] || CATEGORY_META['学习习惯'];

  const like = async () => {
    try {
      const p = await api.post<Post>(`/posts/${post.id}/like`);
      onChanged?.(p);
      toast(p.liked ? '❤️ 点赞成功，小明收到你的鼓励啦！' : '已取消点赞', 'success');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); }
  };
  const comment = async (content: string) => {
    if (!content.trim()) return toast('先写点暖心的话吧～', 'info');
    setBusy(true);
    try {
      const p = await api.post<Post>(`/posts/${post.id}/comments`, { content });
      onChanged?.(p);
      setText('');
      toast('💬 评论成功！', 'success');
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const comments = showAll ? post.comments : post.comments.slice(-2);
  const big = large ? 'text-xl' : 'text-base';

  return (
    <div className={`card overflow-hidden ${large ? 'p-6 border-2 border-orange-200' : 'p-5'}`}>
      <div className="flex items-start gap-3">
        <div className={`${large ? 'h-16 w-16 text-4xl' : 'h-12 w-12 text-3xl'} flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-100 to-amber-100`}>{post.author.avatar}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`${large ? 'text-2xl' : 'text-lg'} font-bold`}>{post.author.name}</span>
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${cat.bg}`}>{cat.icon} {post.category}</span>
            <span className={`${large ? 'text-base' : 'text-xs'} text-slate-500`}>{timeAgo(post.created_at)}</span>
          </div>
          <p className={`mt-2 ${large ? 'text-2xl leading-relaxed font-medium text-slate-900' : 'text-base text-slate-700'}`}>
            <span className="mr-1">{post.emoji}</span>{post.content}
          </p>
          <div className={`mt-3 flex flex-wrap items-center gap-2 ${large ? 'text-lg' : 'text-sm'} text-slate-500`}>
            <span className="flex -space-x-1">{post.likes.slice(0, 6).map((l) => <span key={l.user_id} title={l.name} className="rounded-full bg-white">{l.avatar}</span>)}</span>
            <span>{post.likeCount} 人点赞</span>
            <span>· {post.comments.length} 条评论</span>
            {post.bonusTotal > 0 && <span className="rounded-full bg-rose-100 px-2 py-0.5 font-semibold text-rose-600">🌟 宠爱加分 +{post.bonusTotal}</span>}
          </div>
        </div>
      </div>

      {post.comments.length > 0 && (
        <div className={`mt-4 space-y-2 rounded-2xl bg-slate-50 p-3 ${big}`}>
          {comments.map((c) => (
            <div key={c.id} className="flex items-start gap-2">
              <span className={large ? 'text-2xl' : 'text-lg'}>{c.avatar}</span>
              <div className="flex-1">
                <span className="font-bold">{c.name}</span>
                <span className={`ml-1 rounded-full px-1.5 py-0.5 text-xs ${ROLE_TAG[c.role]}`}>{ROLE_LABEL[c.role]}</span>
                {c.bonus > 0 && <span className="ml-1 rounded-full bg-rose-500 px-1.5 py-0.5 text-xs font-bold text-white">+{c.bonus} 分</span>}
                <span className="ml-1 text-slate-700">：{c.content}</span>
              </div>
            </div>
          ))}
          {!showAll && post.comments.length > 2 && (
            <button className="text-sm font-semibold text-sky-600" onClick={() => setShowAll(true)}>查看全部 {post.comments.length} 条评论</button>
          )}
        </div>
      )}

      {user.role !== 'child' && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-3">
            <button onClick={like} className={`btn ${large ? 'px-8 py-4 text-2xl rounded-3xl' : ''} ${post.liked ? 'bg-rose-500 text-white hover:bg-rose-600' : 'bg-rose-50 text-rose-600 border-2 border-rose-200 hover:bg-rose-100'}`}>
              <Heart className={large ? 'h-7 w-7' : 'h-4 w-4'} fill={post.liked ? 'currentColor' : 'none'} />{post.liked ? '已点赞' : '点赞'}
            </button>
            {extra}
          </div>
          {quickPhrases.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {quickPhrases.map((q) => (
                <button key={q} disabled={busy} onClick={() => comment(q)} className={`rounded-full border-2 border-dashed border-slate-300 bg-white font-medium hover:border-slate-400 hover:bg-slate-50 ${large ? 'px-4 py-2 text-lg' : 'px-3 py-1 text-sm'}`}>
                  <MessageCircle className={`mr-1 inline ${large ? 'h-5 w-5' : 'h-3.5 w-3.5'}`} />{q}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <input className={`input ${large ? 'py-3 text-xl' : ''}`} placeholder={large ? '写一句暖心的话…' : '给小明留言打气…'} value={text}
              onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && comment(text)} />
            <button disabled={busy} onClick={() => comment(text)} className={`btn ${accent} ${large ? 'px-6 text-xl' : ''}`}><Send className={large ? 'h-6 w-6' : 'h-4 w-4'} />发送</button>
          </div>
        </div>
      )}
    </div>
  );
}
