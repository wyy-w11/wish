import { mockStore } from './mockStore';
import {
  AuditLog,
  ChatMessage,
  ChatRoom,
  Compare,
  Family,
  FriendRequest,
  FriendStat,
  Gift,
  Kpi,
  PointLog,
  Post,
  Quota,
  Redemption,
  Role,
  SettingItem,
  Summary,
  Task,
  TrendPoint,
  User,
} from './types';

const BASE_URL = 'https://starwish-bank.onrender.com/api';

let currentUserId = 0;
let onlineMode = true;

export function setCurrentUserId(id: number) { currentUserId = id; }
export function getCurrentUserId(): number { return currentUserId; }
export function isOnlineMode(): boolean { return onlineMode; }
export function resetOnlineCheck() { onlineMode = true; }

export function toMpImage(url?: string): string {
  if (!url) return '';
  if (url.indexOf('/gifts/') === 0) return '/images' + url;
  return url;
}

function wxRequest<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, data?: Record<string, unknown>): Promise<T> {
  return new Promise((resolve, reject) => {
    const header: Record<string, string> = { 'Content-Type': 'application/json' };
    if (currentUserId) header['x-user-id'] = String(currentUserId);
    wx.request({
      url: `${BASE_URL}${path}`,
      method,
      data,
      timeout: 15000,
      header,
      success(res) {
        const body = (res.data || {}) as Record<string, unknown>;
        if (res.statusCode >= 200 && res.statusCode < 300) {
          onlineMode = true;
          resolve(res.data as T);
        } else {
          const msg = typeof body.error === 'string' ? body.error : `请求失败 (${res.statusCode})`;
          reject(new Error(msg));
        }
      },
      fail() {
        onlineMode = false;
        reject(new Error('NETWORK_OFFLINE'));
      },
    });
  });
}

async function withFallback<T>(remote: () => Promise<T>, local: () => T): Promise<T> {
  if (!onlineMode) return local();
  try {
    return await remote();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg === 'NETWORK_OFFLINE') return local();
    throw err;
  }
}

export const api = {
  checkHealth: () =>
    wxRequest<{ ok: boolean }>('GET', '/health').then(() => { onlineMode = true; return true; }).catch(() => { onlineMode = false; return false; }),

  login: (account: string, password: string) =>
    withFallback<User>(() => wxRequest<User>('POST', '/auth/login', { account, password }), () => mockStore.login(account, password)),

  register: (username: string, name: string, password: string, role: Role) =>
    withFallback<User>(() => wxRequest<User>('POST', '/auth/register', { username, name, password, role }), () => mockStore.register(username, name, password, role)),

  getMe: () =>
    withFallback<{ user: User; family: Family | null; pendingFriends: number }>(() => wxRequest('GET', '/auth/me'), () => mockStore.getMe(currentUserId)),

  setSeniorMode: (enabled: boolean) =>
    withFallback<User>(() => wxRequest<User>('PUT', '/users/me/senior-mode', { enabled }), () => mockStore.setSeniorMode(currentUserId, enabled)),

  getFamily: () =>
    withFallback<{ family: Family | null; members: User[] }>(() => wxRequest('GET', '/family/current'), () => mockStore.getFamily(currentUserId)),

  createFamily: (name: string, relation: string) =>
    withFallback<{ family: Family; user: User; members: User[] }>(() => wxRequest('POST', '/family/create', { name, relation }), () => mockStore.createFamily(currentUserId, name, relation)),

  joinFamily: (inviteCode: string, relation: string) =>
    withFallback<{ family: Family; user: User; members: User[] }>(() => wxRequest('POST', '/family/join', { inviteCode, relation }), () => mockStore.joinFamily(currentUserId, inviteCode, relation)),

  setFamilyAdmin: (memberId: number, isAdmin: boolean) =>
    withFallback<{ member: User; members: User[] }>(() => wxRequest('PUT', `/family/members/${memberId}/admin`, { isAdmin }), () => mockStore.setFamilyAdmin(currentUserId, memberId, isAdmin)),

  getFriendRequests: () =>
    withFallback<{ incoming: FriendRequest[]; outgoing: FriendRequest[]; friends: User[] }>(() => wxRequest('GET', '/friends/requests'), () => mockStore.getFriendRequests(currentUserId)),

  sendFriendRequest: (targetUidCode: string, message: string) =>
    withFallback<{ id: number; status: string }>(() => wxRequest('POST', '/friends/request', { targetUidCode, message }), () => mockStore.sendFriendRequest(currentUserId, targetUidCode, message)),

  respondFriendRequest: (reqId: number, action: 'accept' | 'reject') =>
    withFallback<{ ok: boolean; status: string }>(() => wxRequest('POST', `/friends/requests/${reqId}/respond`, { action }), () => mockStore.respondFriendRequest(currentUserId, reqId, action)),

  getChatContacts: () =>
    withFallback<{ familyMembers: User[]; friends: User[] }>(() => wxRequest('GET', '/chat/contacts'), () => mockStore.getChatContacts(currentUserId)),

  getChatRooms: () =>
    withFallback<ChatRoom[]>(() => wxRequest<ChatRoom[]>('GET', '/chat/rooms'), () => mockStore.getChatRooms(currentUserId)),

  openDirect: (targetUserId: number) =>
    withFallback<{ id: number }>(() => wxRequest('POST', '/chat/direct', { targetUserId }), () => mockStore.openDirect(currentUserId, targetUserId)),

  createGroup: (name: string, type: 'family' | 'friends', memberIds: number[]) =>
    withFallback<{ id: number }>(() => wxRequest('POST', '/chat/groups', { name, type, memberIds }), () => mockStore.createGroup(currentUserId, name, type, memberIds)),

  getRoomMessages: (roomId: number) =>
    withFallback<ChatMessage[]>(() => wxRequest<ChatMessage[]>('GET', `/chat/rooms/${roomId}/messages`), () => mockStore.getRoomMessages(roomId)),

  sendRoomMessage: (roomId: number, content: string) =>
    withFallback<ChatMessage>(() => wxRequest<ChatMessage>('POST', `/chat/rooms/${roomId}/messages`, { content }), () => mockStore.sendRoomMessage(currentUserId, roomId, content)),

  getSummary: () =>
    withFallback<Summary>(() => wxRequest<Summary>('GET', '/child/summary'), () => mockStore.getSummary()),

  getTasks: (all = false) =>
    withFallback<Task[]>(() => wxRequest<Task[]>('GET', all ? '/tasks?all=1' : '/tasks'), () => (all ? mockStore.tasks : mockStore.tasks.filter(t => t.active === 1))),

  getGifts: (all = false) =>
    withFallback<Gift[]>(() => wxRequest<Gift[]>('GET', all ? '/gifts?all=1' : '/gifts'), () => mockStore.getGifts(all)),

  getLogs: (limit = 50, type = '') =>
    withFallback<PointLog[]>(() => wxRequest<PointLog[]>('GET', `/logs?limit=${limit}${type ? `&type=${type}` : ''}`), () => (type ? mockStore.logs.filter(l => l.type === type) : mockStore.logs).slice(0, limit)),

  getTrend: (days = 14) =>
    withFallback<TrendPoint[]>(() => wxRequest<TrendPoint[]>('GET', `/stats/trend?days=${days}`), () => mockStore.trend.slice(-days)),

  getPosts: () =>
    withFallback<Post[]>(() => wxRequest<Post[]>('GET', '/posts'), () => mockStore.getPosts(currentUserId)),

  createPost: (content: string, emoji: string, category: string) =>
    withFallback<Post>(() => wxRequest<Post>('POST', '/posts', { content, emoji, category }), () => mockStore.createPost(currentUserId, content, emoji, category)),

  toggleLike: (postId: number) =>
    withFallback<Post>(() => wxRequest<Post>('POST', `/posts/${postId}/like`, {}), () => mockStore.toggleLike(currentUserId, postId)),

  addComment: (postId: number, content: string) =>
    withFallback<Post>(() => wxRequest<Post>('POST', `/posts/${postId}/comments`, { content }), () => mockStore.addComment(currentUserId, postId, content)),

  giveBonus: (postId: number, points: number, comment: string) =>
    withFallback<Record<string, unknown>>(() => wxRequest('POST', `/posts/${postId}/bonus`, { points, comment }), () => mockStore.giveBonus(currentUserId, postId, points, comment)),

  getQuota: () =>
    withFallback<Quota>(() => wxRequest<Quota>('GET', '/grandparent/quota'), () => mockStore.getQuota()),

  scoreTask: (taskId: number, points: number, comment: string) =>
    withFallback<Record<string, unknown>>(() => wxRequest('POST', '/scores', { taskId, points, comment }), () => mockStore.scoreTask(currentUserId, taskId, points, comment)),

  getRedemptions: () =>
    withFallback<Redemption[]>(() => wxRequest<Redemption[]>('GET', '/redemptions'), () => mockStore.redemptions),

  redeemGift: (giftId: number) =>
    withFallback<Redemption>(() => wxRequest<Redemption>('POST', '/redemptions', { giftId }), () => mockStore.redeemGift(currentUserId, giftId)),

  fulfillRedemption: (id: number) =>
    withFallback<Redemption>(() => wxRequest<Redemption>('POST', `/redemptions/${id}/fulfill`, {}), () => mockStore.fulfillRedemption(currentUserId, id)),

  getLeaderboard: () =>
    withFallback<FriendStat[]>(() => wxRequest<FriendStat[]>('GET', '/friends/leaderboard'), () => mockStore.getLeaderboard()),

  getCompare: (friendId: number) =>
    withFallback<Compare>(() => wxRequest<Compare>('GET', `/friends/compare/${friendId}`), () => mockStore.getCompare(friendId)),

  getKpi: () =>
    withFallback<Kpi>(() => wxRequest<Kpi>('GET', '/admin/kpi'), () => mockStore.getKpi()),

  getSettings: () =>
    withFallback<SettingItem[]>(() => wxRequest<SettingItem[]>('GET', '/settings'), () => mockStore.getSettings()),

  updateSettings: (payload: Record<string, string | number>) =>
    withFallback<SettingItem[]>(() => wxRequest<SettingItem[]>('PUT', '/settings', payload), () => mockStore.updateSettings(currentUserId, payload)),

  addTask: (data: Partial<Task>) =>
    withFallback<Task>(() => wxRequest<Task>('POST', '/tasks', data as Record<string, unknown>), () => mockStore.addTask(currentUserId, data)),

  updateTask: (id: number, data: Partial<Task>) =>
    withFallback<Task>(() => wxRequest<Task>('PUT', `/tasks/${id}`, data as Record<string, unknown>), () => mockStore.toggleTask(currentUserId, id) as Task),

  addGift: (data: Partial<Gift>) =>
    withFallback<Gift>(() => wxRequest<Gift>('POST', '/gifts', data as Record<string, unknown>), () => mockStore.addGift(currentUserId, data)),

  updateGift: (id: number, data: Partial<Gift>) =>
    withFallback<Record<string, unknown>>(() => wxRequest('PUT', `/gifts/${id}`, data as Record<string, unknown>), () => mockStore.setTopWish(currentUserId, id)),

  getAudit: (role = '', limit = 60) =>
    withFallback<AuditLog[]>(() => wxRequest<AuditLog[]>('GET', `/audit?limit=${limit}${role ? `&role=${role}` : ''}`), () => (role ? mockStore.auditLogs.filter(a => a.actor_role === role) : mockStore.auditLogs).slice(0, limit)),
};
