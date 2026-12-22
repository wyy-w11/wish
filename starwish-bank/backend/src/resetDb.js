// 重置数据库：支持 Supabase PostgreSQL 与本地 SQLite
const fs = require('fs');
const db = require('./db');

async function main() {
  if (db.IS_PG) {
    await db.init();
    await db.run(`
      TRUNCATE TABLE
        audit_logs, settings, friend_stats, redemptions, comments, post_likes, posts,
        point_logs, gifts, tasks, chat_messages, chat_room_members, chat_rooms,
        friendships, users, families
      RESTART IDENTITY CASCADE
    `);
    const { seed } = require('./seed');
    await seed(db);
    await db.close();
    console.log('已重置 Supabase PostgreSQL 数据库并重新注入演示种子数据');
    return;
  }

  if (fs.existsSync(db.DB_FILE)) {
    fs.unlinkSync(db.DB_FILE);
    console.log(`已删除 ${db.DB_FILE}，重新启动后端将自动注入种子数据`);
  } else {
    console.log('本地 SQLite 文件不存在，无需重置');
  }
}

main().catch((e) => {
  console.error('重置数据库失败:', e);
  process.exit(1);
});
