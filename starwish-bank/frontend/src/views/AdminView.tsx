import { useState, type ReactNode } from 'react';
import { Camera, ClipboardList, Gift as GiftIcon, Settings2, ScrollText, Plus, Pencil, Trash2, Save, Wallet, Users, Clock, Activity } from 'lucide-react';
import { api, uploadImageFile } from '../api';
import type { AuditLog, Gift, Kpi, Setting, Task } from '../types';
import { CATEGORIES, CATEGORY_META, ROLE_LABEL } from '../theme';
import { Card, Empty, Loading, Modal, SectionTitle, useApi, useApp } from '../components/common';
import WishProposalPanel from '../components/WishProposalPanel';
import WishWarehousePanel from '../components/WishWarehousePanel';
import EconomyPanel from '../components/EconomyPanel';

type Tab = 'tasks' | 'gifts' | 'settings' | 'audit';
const TABS: { key: Tab; label: string; icon: ReactNode }[] = [
  { key: 'tasks', label: '任务与积分规则', icon: <ClipboardList className="h-4 w-4" /> },
  { key: 'gifts', label: '心愿礼物库', icon: <GiftIcon className="h-4 w-4" /> },
  { key: 'settings', label: '系统规则配置', icon: <Settings2 className="h-4 w-4" /> },
  { key: 'audit', label: '审计日志', icon: <ScrollText className="h-4 w-4" /> },
];
const AUDIT_TYPES: Record<string, string> = {
  points: '任务加分', bonus: '宠爱加分', redeem: '兑换/兑现', post: '发布动态', like: '点赞', comment: '评论',
  task: '任务管理', gift: '礼物管理', config: '规则配置', login: '登录',
};

export default function AdminView() {
  const kpi = useApi<Kpi>('/admin/kpi');
  const [tab, setTab] = useState<Tab>('tasks');
  const k = kpi.data;
  const cards = [
    { icon: <Wallet />, label: '小明可用 / 累计积分', value: k ? `${k.balance} / ${k.totalEarned}` : '-', sub: k ? `近 7 天新增 +${k.weekEarned}` : '', cls: 'from-blue-700 to-indigo-700' },
    { icon: <ClipboardList />, label: '启用任务规则', value: k ? `${k.activeTasks} 条` : '-', sub: k ? `共 ${k.totalTasks} 条规则` : '', cls: 'from-sky-700 to-blue-700' },
    { icon: <GiftIcon />, label: '心愿礼物 / 待兑现', value: k ? `${k.gifts} / ${k.pendingRedemptions}` : '-', sub: k ? `累计兑换 ${k.totalRedemptions} 次` : '', cls: 'from-indigo-700 to-violet-700' },
    { icon: <Activity />, label: '审计日志总数', value: k ? k.auditCount : '-', sub: k ? `今日操作 ${k.todayActions} 次 · 用户 ${k.users} 人` : '', cls: 'from-slate-700 to-slate-900' },
  ];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${c.cls} p-5 text-white shadow-lg`}>
            <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-white/10" />
            <div className="flex items-center gap-2 text-sm text-blue-100">{c.icon}{c.label}</div>
            <div className="mt-2 text-3xl font-extrabold tracking-tight">{c.value}</div>
            <div className="mt-1 text-xs text-blue-200">{c.sub}</div>
          </div>
        ))}
      </div>
      <EconomyPanel />
      <WishWarehousePanel mode="negotiationsOnly" />
      <WishProposalPanel />
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`btn ${tab === t.key ? 'bg-blue-800 text-white shadow' : 'bg-white text-slate-700 hover:bg-blue-50'}`}>{t.icon}{t.label}</button>
        ))}
      </div>
      {tab === 'tasks' && <TaskAdmin />}
      {tab === 'gifts' && <GiftAdmin />}
      {tab === 'settings' && <SettingsAdmin />}
      {tab === 'audit' && <AuditAdmin />}
    </div>
  );
}

// ---------- 任务管理 ----------
const emptyTask: Partial<Task> = { name: '', category: '学习习惯', points: 5, icon: '⭐', description: '', active: 1 };
function TaskAdmin() {
  const { toast, refresh } = useApp();
  const tasks = useApi<Task[]>('/tasks?all=1');
  const [edit, setEdit] = useState<Partial<Task> | null>(null);
  const save = async () => {
    if (!edit) return;
    try {
      if (edit.id) await api.put(`/tasks/${edit.id}`, edit); else await api.post('/tasks', edit);
      toast(edit.id ? '任务已更新' : '任务已新增', 'success');
      setEdit(null); refresh();
    } catch (e) { toast((e as Error).message, 'error'); }
  };
  const del = async (t: Task) => {
    if (!confirm(`确定删除任务「${t.name}」吗？`)) return;
    try { await api.del(`/tasks/${t.id}`); toast('任务已删除', 'success'); refresh(); } catch (e) { toast((e as Error).message, 'error'); }
  };
  return (
    <Card>
      <SectionTitle icon={<ClipboardList className="text-blue-700" />} title="任务与积分规则管理" extra={<button className="btn bg-blue-700 text-white" onClick={() => setEdit({ ...emptyTask })}><Plus className="h-4 w-4" />新增任务</button>} />
      {!tasks.data ? <Loading /> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b text-left text-slate-500"><th className="p-2">任务</th><th className="p-2">分类</th><th className="p-2">分值</th><th className="p-2">说明</th><th className="p-2">状态</th><th className="p-2 text-right">操作</th></tr></thead>
            <tbody>
              {tasks.data.map((t) => (
                <tr key={t.id} className="border-b border-slate-100 hover:bg-blue-50/40">
                  <td className="p-2 font-semibold">{t.icon} {t.name}</td>
                  <td className="p-2"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${CATEGORY_META[t.category]?.bg}`}>{t.category}</span></td>
                  <td className="p-2 font-bold text-blue-700">+{t.points}</td>
                  <td className="max-w-xs truncate p-2 text-slate-500">{t.description}</td>
                  <td className="p-2">{t.active ? <span className="text-emerald-600">● 启用</span> : <span className="text-slate-400">● 停用</span>}</td>
                  <td className="p-2 text-right">
                    <button className="rounded-lg p-1.5 text-blue-700 hover:bg-blue-100" onClick={() => setEdit({ ...t })}><Pencil className="h-4 w-4" /></button>
                    <button className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-100" onClick={() => del(t)}><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? '编辑任务' : '新增任务'}>
        {edit && (
          <div className="space-y-3">
            <div className="grid grid-cols-4 gap-2">
              <input className="input col-span-1 text-center text-xl" value={edit.icon} onChange={(e) => setEdit({ ...edit, icon: e.target.value })} />
              <input className="input col-span-3" placeholder="任务名称" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select className="input" value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
              <input className="input" type="number" min={1} max={100} value={edit.points} onChange={(e) => setEdit({ ...edit, points: Number(e.target.value) })} />
            </div>
            <textarea className="input" placeholder="任务说明" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked ? 1 : 0 })} />启用该任务</label>
            <button className="btn w-full bg-blue-700 text-white" onClick={save}><Save className="h-4 w-4" />保存</button>
          </div>
        )}
      </Modal>
    </Card>
  );
}

// ---------- 礼物管理 ----------
const emptyGift: Partial<Gift> = { name: '', type: 'toy', cost: 100, icon: '🎁', image_url: '', description: '', stock: 10, is_top_wish: 0, active: 1 };
function GiftAdmin() {
  const { toast, refresh } = useApp();
  const gifts = useApi<Gift[]>('/gifts?all=1');
  const [edit, setEdit] = useState<Partial<Gift> | null>(null);
  const [uploading, setUploading] = useState(false);
  const uploadGiftPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !edit) return;
    setUploading(true);
    try {
      const url = await uploadImageFile(file, 'gifts');
      setEdit({ ...edit, image_url: url });
      toast('📸 实物礼物照片已上传至云存储！', 'success');
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };
  const save = async () => {
    if (!edit) return;
    try {
      if (edit.id) await api.put(`/gifts/${edit.id}`, edit); else await api.post('/gifts', edit);
      toast(edit.id ? '礼物已更新' : '礼物已新增', 'success');
      setEdit(null); refresh();
    } catch (e) { toast((e as Error).message, 'error'); }
  };
  const del = async (g: Gift) => {
    if (!confirm(`确定删除礼物「${g.name}」吗？`)) return;
    try { await api.del(`/gifts/${g.id}`); toast('礼物已删除', 'success'); refresh(); } catch (e) { toast((e as Error).message, 'error'); }
  };
  return (
    <Card>
      <SectionTitle icon={<GiftIcon className="text-blue-700" />} title="心愿礼物库管理" extra={<button className="btn bg-blue-700 text-white" onClick={() => setEdit({ ...emptyGift })}><Plus className="h-4 w-4" />新增礼物</button>} />
      {!gifts.data ? <Loading /> : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {gifts.data.map((g) => (
            <div key={g.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between">
                <span className="text-4xl">{g.icon}</span>
                <div className="flex gap-1">
                  <button className="rounded-lg p-1.5 text-blue-700 hover:bg-blue-100" onClick={() => setEdit({ ...g })}><Pencil className="h-4 w-4" /></button>
                  <button className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-100" onClick={() => del(g)}><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              <div className="mt-2 font-bold">{g.name} {g.is_top_wish === 1 && <span className="text-xs text-amber-500">⭐头号心愿</span>}</div>
              <div className="text-xs text-slate-500">{g.type === 'toy' ? '实物玩具' : '愿望特权'} · 库存 {g.stock} · {g.active ? '上架' : '下架'}</div>
              <div className="mt-1 text-lg font-extrabold text-blue-700">{g.cost} 分</div>
            </div>
          ))}
        </div>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? '编辑礼物' : '新增礼物'}>
        {edit && (
          <div className="space-y-3">
            <div className="grid grid-cols-4 gap-2">
              <input className="input text-center text-xl" value={edit.icon} onChange={(e) => setEdit({ ...edit, icon: e.target.value })} />
              <input className="input col-span-3" placeholder="礼物名称" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select className="input" value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value as Gift['type'] })}><option value="toy">实物玩具</option><option value="privilege">愿望特权</option></select>
              <label className="text-xs text-slate-500">所需积分<input className="input" type="number" min={1} value={edit.cost} onChange={(e) => setEdit({ ...edit, cost: Number(e.target.value) })} /></label>
              <label className="text-xs text-slate-500">库存<input className="input" type="number" min={0} value={edit.stock} onChange={(e) => setEdit({ ...edit, stock: Number(e.target.value) })} /></label>
            </div>
            <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">实物照片（选填，支持手机拍照直传云端）</span>
                <label className="btn cursor-pointer bg-blue-600 px-3 py-1.5 text-xs text-white hover:bg-blue-700">
                  <Camera className="h-3.5 w-3.5" /> {uploading ? '上传中…' : '拍照/上传实物图'}
                  <input type="file" accept="image/*" capture="environment" className="hidden" disabled={uploading} onChange={uploadGiftPhoto} />
                </label>
              </div>
              <input className="input bg-white text-xs" placeholder="图片 URL（上传后自动填入，也可粘贴网络图）" value={edit.image_url || ''} onChange={(e) => setEdit({ ...edit, image_url: e.target.value })} />
              {edit.image_url && <img src={edit.image_url} alt="礼物预览" className="h-24 w-full rounded-xl object-cover border border-slate-200" />}
            </div>
            <textarea className="input" placeholder="礼物描述" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" checked={!!edit.is_top_wish} onChange={(e) => setEdit({ ...edit, is_top_wish: e.target.checked ? 1 : 0 })} />设为头号心愿</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={!!edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked ? 1 : 0 })} />上架</label>
            </div>
            <button className="btn w-full bg-blue-700 text-white" onClick={save}><Save className="h-4 w-4" />保存</button>
          </div>
        )}
      </Modal>
    </Card>
  );
}

// ---------- 系统规则 ----------
function SettingsAdmin() {
  const { toast, refresh } = useApp();
  const settings = useApi<Setting[]>('/settings');
  const [form, setForm] = useState<Record<string, string>>({});
  const val = (k: string) => form[k] ?? settings.data?.find((s) => s.key === k)?.value ?? '';
  const save = async () => {
    try {
      await api.put('/settings', {
        grandparent_daily_bonus_limit: Number(val('grandparent_daily_bonus_limit')),
        parent_max_task_points: Number(val('parent_max_task_points')),
        auto_approve_threshold: Number(val('auto_approve_threshold') || 6),
        family_name: val('family_name'),
      });
      toast('系统规则已保存，立即生效', 'success');
      setForm({}); refresh();
    } catch (e) { toast((e as Error).message, 'error'); }
  };
  if (!settings.data) return <Loading />;
  return (
    <Card>
      <SectionTitle icon={<Settings2 className="text-blue-700" />} title="系统规则配置" />
      <div className="grid gap-4 md:grid-cols-3">
        {settings.data.map((s) => (
          <div key={s.key} className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4">
            <div className="text-sm font-semibold text-slate-700">{s.label}</div>
            <input className="input mt-2 text-lg font-bold" type={s.key === 'family_name' ? 'text' : 'number'} value={val(s.key)} onChange={(e) => setForm({ ...form, [s.key]: e.target.value })} />
            <div className="mt-1 text-xs text-slate-400">键：{s.key} · 更新于 {s.updated_at}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-3 rounded-2xl bg-amber-50 p-3 text-sm text-amber-700">
        <Clock className="h-4 w-4" />“爷爷奶奶每日额外加分上限”由后端严格校验，修改后当天立即生效。
      </div>
      <button className="btn mt-4 bg-blue-700 text-white" onClick={save}><Save className="h-4 w-4" />保存配置</button>
    </Card>
  );
}

// ---------- 审计日志 ----------
function AuditAdmin() {
  const [role, setRole] = useState('');
  const [type, setType] = useState('');
  const q = new URLSearchParams({ ...(role && { role }), ...(type && { type }), limit: '300' }).toString();
  const logs = useApi<AuditLog[]>(`/audit?${q}`, [q]);
  return (
    <Card>
      <SectionTitle icon={<ScrollText className="text-blue-700" />} title="全量积分与操作审计日志" extra={
        <div className="flex gap-2">
          <select className="input w-36 py-1.5 text-sm" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">全部角色</option>
            {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select className="input w-36 py-1.5 text-sm" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">全部类型</option>
            {Object.entries(AUDIT_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>} />
      {!logs.data ? <Loading /> : logs.data.length === 0 ? <Empty text="没有符合条件的日志" /> : (
        <div className="max-h-[520px] overflow-auto scrollbar-thin">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-white"><tr className="border-b text-left text-slate-500"><th className="p-2">时间</th><th className="p-2">操作人</th><th className="p-2">角色</th><th className="p-2">类型</th><th className="p-2">操作内容</th><th className="p-2">备注</th></tr></thead>
            <tbody>
              {logs.data.map((l) => (
                <tr key={l.id} className="border-b border-slate-100 hover:bg-blue-50/40">
                  <td className="whitespace-nowrap p-2 font-mono text-xs text-slate-500">{l.created_at}</td>
                  <td className="whitespace-nowrap p-2 font-semibold">{l.actor_name}</td>
                  <td className="p-2"><span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{ROLE_LABEL[l.actor_role]}</span></td>
                  <td className="p-2"><span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-800">{AUDIT_TYPES[l.type] || l.type}</span></td>
                  <td className="p-2">{l.action}</td>
                  <td className="max-w-[200px] truncate p-2 text-slate-400">{l.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="p-2 text-center text-xs text-slate-400"><Users className="mr-1 inline h-3 w-3" />共 {logs.data.length} 条</div>
        </div>
      )}
    </Card>
  );
}
