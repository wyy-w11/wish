import { useEffect, useState } from 'react';
import { Crown, Home, MessageCircle, Plus, Send, ShieldCheck, UserPlus, Users, Check, X } from 'lucide-react';
import { api } from '../api';
import type { ChatMessage, ChatRoom, Family, FriendRequest, User } from '../types';
import { Modal } from './common';

// ================= 1. 家庭创建、绑定关系与管理员设置弹窗 =================
export function FamilyModal({
  open,
  user,
  onClose,
  onUpdated,
  toast,
}: {
  open: boolean;
  user: User;
  onClose: () => void;
  onUpdated: (u?: User) => void;
  toast: (t: string, k?: 'success' | 'error' | 'info') => void;
}) {
  const [family, setFamily] = useState<Family | null>(null);
  const [members, setMembers] = useState<User[]>([]);
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [famName, setFamName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [relation, setRelation] = useState(user.relation || '');
  const [templates, setTemplates] = useState<{ id: string; name: string; desc: string; taskCount: number; giftCount: number; autoApproveThreshold: number }[]>([]);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const r = await api.get<{ family: Family | null; members: User[] }>('/family/current');
      setFamily(r.family);
      setMembers(r.members);
      const tpls = await api.get<typeof templates>('/family/templates');
      setTemplates(tpls);
    } catch { /* ignore */ }
  };

  const applyTemplate = async (templateId: string, tplName: string) => {
    if (!confirm(`确定为当前家庭一键导入「${tplName}」的专属任务、心愿礼物与亲子协力模板吗？`)) return;
    setBusy(true);
    try {
      const r = await api.post<{ message: string }>('/family/apply-template', { templateId });
      toast(r.message, 'success');
      onUpdated();
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (open) load();
  }, [open, user.id]);

  const isAdmin = user.role === 'admin' || Number(user.is_family_admin) === 1;

  const createFamily = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ family: Family; user: User; members: User[] }>('/family/create', {
        name: famName || `${user.name}的星愿家`,
        relation: relation || '家长(创建者)',
      });
      setFamily(r.family);
      setMembers(r.members);
      toast(`家庭「${r.family.name}」创建成功！你已成为默认管理员`, 'success');
      onUpdated(r.user);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const joinFamily = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ family: Family; user: User; members: User[] }>('/family/join', {
        inviteCode: inviteCode.trim(),
        relation: relation || '家庭成员',
      });
      setFamily(r.family);
      setMembers(r.members);
      toast(`已成功加入家庭「${r.family.name}」并绑定关系！`, 'success');
      onUpdated(r.user);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleAdmin = async (m: User) => {
    try {
      const next = Number(m.is_family_admin) !== 1;
      const r = await api.put<{ members: User[] }>(`/family/members/${m.id}/admin`, { isAdmin: next });
      setMembers(r.members);
      toast(`${next ? '已设置' : '已取消'} ${m.name} 为家庭管理员`, 'success');
      onUpdated();
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="🏡 家庭管理与成员关系绑定" wide>
      {family ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-sky-50 to-amber-50 p-4 border border-sky-100">
            <div>
              <div className="text-lg font-extrabold text-slate-800">{family.name}</div>
              <div className="mt-1 text-xs text-slate-500">邀请家人注册后输入下方 6 位邀请码即可绑定关系</div>
            </div>
            <div className="rounded-xl bg-white px-4 py-2 text-center shadow-sm border border-amber-200">
              <div className="text-[11px] text-slate-400">家庭邀请码</div>
              <div className="font-mono text-xl font-black tracking-widest text-amber-600">{family.invite_code}</div>
            </div>
          </div>

          <div>
            <div className="mb-2 text-sm font-bold text-slate-700">已绑定家庭成员（{members.length} 人）</div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {members.map((m) => {
                const mAdmin = m.role === 'admin' || Number(m.is_family_admin) === 1;
                return (
                  <div key={m.id} className="flex items-center justify-between rounded-2xl bg-slate-50 p-3">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{m.avatar}</span>
                      <div>
                        <div className="flex items-center gap-2 font-bold text-slate-800">
                          {m.name}
                          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs text-sky-700">{m.relation || m.role}</span>
                          {mAdmin && <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700"><Crown className="h-3 w-3" />管理员</span>}
                        </div>
                        <div className="text-xs text-slate-400">6位ID：{m.uid_code} · 账号：{m.username}</div>
                      </div>
                    </div>
                    {isAdmin && m.role !== 'admin' && (
                      <button
                        onClick={() => toggleAdmin(m)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${mAdmin ? 'bg-slate-200 text-slate-700 hover:bg-rose-100 hover:text-rose-600' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
                      >
                        {mAdmin ? '取消管理员' : '设为管理员'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {isAdmin && templates.length > 0 && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-2.5">
              <div>
                <div className="text-sm font-extrabold text-emerald-900">🎒 新家庭冷启动：按年龄段一键导入任务与礼物模板</div>
                <div className="text-[11px] text-emerald-700">导入后仅写入当前家庭（独立隔离），避免新家庭点进来一片空白！</div>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                {templates.map((t) => (
                  <div key={t.id} className="flex flex-col justify-between rounded-xl border border-emerald-200/80 bg-white p-2.5">
                    <div>
                      <div className="text-xs font-extrabold text-slate-800">{t.name}</div>
                      <div className="mt-1 text-[11px] text-slate-500">{t.desc}</div>
                      <div className="mt-1.5 text-[10px] font-bold text-emerald-700">
                        含 {t.taskCount} 项任务 · {t.giftCount} 个心愿 · ≤{t.autoApproveThreshold}分免审
                      </div>
                    </div>
                    <button
                      disabled={busy}
                      onClick={() => applyTemplate(t.id, t.name)}
                      className="mt-2.5 w-full rounded-xl bg-emerald-600 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      一键导入模板
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-800">
            你尚未绑定家庭。可以**创建新家庭**（默认成为家庭管理员），或输入邀请码**加入已有家庭**。
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setMode('create')} className={`rounded-2xl py-2.5 text-sm font-bold ${mode === 'create' ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
              <Home className="mr-1 inline h-4 w-4" />创建新家庭
            </button>
            <button onClick={() => setMode('join')} className={`rounded-2xl py-2.5 text-sm font-bold ${mode === 'join' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
              <ShieldCheck className="mr-1 inline h-4 w-4" />加入已有家庭
            </button>
          </div>
          {mode === 'create' ? (
            <div className="space-y-3">
              <input className="input" placeholder="家庭名称（如：小明的温馨星愿家）" value={famName} onChange={(e) => setFamName(e.target.value)} />
              <input className="input" placeholder="你在家中的称谓（如：爸爸、妈妈、爷爷）" value={relation} onChange={(e) => setRelation(e.target.value)} />
              <button disabled={busy} onClick={createFamily} className="btn w-full bg-sky-600 py-3 text-white">创建家庭并成为默认管理员</button>
            </div>
          ) : (
            <div className="space-y-3">
              <input className="input" placeholder="请输入 6 位家庭邀请码（如 886620）或家人的 6 位 ID" value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} />
              <input className="input" placeholder="绑定关系称谓（如：妈妈、奶奶、孩子）" value={relation} onChange={(e) => setRelation(e.target.value)} />
              <button disabled={busy} onClick={joinFamily} className="btn w-full bg-emerald-600 py-3 text-white">验证并加入家庭</button>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

// ================= 2. 孩子 6 位 ID 加好友与审批弹窗 =================
export function FriendRequestModal({
  open,
  user,
  onClose,
  onChanged,
  toast,
}: {
  open: boolean;
  user: User;
  onClose: () => void;
  onChanged: () => void;
  toast: (t: string, k?: 'success' | 'error' | 'info') => void;
}) {
  const [incoming, setIncoming] = useState<FriendRequest[]>([]);
  const [outgoing, setOutgoing] = useState<FriendRequest[]>([]);
  const [friends, setFriends] = useState<User[]>([]);
  const [targetCode, setTargetCode] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    try {
      const r = await api.get<{ incoming: FriendRequest[]; outgoing: FriendRequest[]; friends: User[] }>('/friends/requests');
      setIncoming(r.incoming);
      setOutgoing(r.outgoing);
      setFriends(r.friends);
    } catch { /* ignore */ }
  };

  useEffect(() => {
    if (open) load();
  }, [open, user.id]);

  const sendReq = async () => {
    try {
      await api.post('/friends/request', { targetUidCode: targetCode.trim(), message: msg.trim() });
      toast('好友申请已发送，等待对方同意！', 'success');
      setTargetCode('');
      setMsg('');
      load();
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  const respond = async (id: number, action: 'accept' | 'reject') => {
    try {
      await api.post(`/friends/requests/${id}/respond`, { action });
      toast(action === 'accept' ? '已同意好友申请，现在可以私聊和 PK 啦！' : '已拒绝该好友申请', action === 'accept' ? 'success' : 'info');
      load();
      onChanged();
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="🤝 好友中心（6位ID加好友）" wide>
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-2xl bg-violet-50 p-3 border border-violet-100">
          <div className="text-sm text-violet-900">我的专属 6 位数 ID（发给小伙伴就能加你）：</div>
          <div className="font-mono text-xl font-black tracking-widest text-violet-700">{user.uid_code}</div>
        </div>

        {(user.role === 'child' || user.role === 'friend') && (
          <div className="rounded-2xl border border-slate-200 p-3 space-y-2">
            <div className="text-sm font-bold text-slate-700"><UserPlus className="mr-1 inline h-4 w-4 text-violet-600" />通过对方 6 位数 ID 添加好友</div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input className="input sm:w-44 font-mono" maxLength={6} placeholder="输入对方6位ID" value={targetCode} onChange={(e) => setTargetCode(e.target.value)} />
              <input className="input flex-1" placeholder="验证留言（如：一起打卡换乐高！）" value={msg} onChange={(e) => setMsg(e.target.value)} />
              <button onClick={sendReq} className="btn bg-violet-600 px-4 text-white shrink-0">发送申请</button>
            </div>
          </div>
        )}

        <div>
          <div className="mb-2 text-sm font-bold text-slate-700">收到的好友申请（{incoming.length}）</div>
          {incoming.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-3 text-center text-xs text-slate-400">暂无待处理的好友申请</div>
          ) : (
            <div className="space-y-2">
              {incoming.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-2xl bg-amber-50 p-3 border border-amber-200">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{r.avatar}</span>
                    <div>
                      <div className="text-sm font-bold">{r.name} <span className="font-mono text-xs text-slate-500">(ID: {r.uid_code})</span></div>
                      <div className="text-xs text-slate-600">{r.message}</div>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => respond(r.id, 'accept')} className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"><Check className="mr-0.5 inline h-3.5 w-3.5" />同意</button>
                    <button onClick={() => respond(r.id, 'reject')} className="rounded-xl bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-rose-100 hover:text-rose-600"><X className="mr-0.5 inline h-3.5 w-3.5" />拒绝</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 text-sm font-bold text-slate-700">已结成好友（{friends.length}）</div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {friends.length === 0 ? <div className="text-xs text-slate-400">还没有好友，快去输入 6 位 ID 申请吧</div> : friends.map((f) => (
                <div key={f.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
                  <span>{f.avatar} <b>{f.name}</b></span>
                  <span className="font-mono text-xs text-slate-400">ID: {f.uid_code}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1.5 text-sm font-bold text-slate-700">我发出的申请（{outgoing.length}）</div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {outgoing.length === 0 ? <div className="text-xs text-slate-400">暂无发出记录</div> : outgoing.map((o) => (
                <div key={o.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                  <span>{o.avatar} {o.name} ({o.uid_code})</span>
                  <span className={`font-bold ${o.status === 'accepted' ? 'text-emerald-600' : o.status === 'rejected' ? 'text-rose-500' : 'text-amber-600'}`}>
                    {o.status === 'accepted' ? '已同意' : o.status === 'rejected' ? '已拒绝' : '待对方同意'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

// ================= 3. 成员私聊 + 互动消息 + 家庭/伙伴群聊弹窗 =================
export function ChatModal({
  open,
  user,
  onClose,
  toast,
}: {
  open: boolean;
  user: User;
  onClose: () => void;
  toast: (t: string, k?: 'success' | 'error' | 'info') => void;
}) {
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [contacts, setContacts] = useState<{ familyMembers: User[]; friends: User[] }>({ familyMembers: [], friends: [] });
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupType, setGroupType] = useState<'family' | 'friends'>('family');
  const [pickedIds, setPickedIds] = useState<number[]>([]);

  const loadRooms = async () => {
    try {
      const [rs, cs] = await Promise.all([
        api.get<ChatRoom[]>('/chat/rooms'),
        api.get<{ familyMembers: User[]; friends: User[] }>('/chat/contacts'),
      ]);
      setRooms(rs);
      setContacts(cs);
      if (rs.length && (!activeId || !rs.some((x) => x.id === activeId))) {
        setActiveId(rs[0].id);
      }
    } catch { /* ignore */ }
  };

  const loadMessages = async (rid: number) => {
    try {
      const ms = await api.get<ChatMessage[]>(`/chat/rooms/${rid}/messages`);
      setMessages(ms);
    } catch { /* ignore */ }
  };

  useEffect(() => {
    if (open) loadRooms();
  }, [open, user.id]);

  useEffect(() => {
    if (open && activeId) loadMessages(activeId);
  }, [open, activeId]);

  const sendText = async () => {
    if (!activeId || !text.trim()) return;
    try {
      await api.post(`/chat/rooms/${activeId}/messages`, { content: text.trim() });
      setText('');
      loadMessages(activeId);
      loadRooms();
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  const openDirect = async (targetId: number) => {
    try {
      const r = await api.post<{ id: number }>('/chat/direct', { targetUserId: targetId });
      await loadRooms();
      setActiveId(r.id);
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  const createGroup = async () => {
    if (!groupName.trim() || pickedIds.length === 0) {
      toast('请填写群名并至少选择 1 位成员', 'error');
      return;
    }
    try {
      const r = await api.post<{ id: number }>('/chat/groups', { name: groupName.trim(), type: groupType, memberIds: pickedIds });
      setCreatingGroup(false);
      setGroupName('');
      setPickedIds([]);
      await loadRooms();
      setActiveId(r.id);
      toast('群聊创建成功！', 'success');
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  const activeRoom = rooms.find((r) => r.id === activeId) || null;
  const allPeers = [...contacts.familyMembers, ...contacts.friends].filter((v, i, a) => a.findIndex((x) => x.id === v.id) === i);

  return (
    <Modal open={open} onClose={onClose} title="💬 家庭与伙伴消息中心（私聊 / 群聊 / 奖励互动）" wide>
      <div className="grid gap-3 md:grid-cols-3" style={{ minHeight: '420px' }}>
        {/* 左侧会话列表 + 联系人发起私聊/建群 */}
        <div className="flex flex-col gap-2 border-r border-slate-100 pr-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">会话列表（{rooms.length}）</span>
            <button onClick={() => setCreatingGroup(!creatingGroup)} className="rounded-lg bg-sky-50 px-2 py-1 text-xs font-bold text-sky-700 hover:bg-sky-100">
              <Plus className="mr-0.5 inline h-3 w-3" />建群
            </button>
          </div>

          {creatingGroup && (
            <div className="rounded-xl bg-slate-50 p-2.5 space-y-2 border border-sky-200">
              <input className="input py-1.5 text-xs" placeholder="群聊名称" value={groupName} onChange={(e) => setGroupName(e.target.value)} />
              <div className="flex gap-1 text-xs">
                <button onClick={() => setGroupType('family')} className={`flex-1 rounded-lg py-1 font-bold ${groupType === 'family' ? 'bg-sky-600 text-white' : 'bg-white text-slate-600'}`}>🏡 家庭群</button>
                <button onClick={() => setGroupType('friends')} className={`flex-1 rounded-lg py-1 font-bold ${groupType === 'friends' ? 'bg-violet-600 text-white' : 'bg-white text-slate-600'}`}>🚀 伙伴群</button>
              </div>
              <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                {allPeers.map((p) => {
                  const sel = pickedIds.includes(p.id);
                  return (
                    <button key={p.id} onClick={() => setPickedIds(sel ? pickedIds.filter((x) => x !== p.id) : [...pickedIds, p.id])}
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${sel ? 'bg-sky-600 text-white' : 'bg-white text-slate-600 border'}`}>
                      {p.avatar} {p.name}
                    </button>
                  );
                })}
              </div>
              <button onClick={createGroup} className="btn w-full bg-sky-600 py-1.5 text-xs text-white">确认创建群聊</button>
            </div>
          )}

          <div className="flex-1 space-y-1 overflow-y-auto max-h-60">
            {rooms.map((r) => (
              <button key={r.id} onClick={() => setActiveId(r.id)}
                className={`w-full rounded-xl p-2 text-left transition ${activeId === r.id ? 'bg-sky-50 ring-2 ring-sky-400' : 'hover:bg-slate-50'}`}>
                <div className="flex items-center gap-2">
                  <span className="text-xl">{r.displayAvatar}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold text-slate-800">{r.displayName}</div>
                    <div className="truncate text-[11px] text-slate-400">{r.lastMessage ? r.lastMessage.content : '暂无消息'}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="border-t border-slate-100 pt-2">
            <div className="mb-1 text-[11px] font-bold text-slate-400"><Users className="mr-1 inline h-3 w-3" />快速发起私聊</div>
            <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
              {allPeers.map((p) => (
                <button key={p.id} onClick={() => openDirect(p.id)} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] hover:bg-sky-100 hover:text-sky-700">
                  {p.avatar} {p.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 右侧消息流与发送框 */}
        <div className="flex flex-col md:col-span-2">
          {activeRoom ? (
            <>
              <div className="mb-2 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                <div className="font-bold text-sm text-slate-800">{activeRoom.displayAvatar} {activeRoom.displayName}</div>
                <span className="text-xs text-slate-400">{activeRoom.type === 'direct' ? '一对一私聊' : `群成员 ${activeRoom.members.length} 人`}</span>
              </div>
              <div className="flex-1 space-y-2.5 overflow-y-auto rounded-2xl bg-slate-50/70 p-3 max-h-80">
                {messages.map((m) => {
                  const mine = m.sender_id === user.id;
                  const isCard = ['score', 'bonus', 'redeem', 'fulfill'].includes(m.msg_type);
                  if (m.msg_type === 'system') {
                    return <div key={m.id} className="text-center text-[11px] text-slate-400">— {m.content} —</div>;
                  }
                  return (
                    <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                      <div className="mb-0.5 text-[11px] text-slate-400">{m.sender_avatar} {m.sender_name} · {m.created_at.slice(5, 16)}</div>
                      {isCard ? (
                        <div className={`max-w-[85%] rounded-2xl border-2 p-2.5 text-xs shadow-sm ${
                          m.msg_type === 'fulfill' ? 'border-emerald-300 bg-emerald-50 text-emerald-900' :
                          m.msg_type === 'bonus' ? 'border-orange-300 bg-orange-50 text-orange-900' :
                          m.msg_type === 'redeem' ? 'border-amber-300 bg-amber-50 text-amber-900' :
                          'border-sky-300 bg-sky-50 text-sky-900'
                        }`}>
                          <div className="font-extrabold">
                            {m.msg_type === 'score' ? '⭐ 表现打分通知' : m.msg_type === 'bonus' ? '🌟 爷爷奶奶宠爱加分' : m.msg_type === 'redeem' ? '🎁 心愿兑换申请' : '🎉 奖励发放确认'}
                          </div>
                          <div className="mt-1">{m.content}</div>
                        </div>
                      ) : (
                        <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${mine ? 'bg-sky-600 text-white' : 'bg-white text-slate-800 shadow-sm'}`}>
                          {m.content}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex gap-2">
                <input className="input flex-1" placeholder="输入消息内容..." value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendText()} />
                <button onClick={sendText} className="btn bg-sky-600 px-4 text-white"><Send className="h-4 w-4" />发送</button>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center text-slate-400">
              <MessageCircle className="mb-2 h-10 w-10 opacity-40" />
              <div className="text-sm">点击左侧会话或成员头像开始聊天</div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
