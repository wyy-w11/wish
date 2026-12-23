import { useState } from 'react';
import { Sparkles, ThumbsUp, ThumbsDown, ShieldCheck, Plus } from 'lucide-react';
import { api } from '../api';
import { Card, Empty, Modal, Progress, SectionTitle, celebrate, timeAgo, useApi, useApp } from './common';

interface ProposalVote {
  id: number;
  voter_id: number;
  voter_name: string;
  voter_avatar: string;
  vote: 'agree' | 'reject';
  comment: string;
}

interface WishProposal {
  id: number;
  name: string;
  type: 'toy' | 'privilege';
  suggested_cost: number;
  icon: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  approved_by: string | null;
  created_at: string;
  votes: ProposalVote[];
  agreeCount: number;
  rejectCount: number;
  totalVoters: number;
  requiredVotes: number;
  myVote: 'agree' | 'reject' | null;
}

const ICONS = ['🐬', '🎮', '🚲', '🎨', '🏕️', '🍦', '🧸', '🚀', '🎬', '🦙'];

export default function WishProposalPanel() {
  const { user, toast, refresh } = useApp();
  const list = useApi<WishProposal[]>('/wish-proposals');
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<'toy' | 'privilege'>('toy');
  const [cost, setCost] = useState(200);
  const [icon, setIcon] = useState('🐬');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const isAdmin = user.role === 'admin' || Number(user.is_family_admin) === 1;
  const canVote = user.role !== 'child' && user.role !== 'friend';
  const canPropose = user.role === 'child' || isAdmin;

  const submitProposal = async () => {
    if (!name.trim()) return toast('请填写你想要的心愿名称', 'info');
    setBusy(true);
    try {
      await api.post('/wish-proposals', { name: name.trim(), type, suggestedCost: cost, icon, reason: reason.trim() });
      celebrate();
      toast('🗳️ 心愿申请已发出！已私聊通知管理员并在家庭群发起投票～', 'success');
      setName(''); setReason(''); setOpen(false);
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const castVote = async (p: WishProposal, vote: 'agree' | 'reject') => {
    setBusy(true);
    try {
      const r = await api.post<{ autoApproved: boolean }>(`/wish-proposals/${p.id}/vote`, { vote });
      if (r.autoApproved) {
        celebrate(true);
        toast(`🎉 家庭群半数同意达成！「${p.name}」已自动上架商城并加入心愿计划！`, 'success');
      } else {
        toast(vote === 'agree' ? `👍 已投赞成票支持「${p.name}」` : `已表态暂缓「${p.name}」`, 'info');
      }
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  const adminDecide = async (p: WishProposal, action: 'approve' | 'reject') => {
    setBusy(true);
    try {
      await api.post(`/wish-proposals/${p.id}/admin-decide`, { action });
      if (action === 'approve') {
        celebrate(true);
        toast(`👑 管理员已直接批准「${p.name}」，已自动上架并加入心愿计划！`, 'success');
      } else {
        toast(`已暂缓心愿提案「${p.name}」`, 'info');
      }
      refresh();
    } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  };

  return (
    <Card>
      <SectionTitle
        icon={<Sparkles className="text-amber-500" />}
        title="心愿许愿池（私聊管理员 / 家庭群半数投票通过）"
        extra={
          canPropose && (
            <button onClick={() => setOpen(true)} className="btn bg-gradient-to-r from-amber-500 to-pink-500 px-3.5 py-2 text-xs text-white shadow">
              <Plus className="h-4 w-4" /> 申请新心愿
            </button>
          )
        }
      />

      {!list.data || list.data.length === 0 ? (
        <Empty text="还没有心愿提案，点击右上角向全家人提出你的新心愿吧！" />
      ) : (
        <div className="space-y-3">
          {list.data.map((p) => {
            const pct = Math.min(100, Math.round((p.agreeCount / Math.max(1, p.requiredVotes)) * 100));
            return (
              <div key={p.id} className={`rounded-3xl border-2 p-4 ${p.status === 'pending' ? 'border-amber-300 bg-amber-50/50' : p.status === 'approved' ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/50'}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="text-4xl">{p.icon}</span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-extrabold">{p.name}</span>
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">⭐ {p.suggested_cost} 分</span>
                        <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-700">{p.type === 'toy' ? '实物玩具' : '愿望特权'}</span>
                        {p.status === 'pending' && <span className="rounded-full bg-orange-500 px-2.5 py-0.5 text-xs font-bold text-white">🗳️ 表决中</span>}
                        {p.status === 'approved' && <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-xs font-bold text-white">✅ 已加入心愿计划</span>}
                        {p.status === 'rejected' && <span className="rounded-full bg-slate-400 px-2.5 py-0.5 text-xs font-bold text-white">暂缓</span>}
                      </div>
                      <div className="mt-1 text-sm text-slate-600">理由：{p.reason}</div>
                      <div className="mt-1 text-xs text-slate-400">发起于 {timeAgo(p.created_at)}{p.approved_by ? ` · 结果：${p.approved_by}` : ''}</div>
                    </div>
                  </div>

                  {p.status === 'pending' && (
                    <div className="flex flex-wrap gap-2">
                      {canVote && (
                        <>
                          <button disabled={busy} onClick={() => castVote(p, 'agree')} className={`btn px-3 py-1.5 text-xs ${p.myVote === 'agree' ? 'bg-emerald-600 text-white' : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'}`}>
                            <ThumbsUp className="h-3.5 w-3.5" /> 同意 ({p.agreeCount}/{p.requiredVotes})
                          </button>
                          <button disabled={busy} onClick={() => castVote(p, 'reject')} className={`btn px-3 py-1.5 text-xs ${p.myVote === 'reject' ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                            <ThumbsDown className="h-3.5 w-3.5" /> 暂缓
                          </button>
                        </>
                      )}
                      {isAdmin && (
                        <button disabled={busy} onClick={() => adminDecide(p, 'approve')} className="btn bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 py-1.5 text-xs text-white shadow">
                          <ShieldCheck className="h-3.5 w-3.5" /> 管理员直批通过
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* 家庭群半数同意进度条 */}
                {p.status === 'pending' && (
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-xs text-slate-500">
                      <span>家庭群民主投票进度：已有 <b>{p.agreeCount}</b> 人同意（需半数即 <b>{p.requiredVotes}</b> 人同意，或管理员直接通过）</span>
                      <span className="font-bold text-amber-600">{pct}%</span>
                    </div>
                    <Progress value={pct} className="h-2.5" barClass="bg-gradient-to-r from-amber-400 to-emerald-500" />
                  </div>
                )}

                {p.votes.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {p.votes.map((v) => (
                      <span key={v.id} className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${v.vote === 'agree' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'}`}>
                        {v.voter_avatar} {v.voter_name}：{v.vote === 'agree' ? '👍 同意' : '👎 暂缓'}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="✨ 向管理员与家庭群申请新心愿">
        <div className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">想要的心愿名称</label>
            <input className="input" maxLength={35} placeholder="例如：周末去海洋馆看海豚 / 任天堂健身环" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">心愿类型</label>
              <select className="input" value={type} onChange={(e) => setType(e.target.value as 'toy' | 'privilege')}>
                <option value="toy">🧸 实物玩具</option>
                <option value="privilege">👑 趣味特权</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">期望所需积分</label>
              <input className="input" type="number" min={20} max={5000} value={cost} onChange={(e) => setCost(Number(e.target.value))} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">选个小图标</label>
            <div className="flex flex-wrap gap-1.5">
              {ICONS.map((ic) => (
                <button key={ic} type="button" onClick={() => setIcon(ic)} className={`rounded-xl p-1.5 text-2xl ${icon === ic ? 'bg-amber-100 ring-2 ring-amber-400' : 'bg-slate-50'}`}>{ic}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">申请理由（发给管理员私聊 & 家庭群拉票）</label>
            <textarea className="input min-h-[75px] resize-none" maxLength={150} placeholder="说说你为什么想要它，以及打算怎么努力攒积分吧！" value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          <div className="rounded-2xl bg-sky-50 p-3 text-xs text-sky-800">
            💡 提交后将自动<b>私聊发给管理员</b>并在<b>家庭群发起投票</b>，只要管理员直批或家庭成员半数同意，即刻上架商城并加入你的心愿计划！
          </div>
          <button disabled={busy} onClick={submitProposal} className="btn w-full bg-gradient-to-r from-amber-500 to-pink-500 py-3 text-white shadow-lg">
            🚀 提交心愿申请并发起家庭投票
          </button>
        </div>
      </Modal>
    </Card>
  );
}
