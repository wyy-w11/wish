// 数据库层：使用零原生编译依赖的 sql.js（WebAssembly 版 SQLite），每次写操作后持久化到 data/starwish.sqlite
const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = process.env.STARWISH_DB || path.join(DATA_DIR, 'starwish.sqlite');

let db = null;
let inTx = false;

function pad(n) {
  return String(n).padStart(2, '0');
}

function fmt(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
function now() {
  return fmt(new Date());
}
function today() {
  return now().slice(0, 10);
}

function save() {
  if (!db) return;
  if (!fs.existsSync(path.dirname(DB_FILE))) fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  const data = db.export();
  fs.writeFileSync(DB_FILE, Buffer.from(data));
}

function all(sql, params = []) {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    return rows;
  } finally {
    stmt.free();
  }
}

function get(sql, params = []) {
  return all(sql, params)[0];
}

function run(sql, params = []) {
  db.run(sql, params);
  const id = get('SELECT last_insert_rowid() AS id').id;
  const changes = db.getRowsModified();
  if (!inTx) save();
  return { lastInsertRowid: id, changes };
}

function transaction(fn) {
  db.run('BEGIN');
  inTx = true;
  try {
    const r = fn();
    db.run('COMMIT');
    inTx = false;
    save();
    return r;
  } catch (e) {
    try { db.run('ROLLBACK'); } catch (_) { /* ignore */ }
    inTx = false;
    throw e;
  }
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS families (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  invite_code TEXT NOT NULL UNIQUE,
  creator_id INTEGER,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uid_code TEXT NOT NULL UNIQUE,
  username TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','child','parent','grandparent','friend')),
  avatar TEXT NOT NULL,
  password TEXT NOT NULL DEFAULT '1234',
  bio TEXT,
  family_id INTEGER,
  relation TEXT,
  is_family_admin INTEGER NOT NULL DEFAULT 0,
  senior_mode INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS friendships (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  requester_id INTEGER NOT NULL,
  addressee_id INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','accepted','rejected')) DEFAULT 'pending',
  message TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(requester_id, addressee_id)
);
CREATE TABLE IF NOT EXISTS chat_rooms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL CHECK (type IN ('direct','family','friends')),
  name TEXT NOT NULL,
  family_id INTEGER,
  creator_id INTEGER,
  direct_key TEXT UNIQUE,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS chat_room_members (
  room_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  joined_at TEXT NOT NULL,
  PRIMARY KEY (room_id, user_id)
);
CREATE TABLE IF NOT EXISTS chat_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id INTEGER NOT NULL,
  sender_id INTEGER NOT NULL,
  msg_type TEXT NOT NULL CHECK (msg_type IN ('text','score','bonus','redeem','fulfill','system')) DEFAULT 'text',
  content TEXT NOT NULL,
  meta_json TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  points INTEGER NOT NULL,
  icon TEXT NOT NULL DEFAULT '⭐',
  description TEXT,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS gifts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('toy','privilege')),
  cost INTEGER NOT NULL,
  icon TEXT NOT NULL DEFAULT '🎁',
  image_url TEXT,
  description TEXT,
  stock INTEGER NOT NULL DEFAULT 99,
  is_top_wish INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS point_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  child_id INTEGER NOT NULL,
  delta INTEGER NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('task','bonus','redeem','adjust')),
  category TEXT,
  task_id INTEGER,
  description TEXT NOT NULL,
  comment TEXT,
  operator_id INTEGER,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  author_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  emoji TEXT DEFAULT '🌟',
  category TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS post_likes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(post_id, user_id)
);
CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  bonus INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS redemptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  gift_id INTEGER NOT NULL,
  child_id INTEGER NOT NULL,
  gift_name TEXT NOT NULL,
  cost INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','fulfilled')) DEFAULT 'pending',
  created_at TEXT NOT NULL,
  fulfilled_at TEXT,
  fulfilled_by INTEGER
);
CREATE TABLE IF NOT EXISTS friend_stats (
  user_id INTEGER PRIMARY KEY,
  total INTEGER NOT NULL,
  study INTEGER NOT NULL,
  chores INTEGER NOT NULL,
  sports INTEGER NOT NULL,
  sleep INTEGER NOT NULL,
  motto TEXT
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  label TEXT,
  updated_at TEXT
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id INTEGER,
  actor_name TEXT,
  actor_role TEXT,
  action TEXT NOT NULL,
  type TEXT NOT NULL,
  detail TEXT,
  created_at TEXT NOT NULL
);
`;

async function init() {
  const SQL = await initSqlJs();
  let needRecreate = false;
  if (fs.existsSync(DB_FILE)) {
    db = new SQL.Database(fs.readFileSync(DB_FILE));
    try {
      const cols = all("PRAGMA table_info(users)").map((c) => c.name);
      if (!cols.includes('uid_code') || !cols.includes('senior_mode')) {
        needRecreate = true;
      }
      const gcols = all("PRAGMA table_info(gifts)").map((c) => c.name);
      if (!gcols.includes('image_url')) {
        needRecreate = true;
      }
    } catch (_) {
      needRecreate = true;
    }
    if (needRecreate) {
      db = new SQL.Database();
      console.log('[db] 检测到旧版表结构，已自动升级重建数据库');
    }
  } else {
    db = new SQL.Database();
  }
  db.run(SCHEMA);
  save();
  const cnt = get('SELECT COUNT(*) AS c FROM users').c;
  if (cnt === 0) {
    require('./seed').seed({ run, get, all, transaction, fmt });
    console.log('[db] 数据库为空，已自动注入新版种子数据');
  }
  console.log(`[db] SQLite 已就绪: ${DB_FILE}`);
}

module.exports = { init, all, get, run, transaction, now, today, fmt, DB_FILE };
