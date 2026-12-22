// 重置数据库：删除 SQLite 文件，下次启动时自动重新注入种子数据
const fs = require('fs');
const { DB_FILE } = require('./db');

if (fs.existsSync(DB_FILE)) {
  fs.unlinkSync(DB_FILE);
  console.log(`已删除 ${DB_FILE}，重新启动后端将自动注入种子数据`);
} else {
  console.log('数据库文件不存在，无需重置');
}
