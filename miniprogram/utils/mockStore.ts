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

function nowStr(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function dayLabel(daysAgo: number): { date: string; label: string } {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const pad = (n: number) => String(n).padStart(2, '0');
  const m = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  return { date: `${d.getFullYear()}-${m}-${day}`, label: `${m}/${day}` };
}

interface MockUser extends User {
  password: string;
}

interface MockFriendship {
  id: number;
  requester_id: number;
  addressee_id: number;
  status: 'pending' | 'accepted' | 'rejected';
  message: string;
  created_at: string;
}

interface MockRoom {
  id: number;
  type: 'direct' | 'family' | 'friends';
  name: string;
  family_id: number | null;
  creator_id: number | null;
  direct_key: string | null;
  memberIds: number[];
  messages: ChatMessage[];
}

class MockStore {
  families: Family[] = [
    { id: 1, name: '小明的温馨星愿家', invite_code: '886620', creator_id: 1, created_at: nowStr() },
  ];

  users: MockUser[] = [
    { id: 1, uid_code: '100001', username: 'admin', name: '爸爸（管理员）', role: 'admin', avatar: '🧑‍💼', password: '1234', bio: '星愿积分屋创建者', family_id: 1, relation: '爸爸(创建者)', is_family_admin: 1, senior_mode: 0 },
    { id: 2, uid_code: '100002', username: 'xiaoming', name: '小明', role: 'child', avatar: '👦', password: '1234', bio: '三年级小小探索家', family_id: 1, relation: '孩子', is_family_admin: 0, senior_mode: 0 },
    { id: 3, uid_code: '100003', username: 'mama', name: '妈妈', role: 'parent', avatar: '👩', password: '1234', bio: '温柔又严格的成长记录官', family_id: 1, relation: '妈妈', is_family_admin: 1, senior_mode: 0 },
    { id: 4, uid_code: '100004', username: 'baba', name: '爸爸', role: 'parent', avatar: '👨', password: '1234', bio: '陪玩陪学全能奶爸', family_id: 1, relation: '爸爸', is_family_admin: 0, senior_mode: 0 },
    { id: 5, uid_code: '100005', username: 'yeye', name: '爷爷', role: 'grandparent', avatar: '👴', password: '1234', bio: '最爱看孙子进步的爷爷', family_id: 1, relation: '爷爷', is_family_admin: 0, senior_mode: 1 },
    { id: 6, uid_code: '100006', username: 'nainai', name: '奶奶', role: 'grandparent', avatar: '👵', password: '1234', bio: '随时准备包饺子奖励的奶奶', family_id: 1, relation: '奶奶', is_family_admin: 0, senior_mode: 1 },
    { id: 7, uid_code: '100007', username: 'xiaohong', name: '小红', role: 'friend', avatar: '👧', password: '1234', bio: '同班学霸好伙伴', family_id: null, relation: '同班好友', is_family_admin: 0, senior_mode: 0 },
    { id: 8, uid_code: '100008', username: 'xiaogang', name: '小刚', role: 'friend', avatar: '🧒', password: '1234', bio: '跳绳运动小健将', family_id: null, relation: '同班好友', is_family_admin: 0, senior_mode: 0 },
    { id: 9, uid_code: '100009', username: 'xiaomei', name: '小美', role: 'friend', avatar: '👧', password: '1234', bio: '家务整洁小达人', family_id: null, relation: '同班好友', is_family_admin: 0, senior_mode: 0 },
    { id: 10, uid_code: '100010', username: 'xiaole', name: '小乐', role: 'friend', avatar: '👦', password: '1234', bio: '快乐打卡小跟班', family_id: null, relation: '同班好友', is_family_admin: 0, senior_mode: 0 },
    { id: 11, uid_code: '100011', username: 'xiaotian', name: '小天', role: 'friend', avatar: '🧒', password: '1234', bio: '古诗背诵爱好者', family_id: null, relation: '同班好友', is_family_admin: 0, senior_mode: 0 },
  ];

  friendships: MockFriendship[] = [
    { id: 1, requester_id: 2, addressee_id: 7, status: 'accepted', message: '一起打卡阅读！', created_at: nowStr() },
    { id: 2, requester_id: 2, addressee_id: 8, status: 'accepted', message: '一起比拼跳绳！', created_at: nowStr() },
    { id: 3, requester_id: 9, addressee_id: 2, status: 'accepted', message: '互相督促做家务', created_at: nowStr() },
    { id: 4, requester_id: 10, addressee_id: 2, status: 'pending', message: '我是小乐（ID 100010），加个好友一起攒分吧！', created_at: nowStr() },
  ];

  rooms: MockRoom[] = [
    {
      id: 1, type: 'family', name: '🏡 温馨一家人群', family_id: 1, creator_id: 1, direct_key: null, memberIds: [1, 2, 3, 4, 5, 6],
      messages: [
        { id: 1, room_id: 1, sender_id: 3, msg_type: 'text', content: '小明这周坚持早睡早起，大家点个赞！', created_at: nowStr(), sender_name: '妈妈', sender_avatar: '👩', sender_role: 'parent' },
        { id: 2, room_id: 1, sender_id: 6, msg_type: 'text', content: '乖孙真棒，周末来奶奶家吃饺子 🥟', created_at: nowStr(), sender_name: '奶奶', sender_avatar: '👵', sender_role: 'grandparent' },
      ],
    },
    {
      id: 2, type: 'friends', name: '🚀 三年级星愿打卡小队', family_id: null, creator_id: 2, direct_key: null, memberIds: [2, 7, 8, 9],
      messages: [
        { id: 3, room_id: 2, sender_id: 7, msg_type: 'text', content: '刚读完 30 分钟科普书，+8 分到手！', created_at: nowStr(), sender_name: '小红', sender_avatar: '👧', sender_role: 'friend' },
      ],
    },
    {
      id: 3, type: 'direct', name: '妈妈 & 小明', family_id: 1, creator_id: 3, direct_key: 'dm:2:3', memberIds: [2, 3],
      messages: [
        { id: 4, room_id: 3, sender_id: 3, msg_type: 'fulfill', content: '妈妈已确认发奖：【免做一次家务卡】', created_at: nowStr(), sender_name: '妈妈', sender_avatar: '👩', sender_role: 'parent' },
        { id: 5, room_id: 3, sender_id: 3, msg_type: 'score', content: '妈妈为你打分 +10 分：按时完成家庭作业', created_at: nowStr(), sender_name: '妈妈', sender_avatar: '👩', sender_role: 'parent' },
      ],
    },
    {
      id: 4, type: 'direct', name: '奶奶 & 小明', family_id: 1, creator_id: 6, direct_key: 'dm:2:6', memberIds: [2, 6],
      messages: [
        { id: 6, room_id: 4, sender_id: 6, msg_type: 'bonus', content: '奶奶送出宠爱加分 +2 分：乖孙真棒！', created_at: nowStr(), sender_name: '奶奶', sender_avatar: '👵', sender_role: 'grandparent' },
      ],
    },
  ];

  tasks: Task[] = [
    { id: 1, name: '按时完成家庭作业', category: '学习习惯', points: 10, icon: '📝', description: '独立专注完成当日作业并自查', active: 1 },
    { id: 2, name: '课外阅读 30 分钟', category: '学习习惯', points: 8, icon: '📖', description: '认真阅读课外书并分享一个小故事', active: 1 },
    { id: 3, name: '练字一页', category: '学习习惯', points: 5, icon: '✍️', description: '工整书写一页字帖', active: 1 },
    { id: 4, name: '背诵一首古诗', category: '学习习惯', points: 6, icon: '📜', description: '熟练背诵并理解诗意', active: 1 },
    { id: 5, name: '整理自己的房间', category: '家务劳动', points: 8, icon: '🧹', description: '书桌整洁、玩具归位', active: 1 },
    { id: 6, name: '帮忙洗碗', category: '家务劳动', points: 6, icon: '🍽️', description: '晚饭后协助收拾并洗净餐具', active: 1 },
    { id: 7, name: '倒垃圾并分类', category: '家务劳动', points: 3, icon: '♻️', description: '正确做好垃圾分类', active: 1 },
    { id: 8, name: '给植物浇水', category: '家务劳动', points: 3, icon: '🌱', description: '照料阳台绿植', active: 1 },
    { id: 9, name: '跳绳 500 下', category: '运动健康', points: 8, icon: '🏃', description: '保持良好运动节奏', active: 1 },
    { id: 10, name: '户外运动 1 小时', category: '运动健康', points: 10, icon: '⚽', description: '跑步、打球或骑行', active: 1 },
    { id: 11, name: '21:30 前上床睡觉', category: '早睡早起', points: 5, icon: '🌙', description: '按时洗漱关灯休息', active: 1 },
    { id: 12, name: '7:00 前自己起床', category: '早睡早起', points: 5, icon: '☀️', description: '闹钟一响不赖床', active: 1 },
  ];

  gifts: Gift[] = [
    { id: 1, name: '乐高星际战舰', type: 'toy', cost: 300, icon: '🚀', image_url: '/gifts/lego.jpg', description: '小明最期待的头号心愿玩具，含 1200+ 颗粒', stock: 3, is_top_wish: 1, active: 1 },
    { id: 2, name: '周末打一天游戏', type: 'privilege', cost: 120, icon: '🎮', image_url: '', description: '周末畅玩 Switch 自由时间特权', stock: 5, is_top_wish: 0, active: 1 },
    { id: 3, name: '游乐园亲子一日游', type: 'privilege', cost: 500, icon: '🎡', image_url: '', description: '全家一起去游乐园畅玩一整天', stock: 2, is_top_wish: 0, active: 1 },
    { id: 4, name: '免做一次家务卡', type: 'privilege', cost: 80, icon: '🎫', image_url: '', description: '凭卡抵消一次洗碗或整理任务', stock: 8, is_top_wish: 0, active: 1 },
    { id: 5, name: '科幻绘本套装', type: 'toy', cost: 150, icon: '📚', image_url: '/gifts/books.jpg', description: '全套宇宙探秘精装科普绘本', stock: 4, is_top_wish: 0, active: 1 },
    { id: 6, name: '肯德基大餐', type: 'privilege', cost: 200, icon: '🍗', image_url: '', description: '自选汉堡薯条全家桶大餐一次', stock: 4, is_top_wish: 0, active: 1 },
    { id: 7, name: '遥控越野赛车', type: 'toy', cost: 260, icon: '🏎️', image_url: '/gifts/rc_car.jpg', description: '四驱高速避震遥控越野赛车', stock: 2, is_top_wish: 0, active: 1 },
    { id: 8, name: '天文望远镜', type: 'toy', cost: 450, icon: '🔭', image_url: '/gifts/telescope.jpg', description: '儿童高清入门级观月望远镜', stock: 1, is_top_wish: 0, active: 1 },
  ];

  balance = 278;
  totalEarned = 558;
  todayEarned = 18;
  totalSpent = 280;
  streak = 14;
  bonusLimit = 10;
  bonusUsedToday = 2;
  parentMaxPoints = 30;
  nextId = 200;

  categories: { category: string; points: number; count: number }[] = [
    { category: '学习习惯', points: 232, count: 28 },
    { category: '家务劳动', points: 136, count: 21 },
    { category: '运动健康', points: 112, count: 13 },
    { category: '早睡早起', points: 78, count: 15 },
  ];

  trend: TrendPoint[] = Array.from({ length: 14 }, (_, idx) => {
    const ago = 13 - idx;
    const { date, label } = dayLabel(ago);
    const earnedArr = [24, 30, 18, 35, 28, 40, 22, 32, 26, 38, 30, 34, 29, 18];
    const spentArr = [0, 0, 0, 80, 0, 0, 0, 0, 0, 200, 0, 0, 0, 0];
    const balArr = [110, 140, 158, 113, 141, 181, 203, 235, 261, 99, 129, 163, 260, 278];
    return { date, label, earned: earnedArr[idx], spent: spentArr[idx], balance: balArr[idx] };
  });

  logs: PointLog[] = [
    { id: 1, child_id: 2, delta: 10, type: 'task', category: '学习习惯', task_id: 1, description: '完成任务：按时完成家庭作业', comment: '今天字迹特别工整！', operator_id: 3, operator_name: '妈妈', operator_avatar: '👩', operator_role: 'parent', created_at: nowStr() },
    { id: 2, child_id: 2, delta: 2, type: 'bonus', category: null, task_id: null, description: '爷爷奶奶额外宠爱加分', comment: '乖孙真棒！', operator_id: 6, operator_name: '奶奶', operator_avatar: '👵', operator_role: 'grandparent', created_at: nowStr() },
    { id: 3, child_id: 2, delta: -200, type: 'redeem', category: null, task_id: null, description: '兑换心愿：肯德基大餐', comment: '期待周末大餐！', operator_id: 2, operator_name: '小明', operator_avatar: '👦', operator_role: 'child', created_at: nowStr() },
  ];

  redemptions: Redemption[] = [
    { id: 1, gift_id: 6, child_id: 2, gift_name: '肯德基大餐', cost: 200, status: 'pending', created_at: nowStr(), fulfilled_at: null, fulfilled_by: null, fulfilled_by_name: null, icon: '🍗', type: 'privilege' },
    { id: 2, gift_id: 4, child_id: 2, gift_name: '免做一次家务卡', cost: 80, status: 'fulfilled', created_at: nowStr(), fulfilled_at: nowStr(), fulfilled_by: 3, fulfilled_by_name: '妈妈', icon: '🎫', type: 'privilege' },
  ];

  posts: Post[] = [
    {
      id: 1, author_id: 2, content: '今天 20 分钟就把数学卷子写完啦，还把书桌整理得干干净净，距离乐高星际战舰只差 22 分！', emoji: '🚀', category: '学习习惯', created_at: nowStr(),
      author: { id: 2, uid_code: '100002', username: 'xiaoming', name: '小明', role: 'child', avatar: '👦' },
      likes: [{ user_id: 3, name: '妈妈', avatar: '👩', role: 'parent' }, { user_id: 6, name: '奶奶', avatar: '👵', role: 'grandparent' }],
      comments: [{ id: 1, post_id: 1, user_id: 6, content: '乖孙真棒，奶奶给你加 2 分！', bonus: 2, created_at: nowStr(), name: '奶奶', avatar: '👵', role: 'grandparent' }],
      likeCount: 2, liked: false, bonusTotal: 2,
    },
  ];

  friends: FriendStat[] = [
    { user_id: 7, name: '小红', avatar: '👧', total: 620, study: 280, chores: 120, sports: 110, sleep: 110, motto: '每天坚持阅读半小时', isChild: false },
    { user_id: 8, name: '小刚', avatar: '🧒', total: 545, study: 185, chores: 110, sports: 170, sleep: 80, motto: '跳绳记录保持者', isChild: false },
    { user_id: 9, name: '小美', avatar: '👧', total: 480, study: 170, chores: 155, sports: 85, sleep: 70, motto: '家务收纳小能手', isChild: false },
    { user_id: 10, name: '小乐', avatar: '👦', total: 395, study: 150, chores: 95, sports: 90, sleep: 60, motto: '快乐成长每一天', isChild: false },
    { user_id: 11, name: '小天', avatar: '🧒', total: 310, study: 130, chores: 60, sports: 70, sleep: 50, motto: '背完唐诗三百首', isChild: false },
  ];

  auditLogs: AuditLog[] = [
    { id: 1, actor_id: 3, actor_name: '妈妈', actor_role: 'parent', action: '任务打分', type: 'score', detail: '按时完成家庭作业 +10 分', created_at: nowStr() },
    { id: 2, actor_id: 6, actor_name: '奶奶', actor_role: 'grandparent', action: '宠爱加分', type: 'bonus', detail: '对动态 #1 额外加分 +2 分', created_at: nowStr() },
  ];

  private getCatPoints(name: string): number {
    const found = this.categories.find(c => c.category === name);
    return found ? found.points : 0;
  }

  private getUser(userId: number): MockUser {
    return this.users.find(u => u.id === userId) || this.users[1];
  }

  private publicUser(u: MockUser): User {
    return {
      id: u.id, uid_code: u.uid_code, username: u.username, name: u.name, role: u.role, avatar: u.avatar,
      bio: u.bio, family_id: u.family_id, relation: u.relation, is_family_admin: u.is_family_admin, senior_mode: u.senior_mode,
    };
  }

  private addAudit(userId: number, action: string, type: string, detail: string) {
    const u = this.getUser(userId);
    this.auditLogs.unshift({ id: ++this.nextId, actor_id: u.id, actor_name: u.name, actor_role: u.role, action, type, detail, created_at: nowStr() });
  }

  private ensureDirect(uid1: number, uid2: number): MockRoom {
    const a = Math.min(uid1, uid2);
    const b = Math.max(uid1, uid2);
    const key = `dm:${a}:${b}`;
    let room = this.rooms.find(r => r.direct_key === key);
    if (!room) {
      const ua = this.getUser(a);
      const ub = this.getUser(b);
      room = { id: ++this.nextId, type: 'direct', name: `${ua.name} & ${ub.name}`, family_id: ua.family_id || null, creator_id: a, direct_key: key, memberIds: [a, b], messages: [] };
      this.rooms.unshift(room);
    }
    return room;
  }

  private pushDirectMsg(fromId: number, toId: number, msgType: ChatMessage['msg_type'], content: string) {
    if (fromId === toId) return;
    const room = this.ensureDirect(fromId, toId);
    const u = this.getUser(fromId);
    room.messages.push({
      id: ++this.nextId, room_id: room.id, sender_id: u.id, msg_type: msgType, content,
      created_at: nowStr(), sender_name: u.name, sender_avatar: u.avatar, sender_role: u.role,
    });
  }

  login(account: string, password: string): User {
    const acc = account.trim();
    const u = this.users.find(x => x.username === acc || x.uid_code === acc || x.name === acc);
    if (!u || u.password !== password) throw new Error('账号或密码错误');
    this.addAudit(u.id, '登录系统', 'login', u.name);
    return this.publicUser(u);
  }

  register(username: string, name: string, password: string, role: Role): User {
    const uname = username.trim();
    if (!uname || password.length < 4) throw new Error('请填写账号及至少 4 位密码');
    if (this.users.some(x => x.username === uname)) throw new Error('该账号已被注册');
    const code = String(100000 + Math.floor(Math.random() * 900000));
    const avatars: Record<Role, string> = { admin: '🧑‍💼', child: '👦', parent: '👩', grandparent: '👵', friend: '👧' };
    const u: MockUser = {
      id: ++this.nextId, uid_code: code, username: uname, name: (name || uname).trim(), role,
      avatar: avatars[role] || '🙂', password, bio: '新注册成员', family_id: null, relation: role,
      is_family_admin: 0, senior_mode: role === 'grandparent' ? 1 : 0,
    };
    this.users.push(u);
    if (role === 'friend' || role === 'child') {
      this.friends.push({ user_id: u.id, name: u.name, avatar: u.avatar, total: 120, study: 40, chores: 30, sports: 30, sleep: 20, motto: '新伙伴报到！', isChild: false });
    }
    return this.publicUser(u);
  }

  getMe(userId: number) {
    const u = this.getUser(userId);
    const family = u.family_id ? (this.families.find(f => f.id === u.family_id) || null) : null;
    const pendingFriends = this.friendships.filter(f => f.addressee_id === u.id && f.status === 'pending').length;
    return { user: this.publicUser(u), family, pendingFriends };
  }

  setSeniorMode(userId: number, enabled: boolean): User {
    const u = this.getUser(userId);
    u.senior_mode = enabled ? 1 : 0;
    return this.publicUser(u);
  }

  getFamily(userId: number) {
    const u = this.getUser(userId);
    if (!u.family_id) return { family: null, members: [] as User[] };
    const family = this.families.find(f => f.id === u.family_id) || null;
    const members = this.users.filter(x => x.family_id === u.family_id).map(x => this.publicUser(x));
    return { family, members };
  }

  createFamily(userId: number, name: string, relation: string) {
    const u = this.getUser(userId);
    const fam: Family = { id: ++this.nextId, name: name || `${u.name}的星愿家`, invite_code: String(100000 + Math.floor(Math.random() * 900000)), creator_id: u.id, created_at: nowStr() };
    this.families.push(fam);
    u.family_id = fam.id;
    u.relation = relation || '创建者';
    u.is_family_admin = 1;
    this.rooms.unshift({
      id: ++this.nextId, type: 'family', name: `🏡 ${fam.name}群`, family_id: fam.id, creator_id: u.id, direct_key: null, memberIds: [u.id],
      messages: [{ id: ++this.nextId, room_id: 0, sender_id: u.id, msg_type: 'system', content: `${u.name} 创建了家庭「${fam.name}」并成为默认管理员`, created_at: nowStr(), sender_name: u.name, sender_avatar: u.avatar, sender_role: u.role }],
    });
    return { family: fam, user: this.publicUser(u), members: [this.publicUser(u)] };
  }

  joinFamily(userId: number, code: string, relation: string) {
    const u = this.getUser(userId);
    let fam = this.families.find(f => f.invite_code === code);
    if (!fam) {
      const inviter = this.users.find(x => x.uid_code === code && x.family_id);
      if (inviter) fam = this.families.find(f => f.id === inviter.family_id);
    }
    if (!fam) throw new Error('未找到对应家庭，请核对 6 位邀请码或家人 ID');
    u.family_id = fam.id;
    u.relation = relation || '家庭成员';
    const grp = this.rooms.find(r => r.type === 'family' && r.family_id === fam!.id);
    if (grp && !grp.memberIds.includes(u.id)) grp.memberIds.push(u.id);
    const members = this.users.filter(x => x.family_id === fam!.id).map(x => this.publicUser(x));
    return { family: fam, user: this.publicUser(u), members };
  }

  setFamilyAdmin(actorId: number, memberId: number, isAdmin: boolean) {
    const a = this.getUser(actorId);
    if (a.role !== 'admin' && a.is_family_admin !== 1) throw new Error('仅家庭管理员可操作');
    const target = this.getUser(memberId);
    target.is_family_admin = isAdmin ? 1 : 0;
    const members = this.users.filter(x => x.family_id === a.family_id).map(x => this.publicUser(x));
    return { member: this.publicUser(target), members };
  }

  private acceptedFriendIds(uid: number): number[] {
    return this.friendships
      .filter(f => f.status === 'accepted' && (f.requester_id === uid || f.addressee_id === uid))
      .map(f => (f.requester_id === uid ? f.addressee_id : f.requester_id));
  }

  getFriendRequests(userId: number) {
    const incoming: FriendRequest[] = this.friendships
      .filter(f => f.addressee_id === userId && f.status === 'pending')
      .map(f => {
        const u = this.getUser(f.requester_id);
        return { ...f, uid_code: u.uid_code, name: u.name, avatar: u.avatar, role: u.role };
      });
    const outgoing: FriendRequest[] = this.friendships
      .filter(f => f.requester_id === userId)
      .map(f => {
        const u = this.getUser(f.addressee_id);
        return { ...f, uid_code: u.uid_code, name: u.name, avatar: u.avatar, role: u.role };
      });
    const friends = this.acceptedFriendIds(userId).map(id => this.publicUser(this.getUser(id)));
    return { incoming, outgoing, friends };
  }

  sendFriendRequest(userId: number, targetUidCode: string, message: string) {
    const u = this.getUser(userId);
    const target = this.users.find(x => x.uid_code === targetUidCode);
    if (!target) throw new Error(`未找到 ID 为 ${targetUidCode} 的用户`);
    if (target.id === u.id) throw new Error('不能添加自己为好友');
    const ex = this.friendships.find(f => (f.requester_id === u.id && f.addressee_id === target.id) || (f.requester_id === target.id && f.addressee_id === u.id));
    if (ex && ex.status === 'accepted') throw new Error('你们已经是好友啦');
    if (ex && ex.status === 'pending') throw new Error('已有待处理申请，请等待对方同意');
    const rec: MockFriendship = { id: ++this.nextId, requester_id: u.id, addressee_id: target.id, status: 'pending', message: message || '一起打卡换礼物吧！', created_at: nowStr() };
    this.friendships.unshift(rec);
    return { id: rec.id, status: 'pending' };
  }

  respondFriendRequest(userId: number, reqId: number, action: 'accept' | 'reject') {
    const f = this.friendships.find(x => x.id === reqId && x.addressee_id === userId);
    if (!f) throw new Error('好友申请不存在');
    f.status = action === 'accept' ? 'accepted' : 'rejected';
    if (f.status === 'accepted') {
      this.pushDirectMsg(userId, f.requester_id, 'system', '已同意好友申请，现在可以私聊和 PK 啦！');
    }
    return { ok: true, status: f.status };
  }

  getChatContacts(userId: number) {
    const u = this.getUser(userId);
    const familyMembers = u.family_id ? this.users.filter(x => x.family_id === u.family_id && x.id !== u.id).map(x => this.publicUser(x)) : [];
    const friends = this.acceptedFriendIds(u.id).map(id => this.publicUser(this.getUser(id)));
    return { familyMembers, friends };
  }

  getChatRooms(userId: number): ChatRoom[] {
    return this.rooms
      .filter(r => r.memberIds.includes(userId))
      .map(r => {
        const members = r.memberIds.map(id => this.publicUser(this.getUser(id)));
        let displayName = r.name;
        let displayAvatar = r.type === 'family' ? '🏡' : r.type === 'friends' ? '🚀' : '💬';
        if (r.type === 'direct') {
          const peer = members.find(m => m.id !== userId) || members[0];
          if (peer) {
            displayName = `${peer.name}（${peer.relation || peer.role}）`;
            displayAvatar = peer.avatar;
          }
        }
        const lastMessage = r.messages.length ? r.messages[r.messages.length - 1] : null;
        return { id: r.id, type: r.type, name: r.name, displayName, displayAvatar, family_id: r.family_id, creator_id: r.creator_id, members, lastMessage };
      });
  }

  openDirect(userId: number, targetId: number) {
    const room = this.ensureDirect(userId, targetId);
    return { id: room.id };
  }

  createGroup(userId: number, name: string, type: 'family' | 'friends', memberIds: number[]) {
    const u = this.getUser(userId);
    const set = Array.from(new Set([userId].concat(memberIds)));
    const room: MockRoom = {
      id: ++this.nextId, type, name, family_id: type === 'family' ? (u.family_id || null) : null, creator_id: userId, direct_key: null, memberIds: set,
      messages: [{ id: ++this.nextId, room_id: 0, sender_id: u.id, msg_type: 'system', content: `${u.name} 创建了群聊「${name}」`, created_at: nowStr(), sender_name: u.name, sender_avatar: u.avatar, sender_role: u.role }],
    };
    this.rooms.unshift(room);
    return { id: room.id };
  }

  getRoomMessages(roomId: number): ChatMessage[] {
    const r = this.rooms.find(x => x.id === roomId);
    return r ? r.messages : [];
  }

  sendRoomMessage(userId: number, roomId: number, content: string): ChatMessage {
    const r = this.rooms.find(x => x.id === roomId);
    if (!r) throw new Error('聊天室不存在');
    const u = this.getUser(userId);
    const m: ChatMessage = { id: ++this.nextId, room_id: roomId, sender_id: u.id, msg_type: 'text', content, created_at: nowStr(), sender_name: u.name, sender_avatar: u.avatar, sender_role: u.role };
    r.messages.push(m);
    return m;
  }

  getSummary(): Summary {
    const studyPts = this.getCatPoints('学习习惯');
    const choresPts = this.getCatPoints('家务劳动');
    const sportsPts = this.getCatPoints('运动健康');
    const sleepPts = this.getCatPoints('早睡早起');
    const top = this.gifts.find(g => g.is_top_wish === 1 && g.active === 1) || this.gifts[0] || null;
    const topWish = top ? { ...top, progress: Math.min(100, Math.round((this.balance / Math.max(1, top.cost)) * 100)) } : null;
    return {
      child: this.publicUser(this.users[1]),
      balance: this.balance, totalEarned: this.totalEarned, todayEarned: this.todayEarned, totalSpent: this.totalSpent, streak: this.streak,
      level: { level: 3, title: '银河探索者', icon: '🌌', nextTitle: '星际小队长', nextMin: 1000, progress: 12 },
      topWish,
      badges: [
        { id: 'b1', name: '初露锋芒', icon: '🌟', desc: '累计获得 100 分', unlocked: this.totalEarned >= 100, value: this.totalEarned, target: 100 },
        { id: 'b2', name: '坚持之星', icon: '🔥', desc: '连续打卡 7 天', unlocked: this.streak >= 7, value: this.streak, target: 7 },
        { id: 'b3', name: '学习达人', icon: '📚', desc: '学习类累计 200 分', unlocked: studyPts >= 200, value: studyPts, target: 200 },
        { id: 'b4', name: '家务小能手', icon: '🧹', desc: '家务类累计 100 分', unlocked: choresPts >= 100, value: choresPts, target: 100 },
        { id: 'b5', name: '心愿达成', icon: '🎁', desc: '成功兑换 1 次礼物', unlocked: this.redemptions.length >= 1, value: this.redemptions.length, target: 1 },
        { id: 'b6', name: '运动健将', icon: '⚽', desc: '运动类累计 150 分', unlocked: sportsPts >= 150, value: sportsPts, target: 150 },
        { id: 'b7', name: '早睡宝宝', icon: '🌙', desc: '早睡早起累计 100 分', unlocked: sleepPts >= 100, value: sleepPts, target: 100 },
        { id: 'b8', name: '千星富翁', icon: '👑', desc: '累计获得 1000 分', unlocked: this.totalEarned >= 1000, value: this.totalEarned, target: 1000 },
      ],
      categories: this.categories,
    };
  }

  getGifts(all = false): Gift[] {
    return this.gifts.filter(g => all || g.active === 1).map(g => ({
      ...g, affordable: this.balance >= g.cost && g.stock > 0, progress: Math.min(100, Math.round((this.balance / Math.max(1, g.cost)) * 100)),
    }));
  }

  getPosts(userId: number): Post[] {
    return this.posts.map(p => ({ ...p, liked: p.likes.some(l => l.user_id === userId), likeCount: p.likes.length }));
  }

  getQuota(): Quota {
    return { limit: this.bonusLimit, used: this.bonusUsedToday, remaining: Math.max(0, this.bonusLimit - this.bonusUsedToday) };
  }

  getLeaderboard(): FriendStat[] {
    const me: FriendStat = {
      user_id: 2, name: '小明', avatar: '👦', total: this.totalEarned,
      study: this.getCatPoints('学习习惯'), chores: this.getCatPoints('家务劳动'), sports: this.getCatPoints('运动健康'), sleep: this.getCatPoints('早睡早起'),
      motto: '冲击头号心愿乐高星际战舰！', isChild: true,
    };
    const accepted = this.acceptedFriendIds(2);
    const list = this.friends.filter(f => accepted.includes(f.user_id));
    return [me].concat(list).sort((a, b) => b.total - a.total).map((item, idx) => ({ ...item, rank: idx + 1 }));
  }

  getCompare(friendId: number): Compare {
    const board = this.getLeaderboard();
    const me = board.find(b => b.isChild) || board[0];
    const friend = board.find(b => b.user_id === friendId) || board[1] || me;
    const keys: { key: keyof Pick<FriendStat, 'study' | 'chores' | 'sports' | 'sleep' | 'total'>; label: string }[] = [
      { key: 'study', label: '学习习惯' }, { key: 'chores', label: '家务劳动' }, { key: 'sports', label: '运动健康' }, { key: 'sleep', label: '早睡早起' }, { key: 'total', label: '总积分' },
    ];
    let meWins = 0; let friendWins = 0;
    const dims = keys.map(k => {
      const mv = me[k.key]; const fv = friend[k.key];
      const winner: 'me' | 'friend' | 'tie' = mv > fv ? 'me' : fv > mv ? 'friend' : 'tie';
      if (winner === 'me') meWins++;
      if (winner === 'friend') friendWins++;
      return { key: k.key, label: k.label, me: mv, friend: fv, winner };
    });
    const verdict = meWins >= friendWins ? `小明表现亮眼，领先 ${friend.name}！` : `${friend.name}暂时领先，快多完成任务反超吧！`;
    return { me, friend, dims, score: { me: meWins, friend: friendWins }, verdict };
  }

  scoreTask(userId: number, taskId: number, points: number, comment: string) {
    const u = this.getUser(userId);
    const task = this.tasks.find(t => t.id === taskId);
    if (!task) throw new Error('任务不存在');
    this.balance += points; this.totalEarned += points; this.todayEarned += points;
    this.logs.unshift({ id: ++this.nextId, child_id: 2, delta: points, type: 'task', category: task.category, task_id: task.id, description: `完成任务：${task.name}`, comment, operator_id: u.id, operator_name: u.name, operator_avatar: u.avatar, operator_role: u.role, created_at: nowStr() });
    this.pushDirectMsg(u.id, 2, 'score', `${u.name}为你打分 +${points} 分：${task.name}`);
    this.addAudit(userId, '任务打分', 'score', `${task.name} +${points} 分`);
    return { balance: this.balance };
  }

  redeemGift(userId: number, giftId: number) {
    const gift = this.gifts.find(g => g.id === giftId);
    if (!gift) throw new Error('礼物不存在');
    if (this.balance < gift.cost) throw new Error(`积分不足，还差 ${gift.cost - this.balance} 分`);
    this.balance -= gift.cost; this.totalSpent += gift.cost; gift.stock -= 1;
    const rec: Redemption = { id: ++this.nextId, gift_id: gift.id, child_id: 2, gift_name: gift.name, cost: gift.cost, status: 'pending', created_at: nowStr(), fulfilled_at: null, fulfilled_by: null, fulfilled_by_name: null, icon: gift.icon, type: gift.type };
    this.redemptions.unshift(rec);
    this.pushDirectMsg(userId, 3, 'redeem', `申请兑换心愿：【${gift.name}】（消耗 ${gift.cost} 分）`);
    return rec;
  }

  fulfillRedemption(userId: number, id: number) {
    const u = this.getUser(userId);
    const rec = this.redemptions.find(r => r.id === id);
    if (!rec) throw new Error('兑换单不存在');
    if (rec.status === 'fulfilled') throw new Error('该心愿已经兑现过了');
    rec.status = 'fulfilled'; rec.fulfilled_at = nowStr(); rec.fulfilled_by = u.id; rec.fulfilled_by_name = u.name;
    this.pushDirectMsg(u.id, rec.child_id, 'fulfill', `${u.name}已确认发放奖励：【${rec.gift_name}】`);
    return rec;
  }

  createPost(userId: number, content: string, emoji: string, category: string) {
    const u = this.getUser(userId);
    const post: Post = { id: ++this.nextId, author_id: u.id, content, emoji, category, created_at: nowStr(), author: this.publicUser(u), likes: [], comments: [], likeCount: 0, liked: false, bonusTotal: 0 };
    this.posts.unshift(post);
    return post;
  }

  toggleLike(userId: number, postId: number) {
    const u = this.getUser(userId);
    const p = this.posts.find(x => x.id === postId);
    if (!p) throw new Error('动态不存在');
    const idx = p.likes.findIndex(l => l.user_id === u.id);
    if (idx >= 0) p.likes.splice(idx, 1); else p.likes.push({ user_id: u.id, name: u.name, avatar: u.avatar, role: u.role });
    p.likeCount = p.likes.length;
    return p;
  }

  addComment(userId: number, postId: number, content: string) {
    const u = this.getUser(userId);
    const p = this.posts.find(x => x.id === postId);
    if (!p) throw new Error('动态不存在');
    p.comments.push({ id: ++this.nextId, post_id: postId, user_id: u.id, content, bonus: 0, created_at: nowStr(), name: u.name, avatar: u.avatar, role: u.role });
    return p;
  }

  giveBonus(userId: number, postId: number, points: number, comment: string) {
    const u = this.getUser(userId);
    if (points !== 2 && points !== 5) throw new Error('仅支持 +2 或 +5 分');
    if (points > this.bonusLimit - this.bonusUsedToday) throw new Error('超出今日宠爱加分上限');
    this.bonusUsedToday += points; this.balance += points; this.totalEarned += points; this.todayEarned += points;
    const p = this.posts.find(x => x.id === postId);
    if (p) {
      p.bonusTotal += points;
      p.comments.push({ id: ++this.nextId, post_id: postId, user_id: u.id, content: comment || '乖孙真棒！', bonus: points, created_at: nowStr(), name: u.name, avatar: u.avatar, role: u.role });
    }
    this.pushDirectMsg(u.id, 2, 'bonus', `${u.name}送出宠爱加分 +${points} 分：${comment || '乖孙真棒！'}`);
    return { quota: this.getQuota(), balance: this.balance };
  }

  getSettings(): SettingItem[] {
    return [
      { key: 'grandparent_daily_bonus_limit', value: String(this.bonusLimit), label: '爷爷奶奶每日额外加分上限', updated_at: nowStr() },
      { key: 'parent_max_task_points', value: String(this.parentMaxPoints), label: '父母单次打分最高分值', updated_at: nowStr() },
    ];
  }

  updateSettings(_userId: number, payload: Record<string, string | number>) {
    if (payload.grandparent_daily_bonus_limit !== undefined) this.bonusLimit = Number(payload.grandparent_daily_bonus_limit);
    if (payload.parent_max_task_points !== undefined) this.parentMaxPoints = Number(payload.parent_max_task_points);
    return this.getSettings();
  }

  addTask(_userId: number, data: Partial<Task>) {
    const t: Task = { id: ++this.nextId, name: String(data.name || '新任务'), category: String(data.category || '学习习惯'), points: Number(data.points || 10), icon: '⭐', description: '管理员新增', active: 1 };
    this.tasks.unshift(t);
    return t;
  }

  toggleTask(_userId: number, id: number) {
    const t = this.tasks.find(x => x.id === id);
    if (t) t.active = t.active === 1 ? 0 : 1;
    return t;
  }

  addGift(_userId: number, data: Partial<Gift>) {
    const g: Gift = { id: ++this.nextId, name: String(data.name || '新礼物'), type: data.type === 'privilege' ? 'privilege' : 'toy', cost: Number(data.cost || 100), icon: '🎁', image_url: '', description: '管理员上架', stock: 5, is_top_wish: 0, active: 1 };
    this.gifts.unshift(g);
    return g;
  }

  setTopWish(_userId: number, id: number) {
    this.gifts.forEach(g => { g.is_top_wish = g.id === id ? 1 : 0; });
    return { ok: true };
  }

  getKpi(): Kpi {
    return {
      balance: this.balance, totalEarned: this.totalEarned, weekEarned: 204,
      activeTasks: this.tasks.filter(t => t.active === 1).length, totalTasks: this.tasks.length,
      gifts: this.gifts.filter(g => g.active === 1).length, pendingRedemptions: this.redemptions.filter(r => r.status === 'pending').length,
      totalRedemptions: this.redemptions.length, users: this.users.length, auditCount: this.auditLogs.length, todayActions: this.auditLogs.length,
    };
  }
}

export const mockStore = new MockStore();
