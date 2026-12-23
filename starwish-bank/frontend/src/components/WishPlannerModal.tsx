import { useState } from 'react';
import { Sparkles, Check } from 'lucide-react';
import { api } from '../api';
import type { Gift } from '../types';
import { Modal, celebrate, useApp } from './common';

const FOCUS_OPTIONS = [
  { key: '学习习惯', label: '提高学习成绩', icon: '📚', desc: '作业、阅读、练字、背古诗' },
  { key: '家务劳动', label: '帮家里做家务', icon: '🧹', desc: '整理房间、洗碗、倒垃圾' },
  { key: '运动健康', label: '运动健康打卡', icon: '⚽', desc: '跳绳、跑步、户外锻炼' },
  { key: '早睡早起', label: '养成好作息', icon: '🌙', desc: '按时睡觉、自己早起' },
  { key: '家庭互动', label: '家庭亲子互动', icon: '🤝', desc: '和爸妈爷爷奶奶协力挑战' },
];

export default function WishPlannerModal({
  open,
  onClose,
  gifts,
  balance,
  defaultGiftId,
}: {
  open: boolean;
  onClose: () => void;
  gifts: Gift[];
  balance: number;
  defaultGiftId?: number;
}) {
  const { toast, refresh } = useApp();
  const [giftId, setGiftId] = useState<number>(defaultGiftId || gifts[0]?.id || 1);
  const [areas, setAreas] = useState<string[]>(['学习习惯', '家务劳动', '家庭互动']);
  const [pace, setPace] = useState<'relaxed' | 'sprint'>('relaxed');
  const [motto, setMotto] = useState('');
  const [busy, setBusy] = useState(false);

  const selectedGift = gifts.find((g) => g.id === giftId) || gifts[0];
  const dailyTarget = pace === 'sprint' ? 30 : 18;
  const remaining = selectedGift ? Math.max(0, selectedGift.cost - balance) : 0;
  const estDays = remaining === 0 ? 0 : Math.max(1, Math.ceil(remaining / dailyTarget));

  const toggleArea = (k: string) => {
    setAreas((prev) => (prev.includes(k) ? (prev.length > 1 ? prev.filter((x) => x !== k) : prev) : [...prev, k]));
  };

  const submit = async () => {
    if (!selectedGift) return;
    setBusy(true);
    try {
      await api.post('/wish-plans', {
        giftId: selectedGift.id,
        focusAreas: areas,
        pace,
        motto: motto.trim() || undefined,
      });
      celebrate(true);
      toast(`🎯 专属心愿计划已生成！目标「${selectedGift.name}」，预计 ${estDays} 天达成！`, 'success');
      refresh();
      onClose();
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="🎯 定制我的专属心愿达成计划" wide>
      <div className="space-y-5">
        {/* 第 1 步：选目标心愿 */}
        <div>
          <div className="mb-2 text-sm font-extrabold text-slate-700">第 1 步：选择你想冲刺的目标心愿</div>
          <div className="grid max-h-48 grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-4">
            {gifts.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGiftId(g.id)}
                className={`rounded-2xl border-2 p-2.5 text-left transition ${giftId === g.id ? 'border-sky-500 bg-sky-50 shadow' : 'border-slate-100 bg-white hover:border-sky-200'}`}
              >
                <div className="text-2xl">{g.icon}</div>
                <div className="mt-1 truncate text-xs font-bold">{g.name}</div>
                <div className="text-xs font-extrabold text-amber-500">⭐ {g.cost} 分</div>
              </button>
            ))}
          </div>
        </div>

        {/* 第 2 步：选偏好攒分方式 */}
        <div>
          <div className="mb-2 text-sm font-extrabold text-slate-700">第 2 步：你最想通过哪些方式攒积分？（可多选）</div>
          <div className="grid gap-2 sm:grid-cols-2">
            {FOCUS_OPTIONS.map((o) => {
              const active = areas.includes(o.key);
              return (
                <button
                  key={o.key}
                  type="button"
                  onClick={() => toggleArea(o.key)}
                  className={`flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition ${active ? 'border-emerald-400 bg-emerald-50 shadow-sm' : 'border-slate-100 bg-white hover:border-slate-200'}`}
                >
                  <span className="text-2xl">{o.icon}</span>
                  <div className="flex-1">
                    <div className="text-sm font-bold">{o.label}</div>
                    <div className="text-[11px] text-slate-500">{o.desc}</div>
                  </div>
                  {active && <Check className="h-5 w-5 text-emerald-500" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* 第 3 步：每日节奏与宣言 */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-2 text-sm font-extrabold text-slate-700">第 3 步：选择每日努力节奏</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPace('relaxed')}
                className={`rounded-2xl border-2 p-3 text-left ${pace === 'relaxed' ? 'border-sky-500 bg-sky-50' : 'border-slate-100'}`}
              >
                <div className="font-bold">🌱 轻松模式</div>
                <div className="text-xs text-slate-500">每日约 18 分</div>
              </button>
              <button
                type="button"
                onClick={() => setPace('sprint')}
                className={`rounded-2xl border-2 p-3 text-left ${pace === 'sprint' ? 'border-amber-500 bg-amber-50' : 'border-slate-100'}`}
              >
                <div className="font-bold">🚀 冲刺模式</div>
                <div className="text-xs text-slate-500">每日约 30 分</div>
              </button>
            </div>
          </div>
          <div>
            <div className="mb-2 text-sm font-extrabold text-slate-700">写一句加油宣言（可选）</div>
            <input
              className="input"
              maxLength={60}
              placeholder="例如：每天认真写作业，早日拿下乐高！"
              value={motto}
              onChange={(e) => setMotto(e.target.value)}
            />
          </div>
        </div>

        {/* 智能预估结果条 */}
        {selectedGift && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-gradient-to-r from-sky-500 to-indigo-500 p-4 text-white">
            <div className="text-sm">
              <div className="font-bold">✨ 系统智能测算：{selectedGift.icon} {selectedGift.name}（还差 {remaining} 分）</div>
              <div className="mt-0.5 text-xs opacity-90">
                按每日 {dailyTarget} 分计算，预计 <b>{estDays === 0 ? '今天就能兑换' : `${estDays} 天即可圆梦`}</b>，将自动设为头号心愿！
              </div>
            </div>
            <button disabled={busy} onClick={submit} className="btn bg-white text-sky-700 shadow-lg hover:bg-amber-50">
              <Sparkles className="h-4 w-4" /> 生成专属计划
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
