import { useState } from 'react';
import { Camera, CheckCircle2, Clock, Send, ShieldCheck, X, XCircle, Zap } from 'lucide-react';
import { api, uploadImageFile } from '../api';
import type { Task } from '../types';
import { CATEGORY_META } from '../theme';
import { Card, Empty, SectionTitle, celebrate, timeAgo, useApi, useApp } from './common';

interface CheckinItem {
  id: number;
  task_id: number;
  task_name: string;
  task_icon?: string;
  category: string;
  points: number;
  note: string;
  proof_image_url?: string | null;
  status: 'auto_approved' | 'pending' | 'approved' | 'rejected';
  reviewer_name?: string | null;
  review_comment?: string | null;
  created_at: string;
}

interface CheckinRes {
  autoApproveThreshold: number;
  items: CheckinItem[];
}

export default function TaskCheckinPanel({ roleMode }: { roleMode: 'child' | 'parent' }) {
  const { toast, refresh } = useApp();
  const tasks = useApi<Task[]>('/tasks');
  const checkins = useApi<CheckinRes>('/checkins');
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [proofUrl, setProofUrl] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);

  const threshold = checkins.data?.autoApproveThreshold ?? 6;
  const items = checkins.data?.items || [];
  const pendingItems = items.filter((i) => i.status === 'pending');

  const onPickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageFile(file, 'checkins');
      setProofUrl(url);
      toast('📸 打卡凭证照片已上传至云端！', 'success');
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const submitCheckin = async () => {
    const t = (tasks.data || []).find((x) => x.id === selectedTaskId);
    if (!t) return toast('请先选择一个完成的任务', 'info');
    setBusy(true);
    try {
      const r = await api.post<{ autoApproved: boolean; balance: number }>('/checkins', {
        taskId: t.id,
        note: note.trim() || undefined,
        proofImageUrl: proofUrl || undefined,
      });
      if (r.autoApproved) {
        celebrate(true);
        toast(`⚡ 日常小任务免审核通过！「${t.name}」+${t.points} 分已秒入账（余额 ${r.balance} 分）`, 'success');
      } else {
        celebrate();
        toast(`🔍 高分任务「${t.name}」已提交给父母待办审核，通过后 +${t.points} 分入账！`, 'info');
      }
      setNote('');
      setProofUrl('');
      setSelectedTaskId(null);
      refresh();
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const review = async (item: CheckinItem, action: 'approve' | 'reject') => {
    setBusy(true);
    try {
      await api.post(`/checkins/${item.id}/review`, { action });
      if (action === 'approve') {
        celebrate(true);
        toast(`✅ 已审核通过「${item.task_name}」，+${item.points} 分已入账并通知小明！`, 'success');
      } else {
        toast(`💬 已退回「${item.task_name}」并发送鼓励提示`, 'info');
      }
      refresh();
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <SectionTitle
        icon={roleMode === 'child' ? <Zap className="text-amber-500" /> : <ShieldCheck className="text-emerald-600" />}
        title={roleMode === 'child' ? '孩子自主任务打卡（分级智能审核）' : '高分任务打卡待办审核'}
        extra={
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
            ⚡ ≤{threshold} 分免审秒入账 · 🔍 &gt;{threshold} 分需父母审核
          </span>
        }
      />

      {roleMode === 'child' && (
        <div className="mb-5 space-y-3 rounded-3xl border border-sky-100 bg-sky-50/50 p-4">
          <div className="text-xs font-bold text-slate-600">点击选择你刚刚完成的任务：</div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {(tasks.data || []).map((t) => {
              const isAuto = t.points <= threshold;
              const picked = selectedTaskId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTaskId(t.id)}
                  className={`flex items-center gap-2.5 rounded-2xl border-2 p-2.5 text-left transition ${
                    picked ? 'border-sky-500 bg-white shadow' : 'border-transparent bg-white/80 hover:border-sky-200'
                  }`}
                >
                  <span className="text-2xl">{t.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold text-slate-800">{t.name}</div>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-amber-600">+{t.points}分</span>
                      <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${isAuto ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                        {isAuto ? '⚡免审' : '🔍需审核'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              className="input flex-1 text-sm"
              maxLength={120}
              placeholder="写一句完成情况汇报（如：书桌收得干干净净，作业全部检查完啦！）"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <label className="btn cursor-pointer bg-white border border-sky-200 text-sky-700 hover:bg-sky-50">
              <Camera className="h-4 w-4" /> {uploading ? '上传中…' : proofUrl ? '重拍凭证' : '拍照凭证'}
              <input type="file" accept="image/*" capture="environment" className="hidden" disabled={uploading} onChange={onPickPhoto} />
            </label>
            <button disabled={busy || uploading || !selectedTaskId} onClick={submitCheckin} className="btn bg-gradient-to-r from-sky-500 to-emerald-500 text-white shadow">
              <Send className="h-4 w-4" /> 提交打卡
            </button>
          </div>
          {proofUrl && (
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-white p-2">
              <img src={proofUrl} alt="打卡凭证预览" className="h-14 w-14 rounded-xl object-cover" />
              <div className="flex-1 text-xs text-emerald-700 font-bold">✅ 实拍凭证已上传至 Supabase 云存储，提交后父母可直接查看大图审核</div>
              <button type="button" onClick={() => setProofUrl('')} className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500"><X className="h-4 w-4" /></button>
            </div>
          )}
        </div>
      )}

      {roleMode === 'parent' && (
        <div className="mb-4">
          {pendingItems.length === 0 ? (
            <Empty text="太棒了，当前没有待审核的高分打卡 🎉（≤6 分日常任务已自动免审入账）" />
          ) : (
            <div className="space-y-2.5">
              {pendingItems.map((it) => (
                <div key={it.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-amber-300 bg-amber-50/70 p-3.5">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{it.task_icon || CATEGORY_META[it.category]?.icon || '⭐'}</span>
                    <div>
                      <div className="flex items-center gap-2 font-bold text-slate-800">
                        {it.task_name}
                        <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-extrabold text-white">+{it.points} 分</span>
                      </div>
                      <div className="text-xs text-slate-600">汇报：“{it.note}” · {timeAgo(it.created_at)}</div>
                      {it.proof_image_url && (
                        <a href={it.proof_image_url} target="_blank" rel="noreferrer" className="mt-1.5 inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-white p-1 pr-2.5 text-[11px] font-bold text-sky-700 hover:bg-sky-50">
                          <img src={it.proof_image_url} alt="作业凭证" className="h-10 w-10 rounded-lg object-cover" />
                          点击查看实拍凭证照片 ↗
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button disabled={busy} onClick={() => review(it, 'approve')} className="btn bg-emerald-500 px-3.5 py-1.5 text-xs text-white shadow hover:bg-emerald-600">
                      <CheckCircle2 className="h-4 w-4" /> 通过入账
                    </button>
                    <button disabled={busy} onClick={() => review(it, 'reject')} className="btn bg-slate-200 px-3 py-1.5 text-xs text-slate-700 hover:bg-rose-100 hover:text-rose-700">
                      <XCircle className="h-4 w-4" /> 鼓励退回
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 最近打卡记录 */}
      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {items.length === 0 ? (
          roleMode === 'child' ? <Empty text="还没有自主打卡记录，快试试提交今天第一个任务吧！" /> : null
        ) : (
          items.slice(0, 10).map((it) => (
            <div key={it.id} className="flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-2 text-xs">
              {it.proof_image_url ? (
                <a href={it.proof_image_url} target="_blank" rel="noreferrer" title="查看实拍凭证">
                  <img src={it.proof_image_url} alt="凭证" className="h-10 w-10 rounded-xl object-cover border border-slate-200" />
                </a>
              ) : (
                <span className="text-xl">{it.task_icon || '⭐'}</span>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold text-slate-800">
                  {it.task_name} <span className="text-amber-600">+{it.points}分</span>
                </div>
                <div className="truncate text-slate-400">{it.note} · {timeAgo(it.created_at)}</div>
              </div>
              {it.status === 'auto_approved' && <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-700">⚡ 免审入账</span>}
              {it.status === 'approved' && <span className="rounded-full bg-sky-100 px-2 py-0.5 font-bold text-sky-700">✅ 审核通过</span>}
              {it.status === 'pending' && <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-700"><Clock className="h-3 w-3" />待父母审核</span>}
              {it.status === 'rejected' && <span className="rounded-full bg-rose-100 px-2 py-0.5 font-bold text-rose-700">💬 已鼓励退回</span>}
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
