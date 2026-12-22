# 星愿积分屋（StarWish Bank）全栈开发、数据库与部署完整说明书

> **这份文档写给两个人看**：
> 1. **协作者 / 新手开发者**：照着步骤即可在本地启动、改前后端代码、连云端数据库并自动上线。
> 2. **AI 编程助手**：通读本文件即可在 1 分钟内掌握项目架构、目录职责、鉴权约定、数据库双模式封装与部署链路，避免改坏现有逻辑。

---

## 一、项目 1 分钟速览

- **项目定位**：面向家庭育儿激励场景的全栈应用（Web 网页端 + 微信小程序端共享同一套 Express 后端 API）。
- **线上公网网址**：https://starwish-bank.onrender.com
- **健康检查接口**：https://starwish-bank.onrender.com/api/health （返回 `"db": "supabase-postgres"` 即表示线上已连通云端数据库）
- **核心技术栈**：
  - **前端 Web**：React 18 + TypeScript + Vite 5 + Tailwind CSS + Recharts + Lucide Icons
  - **后端 API**：Node.js + Express 4 + CORS + `dotenv`
  - **数据库（双模式自动切换）**：
    - 线上 / 配置 `DATABASE_URL`：**Supabase PostgreSQL**（使用 `pg` 连接池，云端持久化）
    - 本地免配置 / 离线演示：**SQLite**（使用 `sql.js` WebAssembly，持久化至 `backend/data/starwish.sqlite`）
  - **线上托管**：**Render** Free Web Service（绑定 GitHub `main` 分支，每次 `git push` 自动构建上线）

### 系统数据流图

```text
浏览器 / 手机 / 微信小程序
        │
        ▼ (HTTPS)
┌───────────────────────────────────────────┐
│   Render Web Service (Node.js + Express)  │
│  ├─ 静态托管 frontend/dist (网页界面)       │
│  └─ 提供 /api/* 接口 (server.js)           │
└───────────────────┬───────────────────────┘
                    │ DATABASE_URL (PostgreSQL / SSL)
                    ▼
┌───────────────────────────────────────────┐
│   Supabase 云端 PostgreSQL (新加坡节点)     │
│   16 张业务表 + 索引 + RLS 行级安全保护      │
└───────────────────────────────────────────┘
```

---

## 二、目录结构全景地图（找文件看这里）

```text
wish/
├── DEPLOYMENT_SUPABASE_GUIDE.md      # 本说明书（全栈架构、数据库与协作指南）
├── render.yaml                       # Render 一键部署与自动构建配置
├── .gitignore                        # 忽略 .env / node_modules / dist / *.sqlite
├── README.md / ENVIRONMENT_GUIDE.md  # 原项目说明文档（保持原样）
├── miniprogram/                      # 微信小程序端（复用同一套后端 /api 接口）
└── starwish-bank/                    # 网页端 + 共享后端主目录
    ├── package.json                  # 一键脚本：install:all / dev / build / start
    ├── frontend/                     # 【前端项目】React + Vite + TypeScript
    │   ├── vite.config.ts            # 本地开发代理：/api -> http://localhost:3001
    │   ├── public/gifts/             # 实物礼物高清图片（/gifts/*.jpg）
    │   └── src/
    │       ├── main.tsx              # 前端入口
    │       ├── App.tsx               # 全局状态、登录/注册页、顶部导航与角色视角切换
    │       ├── api.ts                # 统一 HTTP 请求封装（自动附带 x-user-id 请求头）
    │       ├── types.ts              # 全站 TypeScript 数据类型定义
    │       ├── theme.ts              # 五大角色主题配色与适老化样式配置
    │       ├── components/
    │       │   ├── common.tsx        # 通用 UI 组件（卡片、弹窗、徽章等）
    │       │   ├── PostCard.tsx      # 表现动态卡片（点赞、评论、长辈宠爱加分）
    │       │   └── SocialModals.tsx  # 家庭绑定、6 位 ID 加好友、私聊/群聊弹窗
    │       └── views/                # 五大角色主页面（改某个角色界面直接改对应文件）
    │           ├── ChildView.tsx     # 小明（孩子）视角：积分、心愿商城、勋章、发动态
    │           ├── ParentView.tsx    # 父母视角：任务打分、兑现审核、14 天趋势图表
    │           ├── GrandparentView.tsx # 爷爷奶奶视角：适老化大字号、点赞/评论/+2/+5 宠爱加分
    │           ├── FriendView.tsx    # 小伙伴视角：好友积分排行榜与多维度 PK
    │           └── AdminView.tsx     # 管理员视角：KPI、任务/礼物 CRUD、规则设置、审计日志
    └── backend/                      # 【后端项目】Express + 双模式数据库
        ├── .env.example              # 环境变量模板（复制为 .env 使用，勿提交真实密码）
        ├── package.json              # 依赖：express / cors / pg / dotenv / sql.js
        └── src/
            ├── db.js                 # 核心数据库封装（自动切换 Supabase PG / 本地 SQLite）
            ├── server.js             # 全部业务 API 路由 + 生产环境静态托管 frontend/dist
            ├── seed.js               # 初始演示种子数据（空库启动时自动注入）
            └── resetDb.js            # 一键重置数据库脚本（兼容 PG 与 SQLite）
```

---

## 三、核心设计约定（给 AI 和开发者的重要规则）

> **如果你要把这个项目交给另一个 AI 继续开发，请直接让它遵守以下 6 条约定：**

1. **鉴权方式（轻量级 Header 鉴权）**
   - 前端 [api.ts](starwish-bank/frontend/src/api.ts) 登录后通过 `setApiUser(user.id)` 缓存当前用户 ID，并在每次请求自动附加请求头 `x-user-id: <id>`。
   - 后端 [server.js](starwish-bank/backend/src/server.js) 通过 `await actor(req, ...roles)` 校验身份与角色权限（支持 `admin`、`child`、`parent`、`grandparent`、`friend`，且家庭管理员 `is_family_admin = 1` 视同 `admin`）。
2. **数据库封装与 SQL 编写规范（`backend/src/db.js`）**
   - 所有数据库调用均为**异步**（`await db.all(sql, params)`、`await db.get(sql, params)`、`await db.run(sql, params)`、`await db.transaction(async () => ...)`）。
   - **占位符统一写 `?`**：在 PostgreSQL 模式下，`db.js` 会自动把 `?` 转换为 `$1, $2, ...`。
   - **自增 ID 返回**：在 PostgreSQL 模式下，`db.run('INSERT INTO ...')` 会自动附加 `RETURNING id`，返回 `{ lastInsertRowid, changes }`（无 `id` 列的表：`chat_room_members`、`friend_stats`、`settings` 已在白名单中排除）。
   - **事务传播**：PostgreSQL 模式使用 Node.js 内置 `AsyncLocalStorage`，在 `await db.transaction(async () => { ... })` 内部调用 `db.get/all/run` 或辅助函数（如 `audit()`、`pushDirectEvent()`）会自动复用同一个事务连接，无需手动透传 `client`。
   - **跨库兼容 SQL 注意事项**：
     - 字符串字面量**必须用单引号 `'...'`**（禁止双引号 `"..."`）。
     - 忽略重复插入请使用标准写法 `INSERT INTO ... ON CONFLICT DO NOTHING`。
     - `COUNT(*)` / `SUM(...)` 在 PostgreSQL (`pg`) 中默认返回字符串，JS 中务必用 `Number(...)` 转换。
     - 日期字段统一存为 `TEXT` 格式 `YYYY-MM-DD HH:mm:ss`（通过 `db.now()` / `db.fmt(date)` 生成），兼容前后端与小程序端。
3. **API 路由编写模板（`backend/src/server.js`）**
   - 所有路由使用 `wrap(async (req, res) => { ... })` 包裹，直接 `return` JSON 对象，业务异常统一 `throw new HttpError(status, message, extra)`。
4. **前后端一体化部署机制**
   - 本地开发时：前端 Vite（`:5173`）把 `/api` 代理到 Express（`:3001`）。
   - 线上生产时：前端执行 `npm run build` 生成 `frontend/dist`，`server.js` 检测到 `frontend/dist/index.html` 后自动挂载 `express.static` 并做 SPA 兜底路由，实现**单服务同时提供网页与 API，无跨域问题**。
5. **保持向下兼容**
   - 任何改动都不应破坏原有 `/api/*` 路径与返回字段结构，确保 `miniprogram/` 微信小程序端也能共用后端。
6. **严禁泄露敏感信息**
   - `.env` 已在 `.gitignore` 中排除，绝对不要把真实 `DATABASE_URL` 或密码写进任何代码或文档中。

---

## 四、后端 API 与 16 张数据库表速查

### 1. 后端主要 API 模块（`starwish-bank/backend/src/server.js`）

| 模块 | 接口路径 | 说明 |
| :--- | :--- | :--- |
| 健康检查 | `GET /api/health` | 返回服务状态、当前数据库模式（`supabase-postgres` / `sqlite`） |
| 账号与认证 | `POST /api/auth/register`、`POST /api/auth/login`、`GET /api/auth/me`、`PUT /api/users/me/senior-mode` | 注册（自动生成 6 位 ID）、登录、拉取当前用户、老年模式开关 |
| 家庭管理 | `GET /api/family/current`、`POST /api/family/create`、`POST /api/family/join`、`PUT /api/family/members/:memberId/admin` | 创建家庭、6 位邀请码/成员 ID 加入、设置家庭管理员 |
| 好友与 PK | `GET /api/friends/requests`、`POST /api/friends/request`、`POST /api/friends/requests/:id/respond`、`GET /api/friends/leaderboard`、`GET /api/friends/compare/:friendId` | 6 位 ID 加好友、同意/拒绝、好友积分榜与五维 PK |
| 聊天室 | `GET /api/chat/contacts`、`GET /api/chat/rooms`、`POST /api/chat/direct`、`POST /api/chat/groups`、`GET/POST /api/chat/rooms/:roomId/messages` | 家庭群、伙伴群、私聊（打分/兑换/发奖/宠爱加分会自动推送私聊卡片） |
| 成长与统计 | `GET /api/child/summary`、`GET /api/logs`、`GET /api/stats/trend`、`GET /api/stats/categories` | 孩子余额、等级、勋章、头号心愿进度、近 14 天趋势与分类占比 |
| 任务与礼物 | `GET/POST/PUT/DELETE /api/tasks`、`GET/POST/PUT/DELETE /api/gifts` | 管理员维护日常任务库与心愿礼物库 |
| 打分与兑换 | `POST /api/scores`、`GET/POST /api/redemptions`、`POST /api/redemptions/:id/fulfill` | 父母打分、孩子兑换心愿、父母确认发奖 |
| 动态与宠爱 | `GET/POST /api/posts`、`POST /api/posts/:id/like`、`POST /api/posts/:id/comments`、`GET /api/grandparent/quota`、`POST /api/posts/:id/bonus` | 表现动态、点赞、评论、爷爷奶奶每日限额宠爱加分 |
| 系统与审计 | `GET/PUT /api/settings`、`GET /api/admin/kpi`、`GET /api/audit` | 系统规则配置、管理员 KPI 概览、全量审计日志 |

### 2. 数据库 16 张表（Supabase `public` schema & SQLite 同构）

- **用户与社交**：`families`（家庭）、`users`（用户与角色）、`friendships`（好友关系）、`friend_stats`（小伙伴维度积分）
- **实时互动**：`chat_rooms`（聊天室）、`chat_room_members`（群成员）、`chat_messages`（消息记录）
- **核心积分业务**：`tasks`（日常任务）、`gifts`（心愿礼物）、`point_logs`（积分流水）、`redemptions`（兑换记录）
- **成长动态**：`posts`（表现动态）、`post_likes`（点赞）、`comments`（评论与宠爱加分）
- **治理配置**：`settings`（系统参数）、`audit_logs`（审计日志）

---

## 五、二次开发常见操作手册（照着做就会）

### 场景 1：修改某个角色的网页界面或新增功能按钮
1. 去 `starwish-bank/frontend/src/views/` 找到对应角色文件（如 `ChildView.tsx`、`ParentView.tsx` 等）。
2. 如需调用后端数据，直接用 `api.get('/...')`、`api.post('/...', body)`（定义在 `src/api.ts`）。
3. 改完后在本地运行 `npm run build`（在 `starwish-bank` 目录下），确认 TypeScript 无报错。

### 场景 2：给后端新增一个接口
在 `starwish-bank/backend/src/server.js` 中按如下标准模板添加：
```js
app.post('/api/my-feature', wrap(async (req, res) => {
  const u = await actor(req, 'parent', 'admin'); // 权限校验（可省略角色参数表示仅需登录）
  const title = str((req.body || {}).title, '标题', 50);
  const id = (await db.run('INSERT INTO ... VALUES (?,?)', [u.id, title])).lastInsertRowid;
  await audit(u, `执行了新操作：${title}`, 'config');
  res.status(201);
  return { ok: true, id };
}));
```

### 场景 3：新增数据表或给表加新字段
1. 同时更新 `starwish-bank/backend/src/db.js` 中的 `PG_SCHEMA` 和 `SQLITE_SCHEMA`。
2. 在 Supabase 控制台的 **SQL Editor** 中执行对应的 `CREATE TABLE` 或 `ALTER TABLE` 语句，并为新表开启 RLS：
   ```sql
   ALTER TABLE public.your_new_table ENABLE ROW LEVEL SECURITY;
   ```
3. 推送代码到 GitHub，Render 会自动重新部署生效。

---

## 六、Supabase 云端数据库与 Render 部署信息

### 1. Supabase（Free 免费套餐，\$0）
- **项目名称**：`starwish-bank`（新加坡区域 `ap-southeast-1`）
- **控制台**：https://supabase.com/dashboard/project/aondxrbpfntcmxkqqqvv
- **Session pooler 连接串模板**（IPv4 兼容，端口 `5432`）：
  ```text
  postgresql://postgres.aondxrbpfntcmxkqqqvv:[YOUR-DATABASE-PASSWORD]@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres
  ```
- **注意事项**：
  - 密码含 `@`、`#`、`?`、`/` 等特殊字符时必须 URL 转义（例如 `@` → `%40`）。
  - 所有 16 张表已开启 RLS（无对外匿名策略），防止公网通过 REST API 越权读写。
  - 重置演示数据库：`cd starwish-bank && npm run reset-db --prefix backend`（配置了 `.env` 会重置云端库，未配置会重置本地 SQLite）。

### 2. Render（Free 免费套餐，\$0）
- **控制台**：https://dashboard.render.com/web/srv-dcla4cfavr4c73f331i0
- **当前部署分支**：`main`（已从原 `feat/supabase` 切换至 `main`，以后直接推 `main` 即可自动上线）
- **构建配置**：根目录 `render.yaml`（自动清理旧 `node_modules` → 安装 Linux 前后端依赖 → `vite build` 打包 → `npm start` 启动）
- **环境变量**：Render 后台 **Environment** 中已配置 `DATABASE_URL`。
- **免费休眠说明**：15 分钟无访问会自动休眠；下次首个请求需等待约 30~50 秒自动唤醒，唤醒后秒开，数据永久保存在 Supabase 不会丢失。

---

## 七、本地启动与 Git 两人协作流程

### 1. 本地安装与启动
```bash
cd starwish-bank
npm run install:all    # 首次拉取代码后安装前后端依赖
npm run dev            # 同时启动后端 (:3001) 与前端 (:5173)
```
- **不建 `.env`**：自动使用本地 SQLite，适合离线开发和快速测试。
- **新建 `starwish-bank/backend/.env`** 并填入真实 `DATABASE_URL`：本地直接连接云端 Supabase 数据库，与线上数据实时同步。
- **Windows PowerShell 提示**：如果系统禁止运行 `npm.ps1` 脚本，请使用 **Git Bash**，或在 PowerShell 中用 `npm.cmd` 代替 `npm`。

### 2. 日常协作与自动上线（每次开发 3 步搞定）
```bash
# 1. 开工前先拉取队友最新代码（防止冲突）
git pull

# 2. 改完代码并本地测试通过后提交
git add .
git commit -m "feat: 描述你改了什么"

# 3. 推送到 GitHub（Render 会在 2~3 分钟内自动重新部署上线）
git push
```

### 3. 随时回退原始版本
- 项目最初的纯本地 SQLite 原始提交为 `caebfd0`（`Initial commit`），永远保存在 Git 历史中。
- 如需查看或恢复原始版本，执行 `git checkout caebfd0` 或在 GitHub 提交记录中 `Revert` 对应合并记录即可。

---

## 八、内置演示测试账号

演示账号默认密码统一为 **`1234`**，也可在登录页点击 **「新成员注册」** 注册全新账号并实时写入云端数据库：

| 角色 | 登录账号 | 显示昵称 | 6 位 ID |
| :--- | :--- | :--- | :--- |
| 系统管理员 | `admin` | 爸爸（管理员） | `100001` |
| 孩子 | `xiaoming` | 小明 | `100002` |
| 父母 | `mama` / `baba` | 妈妈 / 爸爸 | `100003` / `100004` |
| 长辈（老年模式） | `yeye` / `nainai` | 爷爷 / 奶奶 | `100005` / `100006` |
| 小伙伴 | `xiaohong` / `xiaogang` / `xiaomei` / `xiaole` / `xiaotian` | 小红 / 小刚 / 小美 / 小乐 / 小天 | `100007` ~ `100011` |
