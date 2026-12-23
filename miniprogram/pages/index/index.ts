import { api, isOnlineMode, resetOnlineCheck, setCurrentUserId, toMpImage } from '../../utils/api';
import {
  AuditLog,
  CategoryTotal,
  ChatMessage,
  ChatRoom,
  Compare,
  Family,
  FriendRequest,
  FriendStat,
  Gift,
  Kpi,
  Post,
  Quota,
  Redemption,
  Role,
  SettingItem,
  Summary,
  Task,
  TrendPoint,
  User,
} from '../../utils/types';

const ROLE_META: Record<Role, { label: string; navColor: string }> = {
  child: { label: '孩子视角', navColor: '#0284c7' },
  parent: { label: '父母视角', navColor: '#059669' },
  grandparent: { label: '长辈视角', navColor: '#ea580c' },
  friend: { label: '伙伴视角', navColor: '#7c3aed' },
  admin: { label: '管理后台', navColor: '#1e293b' },
};

const REGISTER_ROLES: { role: Role; icon: string; label: string; desc: string }[] = [
  { role: 'child', icon: '👦', label: '孩子', desc: '攒分换礼物，6位ID加好友' },
  { role: 'parent', icon: '👩', label: '父母', desc: '打分评价与心愿发奖审核' },
  { role: 'grandparent', icon: '👵', label: '爷爷奶奶', desc: '自动开老年模式，大字加分' },
  { role: 'friend', icon: '👧', label: '小伙伴', desc: '好友排行 PK 与伙伴群聊' },
];

const TASK_CATEGORIES = ['学习习惯', '家务劳动', '运动健康', '早睡早起'];
const PARENT_QUICK_COMMENTS = ['独立完成真棒！', '今天特别专注！', '主动帮忙太懂事啦！', '坚持就是胜利！'];
const GRANDPARENT_QUICK_COMMENTS = ['乖孙真棒，奶奶给你包饺子！', '爷爷看了真高兴，继续加油！', '又进步啦，真是好孩子！', '注意休息，别累着眼睛哦！'];
const FRIEND_QUICK_COMMENTS = ['太厉害了，向你学习！', '一起冲刺下一枚勋章！', '加油加油，明天继续 PK！'];
const STORAGE_UID = 'starwish_mp_uid';

Page({
  data: {
    loading: true,
    online: true,
    authed: false,
    currentUser: null as User | null,
    activeRole: 'child' as Role,
    activeRoleLabel: '孩子视角',
    isSenior: false,
    isFamilyAdmin: false,
    adminViewMode: false,
    pendingFriends: 0,

    // Auth screen (no user list exposed!)
    authTab: 'login' as 'login' | 'register',
    authAccount: '',
    authName: '',
    authPassword: '',
    authRole: 'child' as Role,
    registerRoles: REGISTER_ROLES,

    // Core data
    summary: null as Summary | null,
    gifts: [] as Gift[],
    filteredGifts: [] as Gift[],
    giftFilter: 'all' as 'all' | 'toy' | 'privilege' | 'affordable',
    tasks: [] as Task[],
    allTasks: [] as Task[],
    allGifts: [] as Gift[],
    filteredTasks: [] as Task[],
    redemptions: [] as Redemption[],
    pendingRedemptions: [] as Redemption[],
    fulfilledRedemptions: [] as Redemption[],
    posts: [] as Post[],
    trend: [] as TrendPoint[],
    categories: [] as CategoryTotal[],
    quota: { limit: 10, used: 2, remaining: 8, pct: 80 } as Quota,
    leaderboard: [] as FriendStat[],
    topThree: [] as FriendStat[],
    otherFriends: [] as FriendStat[],
    selectedFriendId: 7,
    compare: null as Compare | null,
    kpi: null as Kpi | null,
    settings: [] as SettingItem[],
    auditLogs: [] as AuditLog[],
    auditRoleFilter: '',

    // Child interactions
    postContent: '',
    postCategoryIdx: 0,
    taskCategories: TASK_CATEGORIES,
    redeemModalVisible: false,
    selectedGift: null as Gift | null,
    redeemShort: 0,

    // Parent interactions
    parentCategory: '学习习惯',
    selectedTaskId: 1,
    selectedTaskName: '按时完成家庭作业',
    scoreValue: 10,
    scoreComment: '',
    parentQuickComments: PARENT_QUICK_COMMENTS,
    parentMaxPoints: 30,

    // Grandparent interactions
    gpQuickComments: GRANDPARENT_QUICK_COMMENTS,
    bonusModalVisible: false,
    bonusPostId: 0,
    bonusComment: '',

    // Friend interactions
    friendQuickComments: FRIEND_QUICK_COMMENTS,

    // Admin interactions
    adminTab: 'tasks' as 'tasks' | 'gifts' | 'settings' | 'audit',
    newTaskName: '',
    newTaskCategoryIdx: 0,
    newTaskPoints: '10',
    newGiftName: '',
    newGiftType: 'toy' as 'toy' | 'privilege',
    newGiftCost: '150',
    settingBonusLimit: '10',
    settingParentMax: '30',

    // Family modal
    familyModalVisible: false,
    family: null as Family | null,
    familyMembers: [] as User[],
    familyMode: 'create' as 'create' | 'join',
    famNameInput: '',
    famInviteInput: '',
    famRelationInput: '',

    // Friend request modal (6-digit ID)
    friendModalVisible: false,
    incomingReqs: [] as FriendRequest[],
    outgoingReqs: [] as FriendRequest[],
    acceptedFriends: [] as User[],
    addFriendCode: '',
    addFriendMsg: '',

    // Chat modal (direct + family/friends group)
    chatModalVisible: false,
    chatRooms: [] as ChatRoom[],
    activeRoomId: 0,
    activeRoomName: '',
    activeRoomType: 'direct',
    chatMessages: [] as ChatMessage[],
    chatInput: '',
    chatPeers: [] as User[],
    groupCreateOpen: false,
    groupNameInput: '',
    groupTypeInput: 'family' as 'family' | 'friends',
    groupPickedMap: {} as Record<number, boolean>,
  },

  onLoad() {
    this.bootstrap();
  },

  onPullDownRefresh() {
    if (this.data.authed) {
      this.refreshAll().finally(() => wx.stopPullDownRefresh());
    } else {
      wx.stopPullDownRefresh();
    }
  },

  async bootstrap() {
    this.setData({ loading: true });
    await api.checkHealth();
    const saved = Number(wx.getStorageSync(STORAGE_UID) || 0);
    if (saved) {
      setCurrentUserId(saved);
      try {
        const me = await api.getMe();
        this.applyUser(me.user, me.pendingFriends);
        await this.refreshAll();
      } catch (_e) {
        wx.removeStorageSync(STORAGE_UID);
        setCurrentUserId(0);
        this.setData({ authed: false, currentUser: null });
      }
    }
    this.setData({ online: isOnlineMode(), loading: false });
  },

  applyUser(u: User, pendingFriends = 0) {
    const isAdmin = u.role === 'admin' || Number(u.is_family_admin) === 1;
    const effRole: Role = this.data.adminViewMode && isAdmin ? 'admin' : u.role;
    this.setData({
      authed: true,
      currentUser: u,
      activeRole: effRole,
      activeRoleLabel: ROLE_META[effRole].label,
      isSenior: Number(u.senior_mode) === 1,
      isFamilyAdmin: isAdmin,
      pendingFriends,
    });
    this.updateNavColor(effRole);
  },

  updateNavColor(role: Role) {
    const meta = ROLE_META[role];
    if (!meta) return;
    wx.setNavigationBarColor({
      frontColor: '#ffffff',
      backgroundColor: meta.navColor,
      animation: { duration: 220, timingFunc: 'easeIn' },
    });
  },

  // ===== 独立登录 / 注册（不展示任何系统账号列表） =====
  onAuthTab(e: WechatMiniprogram.BaseEvent) {
    this.setData({ authTab: e.currentTarget.dataset.tab as 'login' | 'register' });
  },
  onAuthAccount(e: WechatMiniprogram.Input) { this.setData({ authAccount: e.detail.value }); },
  onAuthName(e: WechatMiniprogram.Input) { this.setData({ authName: e.detail.value }); },
  onAuthPassword(e: WechatMiniprogram.Input) { this.setData({ authPassword: e.detail.value }); },
  onAuthRole(e: WechatMiniprogram.BaseEvent) { this.setData({ authRole: e.currentTarget.dataset.role as Role }); },

  async onSubmitLogin() {
    if (!this.data.authAccount.trim() || !this.data.authPassword) {
      wx.showToast({ title: '请输入账号/6位ID和密码', icon: 'none' });
      return;
    }
    try {
      const u = await api.login(this.data.authAccount.trim(), this.data.authPassword);
      setCurrentUserId(u.id);
      wx.setStorageSync(STORAGE_UID, u.id);
      this.setData({ adminViewMode: u.role === 'admin', authPassword: '' });
      const me = await api.getMe();
      this.applyUser(me.user, me.pendingFriends);
      wx.showToast({ title: `欢迎，${u.name}`, icon: 'success' });
      await this.refreshAll();
    } catch (err) {
      wx.showToast({ title: err instanceof Error ? err.message : '登录失败', icon: 'none' });
    }
  },

  async onSubmitRegister() {
    if (!this.data.authAccount.trim() || this.data.authPassword.length < 4) {
      wx.showToast({ title: '请填写账号及至少 4 位密码', icon: 'none' });
      return;
    }
    try {
      const u = await api.register(this.data.authAccount.trim(), this.data.authName.trim() || this.data.authAccount.trim(), this.data.authPassword, this.data.authRole);
      setCurrentUserId(u.id);
      wx.setStorageSync(STORAGE_UID, u.id);
      this.setData({ adminViewMode: false, authPassword: '' });
      this.applyUser(u, 0);
      wx.showToast({ title: `注册成功！6位ID: ${u.uid_code}`, icon: 'none', duration: 2600 });
      await this.refreshAll();
      if (!u.family_id && u.role !== 'friend') {
        this.onOpenFamily();
      }
    } catch (err) {
      wx.showToast({ title: err instanceof Error ? err.message : '注册失败', icon: 'none' });
    }
  },

  onLogout() {
    wx.removeStorageSync(STORAGE_UID);
    setCurrentUserId(0);
    this.setData({
      authed: false,
      currentUser: null,
      adminViewMode: false,
      authAccount: '',
      authPassword: '',
      authTab: 'login',
    });
    this.updateNavColor('child');
  },

  // ===== 老年模式开关 & 家庭管理员后台切换 =====
  async onToggleSeniorMode() {
    if (!this.data.currentUser) return;
    try {
      const next = !this.data.isSenior;
      const updated = await api.setSeniorMode(next);
      this.applyUser(updated, this.data.pendingFriends);
      wx.showToast({ title: next ? '已开启老年大字模式' : '已关闭老年模式', icon: 'success' });
    } catch (err) {
      wx.showToast({ title: err instanceof Error ? err.message : '切换失败', icon: 'none' });
    }
  },

  onToggleAdminView() {
    if (!this.data.currentUser || !this.data.isFamilyAdmin) return;
    const next = !this.data.adminViewMode;
    this.setData({ adminViewMode: next });
    const effRole: Role = next ? 'admin' : this.data.currentUser.role;
    this.setData({ activeRole: effRole, activeRoleLabel: ROLE_META[effRole].label });
    this.updateNavColor(effRole);
  },

  async refreshAll() {
    try {
      const res = await Promise.all([
        api.getSummary(), api.getGifts(false), api.getTasks(false), api.getRedemptions(),
        api.getPosts(), api.getTrend(7), api.getQuota(), api.getLeaderboard(),
        api.getKpi(), api.getSettings(), api.getTasks(true), api.getGifts(true), api.getAudit(this.data.auditRoleFilter, 40),
      ]);
      const summary = res[0];
      const rawGifts = res[1];
      const tasks = res[2];
      const redemptions = res[3];
      const posts = res[4];
      const trend = res[5];
      const quota = res[6];
      const leaderboard = res[7];
      const kpi = res[8];
      const settings = res[9];
      const allTasks = res[10];
      const rawAllGifts = res[11];
      const auditLogs = res[12];

      const gifts = rawGifts.map(g => ({ ...g, mpImage: toMpImage(g.image_url) }));
      const allGifts = rawAllGifts.map(g => ({ ...g, mpImage: toMpImage(g.image_url) }));

      if (summary.topWish) {
        summary.topWish.short = Math.max(0, summary.topWish.cost - summary.balance);
        summary.topWish.mpImage = toMpImage(summary.topWish.image_url);
      }
      summary.badges = summary.badges.map(b => ({ ...b, pct: Math.min(100, Math.round((b.value / Math.max(1, b.target)) * 100)) }));

      const totalCatPts = summary.categories.reduce((acc, c) => acc + c.points, 0) || 1;
      const categories = summary.categories.map(c => ({ ...c, pct: Math.round((c.points / totalCatPts) * 100) }));

      const maxEarned = trend.reduce((m, t) => Math.max(m, t.earned), 10);
      const trendWithPct = trend.map(t => ({ ...t, barPct: Math.max(8, Math.round((t.earned / maxEarned) * 100)) }));
      const quotaPct = quota.limit > 0 ? Math.min(100, Math.round((quota.remaining / quota.limit) * 100)) : 0;

      const otherFriends = leaderboard.filter(f => !f.isChild);
      let selFriendId = this.data.selectedFriendId;
      if (!otherFriends.some(f => f.user_id === selFriendId) && otherFriends.length > 0) {
        selFriendId = otherFriends[0].user_id;
      }
      let compare: Compare | null = null;
      if (otherFriends.length > 0 && selFriendId) {
        const rawCmp = await api.getCompare(selFriendId);
        rawCmp.dims = rawCmp.dims.map(d => {
          const m = Math.max(1, d.me, d.friend);
          return { ...d, mePct: Math.round((d.me / m) * 100), friendPct: Math.round((d.friend / m) * 100) };
        });
        compare = rawCmp;
      }

      const bonusSet = settings.find(s => s.key === 'grandparent_daily_bonus_limit');
      const maxSet = settings.find(s => s.key === 'parent_max_task_points');
      const filteredTasks = tasks.filter(t => t.category === this.data.parentCategory);
      let selTaskId = this.data.selectedTaskId;
      let selTaskName = this.data.selectedTaskName;
      let scoreVal = this.data.scoreValue;
      if (!filteredTasks.some(t => t.id === selTaskId) && filteredTasks.length > 0) {
        selTaskId = filteredTasks[0].id; selTaskName = filteredTasks[0].name; scoreVal = filteredTasks[0].points;
      }

      this.setData({
        online: isOnlineMode(), summary, gifts, filteredGifts: this.computeFilteredGifts(gifts, this.data.giftFilter),
        tasks, allTasks, allGifts, filteredTasks, selectedTaskId: selTaskId, selectedTaskName: selTaskName, scoreValue: scoreVal,
        redemptions, pendingRedemptions: redemptions.filter(r => r.status === 'pending'), fulfilledRedemptions: redemptions.filter(r => r.status === 'fulfilled'),
        posts, trend: trendWithPct, categories, quota: { ...quota, pct: quotaPct }, leaderboard, topThree: leaderboard.slice(0, 3),
        otherFriends, selectedFriendId: selFriendId, compare, kpi, settings, auditLogs,
        settingBonusLimit: bonusSet ? bonusSet.value : '10', settingParentMax: maxSet ? maxSet.value : '30',
        parentMaxPoints: maxSet ? Number(maxSet.value) || 30 : 30,
      });
    } catch (err) {
      wx.showToast({ title: err instanceof Error ? err.message : '数据加载失败', icon: 'none' });
    }
  },

  computeFilteredGifts(gifts: Gift[], filter: 'all' | 'toy' | 'privilege' | 'affordable'): Gift[] {
    if (filter === 'toy') return gifts.filter(g => g.type === 'toy');
    if (filter === 'privilege') return gifts.filter(g => g.type === 'privilege');
    if (filter === 'affordable') return gifts.filter(g => g.affordable);
    return gifts;
  },

  async onReconnect() {
    wx.showLoading({ title: '检测后端...' });
    resetOnlineCheck();
    const ok = await api.checkHealth();
    wx.hideLoading();
    this.setData({ online: ok });
    wx.showToast({ title: ok ? '已连接本地后端' : '当前为本地演示模式', icon: 'none' });
    if (ok && this.data.authed) await this.refreshAll();
  },

  onGoLogs() { wx.navigateTo({ url: '/pages/logs/logs' }); },
  noop() { /* 阻止冒泡 */ },

  // ===== 家庭管理弹窗 =====
  async onOpenFamily() {
    this.setData({ familyModalVisible: true });
    try {
      const r = await api.getFamily();
      this.setData({ family: r.family, familyMembers: r.members });
    } catch (_e) { /* ignore */ }
  },
  onCloseFamily() { this.setData({ familyModalVisible: false }); },
  onFamilyMode(e: WechatMiniprogram.BaseEvent) { this.setData({ familyMode: e.currentTarget.dataset.mode as 'create' | 'join' }); },
  onFamNameInput(e: WechatMiniprogram.Input) { this.setData({ famNameInput: e.detail.value }); },
  onFamInviteInput(e: WechatMiniprogram.Input) { this.setData({ famInviteInput: e.detail.value }); },
  onFamRelationInput(e: WechatMiniprogram.Input) { this.setData({ famRelationInput: e.detail.value }); },

  async onCreateFamily() {
    try {
      const r = await api.createFamily(this.data.famNameInput.trim() || '我的星愿家', this.data.famRelationInput.trim() || '创建者');
      this.setData({ family: r.family, familyMembers: r.members });
      this.applyUser(r.user, this.data.pendingFriends);
      wx.showToast({ title: '家庭创建成功！你已成为管理员', icon: 'none' });
    } catch (err) {
      wx.showToast({ title: err instanceof Error ? err.message : '创建失败', icon: 'none' });
    }
  },

  async onJoinFamily() {
    try {
      const r = await api.joinFamily(this.data.famInviteInput.trim(), this.data.famRelationInput.trim() || '家庭成员');
      this.setData({ family: r.family, familyMembers: r.members });
      this.applyUser(r.user, this.data.pendingFriends);
      wx.showToast({ title: `已加入「${r.family.name}」`, icon: 'success' });
    } catch (err) {
      wx.showToast({ title: err instanceof Error ? err.message : '加入失败', icon: 'none' });
    }
  },

  async onToggleMemberAdmin(e: WechatMiniprogram.BaseEvent) {
    const id = Number(e.currentTarget.dataset.id);
    const cur = Number(e.currentTarget.dataset.admin) === 1;
    try {
      const r = await api.setFamilyAdmin(id, !cur);
      this.setData({ familyMembers: r.members });
      wx.showToast({ title: !cur ? '已设为家庭管理员' : '已取消管理员', icon: 'success' });
    } catch (err) {
      wx.showToast({ title: err instanceof Error ? err.message : '操作失败', icon: 'none' });
    }
  },

  // ===== 6 位 ID 加好友与审批弹窗 =====
  async onOpenFriendModal() {
    this.setData({ friendModalVisible: true });
    await this.loadFriendRequests();
  },
  onCloseFriendModal() { this.setData({ friendModalVisible: false }); },
  async loadFriendRequests() {
    try {
      const r = await api.getFriendRequests();
      this.setData({ incomingReqs: r.incoming, outgoingReqs: r.outgoing, acceptedFriends: r.friends, pendingFriends: r.incoming.length });
    } catch (_e) { /* ignore */ }
  },
  onAddFriendCode(e: WechatMiniprogram.Input) { this.setData({ addFriendCode: e.detail.value }); },
  onAddFriendMsg(e: WechatMiniprogram.Input) { this.setData({ addFriendMsg: e.detail.value }); },

  async onSendFriendReq() {
    try {
      await api.sendFriendRequest(this.data.addFriendCode.trim(), this.data.addFriendMsg.trim());
      this.setData({ addFriendCode: '', addFriendMsg: '' });
      wx.showToast({ title: '申请已发送，等对方同意', icon: 'success' });
      await this.loadFriendRequests();
    } catch (err) {
      wx.showToast({ title: err instanceof Error ? err.message : '发送失败', icon: 'none' });
    }
  },

  async onRespondFriend(e: WechatMiniprogram.BaseEvent) {
    const id = Number(e.currentTarget.dataset.id);
    const action = e.currentTarget.dataset.action as 'accept' | 'reject';
    try {
      await api.respondFriendRequest(id, action);
      wx.showToast({ title: action === 'accept' ? '已结成好友！' : '已拒绝申请', icon: 'success' });
      await this.loadFriendRequests();
      await this.refreshAll();
    } catch (err) {
      wx.showToast({ title: err instanceof Error ? err.message : '处理失败', icon: 'none' });
    }
  },

  // ===== 私聊与家庭/伙伴群聊弹窗 =====
  async onOpenChat() {
    this.setData({ chatModalVisible: true, groupCreateOpen: false });
    await this.loadChatRooms();
  },
  onCloseChat() { this.setData({ chatModalVisible: false }); },

  async loadChatRooms() {
    try {
      const chatRes = await Promise.all([api.getChatRooms(), api.getChatContacts()]);
      const rooms = chatRes[0];
      const contacts = chatRes[1];
      const peersMap: Record<number, User> = {};
      contacts.familyMembers.forEach(u => { peersMap[u.id] = u; });
      contacts.friends.forEach(u => { peersMap[u.id] = u; });
      const chatPeers = Object.keys(peersMap).map(k => peersMap[Number(k)]);
      let activeId = this.data.activeRoomId;
      if (!rooms.some(r => r.id === activeId) && rooms.length > 0) activeId = rooms[0].id;
      const active = rooms.find(r => r.id === activeId) || null;
      this.setData({
        chatRooms: rooms,
        chatPeers,
        activeRoomId: activeId,
        activeRoomName: active ? active.displayName : '',
        activeRoomType: active ? active.type : 'direct',
      });
      if (activeId) await this.loadChatMessages(activeId);
    } catch (_e) { /* ignore */ }
  },

  async loadChatMessages(roomId: number) {
    try {
      const msgs = await api.getRoomMessages(roomId);
      this.setData({ chatMessages: msgs });
    } catch (_e) { /* ignore */ }
  },

  async onSelectRoom(e: WechatMiniprogram.BaseEvent) {
    const id = Number(e.currentTarget.dataset.id);
    const r = this.data.chatRooms.find(x => x.id === id);
    this.setData({ activeRoomId: id, activeRoomName: r ? r.displayName : '', activeRoomType: r ? r.type : 'direct' });
    await this.loadChatMessages(id);
  },

  async onStartDirect(e: WechatMiniprogram.BaseEvent) {
    const uid = Number(e.currentTarget.dataset.id);
    try {
      const r = await api.openDirect(uid);
      this.setData({ activeRoomId: r.id });
      await this.loadChatRooms();
    } catch (err) {
      wx.showToast({ title: err instanceof Error ? err.message : '发起私聊失败', icon: 'none' });
    }
  },

  onChatInput(e: WechatMiniprogram.Input) { this.setData({ chatInput: e.detail.value }); },
  async onSendChat() {
    if (!this.data.activeRoomId || !this.data.chatInput.trim()) return;
    try {
      await api.sendRoomMessage(this.data.activeRoomId, this.data.chatInput.trim());
      this.setData({ chatInput: '' });
      await this.loadChatMessages(this.data.activeRoomId);
      await this.loadChatRooms();
    } catch (err) {
      wx.showToast({ title: err instanceof Error ? err.message : '发送失败', icon: 'none' });
    }
  },

  onToggleGroupCreate() { this.setData({ groupCreateOpen: !this.data.groupCreateOpen }); },
  onGroupNameInput(e: WechatMiniprogram.Input) { this.setData({ groupNameInput: e.detail.value }); },
  onGroupTypeTap(e: WechatMiniprogram.BaseEvent) { this.setData({ groupTypeInput: e.currentTarget.dataset.type as 'family' | 'friends' }); },
  onToggleGroupMember(e: WechatMiniprogram.BaseEvent) {
    const id = Number(e.currentTarget.dataset.id);
    const next = { ...this.data.groupPickedMap };
    next[id] = !next[id];
    this.setData({ groupPickedMap: next });
  },
  async onCreateGroup() {
    const ids = Object.keys(this.data.groupPickedMap).filter(k => this.data.groupPickedMap[Number(k)]).map(Number);
    if (!this.data.groupNameInput.trim() || ids.length === 0) {
      wx.showToast({ title: '请填群名并至少选 1 位成员', icon: 'none' });
      return;
    }
    try {
      const r = await api.createGroup(this.data.groupNameInput.trim(), this.data.groupTypeInput, ids);
      this.setData({ groupCreateOpen: false, groupNameInput: '', groupPickedMap: {}, activeRoomId: r.id });
      wx.showToast({ title: '群聊创建成功！', icon: 'success' });
      await this.loadChatRooms();
    } catch (err) {
      wx.showToast({ title: err instanceof Error ? err.message : '建群失败', icon: 'none' });
    }
  },

  // ===== 小明/父母/长辈/好友/管理员原有核心交互 =====
  onGiftFilter(e: WechatMiniprogram.BaseEvent) {
    const f = e.currentTarget.dataset.filter as 'all' | 'toy' | 'privilege' | 'affordable';
    this.setData({ giftFilter: f, filteredGifts: this.computeFilteredGifts(this.data.gifts, f) });
  },
  onOpenRedeem(e: WechatMiniprogram.BaseEvent) {
    const gift = this.data.gifts.find(g => g.id === Number(e.currentTarget.dataset.id)) || null;
    if (!gift) return;
    const bal = this.data.summary ? this.data.summary.balance : 0;
    this.setData({ selectedGift: gift, redeemShort: Math.max(0, gift.cost - bal), redeemModalVisible: true });
  },
  onCloseRedeem() { this.setData({ redeemModalVisible: false, selectedGift: null }); },
  async onConfirmRedeem() {
    if (!this.data.selectedGift) return;
    try {
      await api.redeemGift(this.data.selectedGift.id);
      this.setData({ redeemModalVisible: false, selectedGift: null });
      wx.showToast({ title: '🎉 兑换成功，已通知父母私聊！', icon: 'none', duration: 2200 });
      await this.refreshAll();
    } catch (err) { wx.showToast({ title: err instanceof Error ? err.message : '兑换失败', icon: 'none' }); }
  },
  onPostInput(e: WechatMiniprogram.Input) { this.setData({ postContent: e.detail.value }); },
  onPostCategoryChange(e: WechatMiniprogram.PickerChange) { this.setData({ postCategoryIdx: Number(e.detail.value) }); },
  async onSubmitPost() {
    if (!this.data.postContent.trim()) { wx.showToast({ title: '请先写下表现内容', icon: 'none' }); return; }
    try {
      await api.createPost(this.data.postContent.trim(), '🌟', TASK_CATEGORIES[this.data.postCategoryIdx] || '学习习惯');
      this.setData({ postContent: '' });
      wx.showToast({ title: '动态发布成功！', icon: 'success' });
      await this.refreshAll();
    } catch (err) { wx.showToast({ title: err instanceof Error ? err.message : '发布失败', icon: 'none' }); }
  },

  onParentCategoryTap(e: WechatMiniprogram.BaseEvent) {
    const cat = String(e.currentTarget.dataset.cat);
    const filtered = this.data.tasks.filter(t => t.category === cat);
    const first = filtered[0];
    this.setData({ parentCategory: cat, filteredTasks: filtered, selectedTaskId: first ? first.id : 0, selectedTaskName: first ? first.name : '', scoreValue: first ? first.points : 10 });
  },
  onSelectTask(e: WechatMiniprogram.BaseEvent) {
    const t = this.data.tasks.find(x => x.id === Number(e.currentTarget.dataset.id));
    if (t) this.setData({ selectedTaskId: t.id, selectedTaskName: t.name, scoreValue: t.points });
  },
  onScoreSliderChange(e: WechatMiniprogram.SliderChange) { this.setData({ scoreValue: Number(e.detail.value) }); },
  onScoreCommentInput(e: WechatMiniprogram.Input) { this.setData({ scoreComment: e.detail.value }); },
  onPickQuickComment(e: WechatMiniprogram.BaseEvent) { this.setData({ scoreComment: String(e.currentTarget.dataset.text) }); },
  async onSubmitScore() {
    try {
      await api.scoreTask(this.data.selectedTaskId, this.data.scoreValue, this.data.scoreComment);
      this.setData({ scoreComment: '' });
      wx.showToast({ title: `🎉 已打分 +${this.data.scoreValue} 分，已推私聊`, icon: 'none' });
      await this.refreshAll();
    } catch (err) { wx.showToast({ title: err instanceof Error ? err.message : '打分失败', icon: 'none' }); }
  },
  async onFulfill(e: WechatMiniprogram.BaseEvent) {
    try {
      await api.fulfillRedemption(Number(e.currentTarget.dataset.id));
      wx.showToast({ title: '已发奖并推送到私聊！', icon: 'success' });
      await this.refreshAll();
    } catch (err) { wx.showToast({ title: err instanceof Error ? err.message : '兑现失败', icon: 'none' }); }
  },

  async onToggleLike(e: WechatMiniprogram.BaseEvent) {
    try { await api.toggleLike(Number(e.currentTarget.dataset.id)); await this.refreshAll(); } catch (_e) { /* ignore */ }
  },
  async onQuickPostComment(e: WechatMiniprogram.BaseEvent) {
    try {
      await api.addComment(Number(e.currentTarget.dataset.id), String(e.currentTarget.dataset.text));
      wx.showToast({ title: '暖心评论已送达！', icon: 'success' });
      await this.refreshAll();
    } catch (err) { wx.showToast({ title: err instanceof Error ? err.message : '评论失败', icon: 'none' }); }
  },
  onOpenBonusModal(e: WechatMiniprogram.BaseEvent) {
    this.setData({ bonusModalVisible: true, bonusPostId: Number(e.currentTarget.dataset.id), bonusComment: '乖孙表现真棒，继续加油！' });
  },
  onCloseBonusModal() { this.setData({ bonusModalVisible: false }); },
  onBonusCommentInput(e: WechatMiniprogram.Input) { this.setData({ bonusComment: e.detail.value }); },
  async onGiveBonus(e: WechatMiniprogram.BaseEvent) {
    const pts = Number(e.currentTarget.dataset.points);
    try {
      await api.giveBonus(this.data.bonusPostId, pts, this.data.bonusComment);
      this.setData({ bonusModalVisible: false });
      wx.showToast({ title: `🌟 宠爱加分 +${pts} 分已推私聊`, icon: 'none' });
      await this.refreshAll();
    } catch (err) { wx.showToast({ title: err instanceof Error ? err.message : '加分失败', icon: 'none' }); }
  },

  async onSelectFriendPk(e: WechatMiniprogram.BaseEvent) {
    this.setData({ selectedFriendId: Number(e.currentTarget.dataset.id) });
    await this.refreshAll();
  },

  onAdminTab(e: WechatMiniprogram.BaseEvent) { this.setData({ adminTab: e.currentTarget.dataset.tab as 'tasks' | 'gifts' | 'settings' | 'audit' }); },
  onNewTaskName(e: WechatMiniprogram.Input) { this.setData({ newTaskName: e.detail.value }); },
  onNewTaskCat(e: WechatMiniprogram.PickerChange) { this.setData({ newTaskCategoryIdx: Number(e.detail.value) }); },
  onNewTaskPoints(e: WechatMiniprogram.Input) { this.setData({ newTaskPoints: e.detail.value }); },
  async onAddTask() {
    try {
      await api.addTask({ name: this.data.newTaskName.trim(), category: TASK_CATEGORIES[this.data.newTaskCategoryIdx], points: Number(this.data.newTaskPoints), icon: '⭐' });
      this.setData({ newTaskName: '', newTaskPoints: '10' });
      wx.showToast({ title: '任务已添加', icon: 'success' });
      await this.refreshAll();
    } catch (err) { wx.showToast({ title: err instanceof Error ? err.message : '添加失败', icon: 'none' }); }
  },
  async onToggleTaskActive(e: WechatMiniprogram.BaseEvent) {
    try {
      await api.updateTask(Number(e.currentTarget.dataset.id), { active: Number(e.currentTarget.dataset.active) === 1 ? 0 : 1 });
      await this.refreshAll();
    } catch (_e) { /* ignore */ }
  },
  onNewGiftName(e: WechatMiniprogram.Input) { this.setData({ newGiftName: e.detail.value }); },
  onNewGiftType(e: WechatMiniprogram.BaseEvent) { this.setData({ newGiftType: e.currentTarget.dataset.type as 'toy' | 'privilege' }); },
  onNewGiftCost(e: WechatMiniprogram.Input) { this.setData({ newGiftCost: e.detail.value }); },
  async onAddGift() {
    try {
      await api.addGift({ name: this.data.newGiftName.trim(), type: this.data.newGiftType, cost: Number(this.data.newGiftCost), stock: 5 });
      this.setData({ newGiftName: '', newGiftCost: '150' });
      wx.showToast({ title: '礼物已上架', icon: 'success' });
      await this.refreshAll();
    } catch (err) { wx.showToast({ title: err instanceof Error ? err.message : '添加失败', icon: 'none' }); }
  },
  async onSetTopWish(e: WechatMiniprogram.BaseEvent) {
    try { await api.updateGift(Number(e.currentTarget.dataset.id), { is_top_wish: 1 }); wx.showToast({ title: '已设为头号心愿', icon: 'success' }); await this.refreshAll(); } catch (_e) { /* ignore */ }
  },
  onSettingBonusInput(e: WechatMiniprogram.Input) { this.setData({ settingBonusLimit: e.detail.value }); },
  onSettingMaxInput(e: WechatMiniprogram.Input) { this.setData({ settingParentMax: e.detail.value }); },
  async onSaveSettings() {
    try {
      await api.updateSettings({ grandparent_daily_bonus_limit: Number(this.data.settingBonusLimit), parent_max_task_points: Number(this.data.settingParentMax) });
      wx.showToast({ title: '参数已热更新生效！', icon: 'success' });
      await this.refreshAll();
    } catch (err) { wx.showToast({ title: err instanceof Error ? err.message : '保存失败', icon: 'none' }); }
  },
  async onAuditRoleFilter(e: WechatMiniprogram.BaseEvent) {
    const role = String(e.currentTarget.dataset.role || '');
    this.setData({ auditRoleFilter: role, auditLogs: await api.getAudit(role, 40) });
  },
});
