export type Role = 'admin' | 'child' | 'parent' | 'grandparent' | 'friend';

export interface User {
  id: number;
  uid_code: string;
  username: string;
  name: string;
  role: Role;
  avatar: string;
  bio?: string;
  family_id?: number | null;
  relation?: string | null;
  is_family_admin?: number;
  senior_mode?: number;
}

export interface Family {
  id: number;
  name: string;
  invite_code: string;
  creator_id: number;
  created_at: string;
}

export interface FriendRequest {
  id: number;
  requester_id: number;
  addressee_id: number;
  status: 'pending' | 'accepted' | 'rejected';
  message: string;
  created_at: string;
  uid_code: string;
  name: string;
  avatar: string;
  role: Role;
}

export interface ChatMessage {
  id: number;
  room_id: number;
  sender_id: number;
  msg_type: 'text' | 'score' | 'bonus' | 'redeem' | 'fulfill' | 'system';
  content: string;
  created_at: string;
  sender_name: string;
  sender_avatar: string;
  sender_role: Role;
}

export interface ChatRoom {
  id: number;
  type: 'direct' | 'family' | 'friends';
  name: string;
  displayName: string;
  displayAvatar: string;
  family_id: number | null;
  creator_id: number | null;
  members: User[];
  lastMessage: ChatMessage | null;
}

export interface Task {
  id: number;
  name: string;
  category: string;
  points: number;
  icon: string;
  description: string;
  active: number;
}

export interface Gift {
  id: number;
  name: string;
  type: 'toy' | 'privilege';
  cost: number;
  icon: string;
  image_url?: string;
  mpImage?: string;
  description: string;
  stock: number;
  is_top_wish: number;
  active: number;
  affordable?: boolean;
  progress?: number;
}

export interface Badge {
  id: string;
  name: string;
  icon: string;
  desc: string;
  unlocked: boolean;
  value: number;
  target: number;
  pct?: number;
}

export interface CategoryTotal {
  category: string;
  points: number;
  count: number;
  pct?: number;
}

export interface Summary {
  child: User;
  balance: number;
  totalEarned: number;
  todayEarned: number;
  totalSpent: number;
  streak: number;
  level: {
    level: number;
    title: string;
    icon: string;
    nextTitle: string | null;
    nextMin: number | null;
    progress: number;
  };
  topWish: (Gift & { progress: number; short?: number }) | null;
  badges: Badge[];
  categories: CategoryTotal[];
}

export interface PointLog {
  id: number;
  child_id: number;
  delta: number;
  type: 'task' | 'bonus' | 'redeem' | 'adjust';
  category: string | null;
  task_id: number | null;
  description: string;
  comment: string | null;
  operator_id: number;
  operator_name: string;
  operator_avatar: string;
  operator_role: Role;
  created_at: string;
}

export interface TrendPoint {
  date: string;
  label: string;
  earned: number;
  spent: number;
  balance: number;
  barPct?: number;
}

export interface CommentItem {
  id: number;
  post_id: number;
  user_id: number;
  content: string;
  bonus: number;
  created_at: string;
  name: string;
  avatar: string;
  role: Role;
}

export interface Post {
  id: number;
  author_id: number;
  content: string;
  emoji: string;
  category: string;
  created_at: string;
  author: User;
  likes: { user_id: number; name: string; avatar: string; role: Role }[];
  comments: CommentItem[];
  likeCount: number;
  liked: boolean;
  bonusTotal: number;
}

export interface Redemption {
  id: number;
  gift_id: number;
  child_id: number;
  gift_name: string;
  cost: number;
  status: 'pending' | 'fulfilled';
  created_at: string;
  fulfilled_at: string | null;
  fulfilled_by: number | null;
  fulfilled_by_name: string | null;
  icon: string;
  type: string;
}

export interface Quota {
  limit: number;
  used: number;
  remaining: number;
  pct?: number;
}

export interface FriendStat {
  user_id: number;
  name: string;
  avatar: string;
  total: number;
  study: number;
  chores: number;
  sports: number;
  sleep: number;
  motto: string;
  isChild: boolean;
  rank?: number;
}

export interface CompareDim {
  key: string;
  label: string;
  me: number;
  friend: number;
  winner: 'me' | 'friend' | 'tie';
  mePct?: number;
  friendPct?: number;
}

export interface Compare {
  me: FriendStat;
  friend: FriendStat;
  dims: CompareDim[];
  score: { me: number; friend: number };
  verdict: string;
}

export interface SettingItem {
  key: string;
  value: string;
  label: string;
  updated_at: string;
}

export interface Kpi {
  balance: number;
  totalEarned: number;
  weekEarned: number;
  activeTasks: number;
  totalTasks: number;
  gifts: number;
  pendingRedemptions: number;
  totalRedemptions: number;
  users: number;
  auditCount: number;
  todayActions: number;
}

export interface AuditLog {
  id: number;
  actor_id: number;
  actor_name: string;
  actor_role: Role;
  action: string;
  type: string;
  detail: string;
  created_at: string;
}
