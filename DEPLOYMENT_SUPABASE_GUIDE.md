# 星愿积分屋（StarWish Bank）云端部署、数据库与协作开发指南

本文档记录《星愿积分屋》从本地 SQLite 升级至 **Supabase 云端数据库 + Render 免费公网部署** 的完整架构、配置方式与日常协作流程。

> **重要说明**：本分支（`feat/supabase`）保留了项目原有全部文档与业务接口，原始版本完整保存在 `main` 分支中，随时可切换回退。

---

## 一、线上访问与整体架构

- **公网访问网址**：https://starwish-bank.onrender.com
- **健康检查接口**：https://starwish-bank.onrender.com/api/health （返回 `"db": "supabase-postgres"` 表示已连通云端数据库）
- **整体架构（全免费方案）**：
  - **前端**：React + TypeScript + Vite + Tailwind CSS（位于 `starwish-bank/frontend`），构建产物 `frontend/dist` 由后端 Express 直接静态托管。
  - **后端**：Node.js + Express（位于 `starwish-bank/backend`），提供全部 `/api/*` 接口（同时兼容网页端与微信小程序端）。
  - **数据库**：**Supabase PostgreSQL**（云端持久化），未配置环境变量时自动回退本地 SQLite（`sql.js`），不影响离线开发。
  - **公网托管**：**Render** Free Web Service（通过 `render.yaml` Blueprint 管理，自动监听 GitHub 更新）。

---

## 二、Supabase 云端数据库配置

### 1. 项目信息
- **平台**：Supabase（Free 免费套餐，\$0）
- **项目名称**：`starwish-bank`
- **区域**：新加坡（`ap-southeast-1`）
- **控制台地址**：https://supabase.com/dashboard/project/aondxrbpfntcmxkqqqvv

### 2. 数据库连接串（`DATABASE_URL`）
采用 **Session pooler**（IPv4 兼容，适合 Render 与本地 Node.js 直连）：

```text
postgresql://postgres.aondxrbpfntcmxkqqqvv:[YOUR-DATABASE-PASSWORD]@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres
```

> **安全与避坑提醒**：
> 1. 严禁把包含真实密码的 `.env` 文件提交到 GitHub（已在 `.gitignore` 中忽略）。
> 2. 如果密码中包含特殊字符，必须进行 URL 转义（例如 `@` 需写成 `%40`），否则连接串会解析失败。
> 3. 如需重设密码：进入 Supabase 控制台 → **Database → Settings → Reset password**。

### 3. 数据表与安全策略
- 云端已初始化全部 **16 张数据表**（`families`、`users`、`friendships`、`chat_rooms`、`chat_room_members`、`chat_messages`、`tasks`、`gifts`、`point_logs`、`posts`、`post_likes`、`comments`、`redemptions`、`friend_stats`、`settings`、`audit_logs`）及常用查询索引。
- 所有 `public` 表均已开启 **RLS（Row Level Security）** 且未对外开放匿名 REST 策略，数据统一由 Express 后端通过受保护的 Postgres 连接读写。
- **重置演示数据**（谨慎操作，会清空现有数据并重新注入初始种子数据）：
  ```bash
  cd starwish-bank
  npm run reset-db --prefix backend
  ```

---

## 三、Render 免费部署说明

项目根目录的 `render.yaml` 已完成部署声明：

- **关联仓库与分支**：`wyy-w11/wish` → `feat/supabase`
- **工作目录**：`starwish-bank`
- **构建命令**：
  ```bash
  rm -rf backend/node_modules frontend/node_modules && npm install --prefix backend && npm install --prefix frontend --include=dev && npm run build --prefix frontend
  ```
  > 说明：构建前清理仓库内可能残留的 Windows `node_modules`，并使用 `--include=dev` 确保 Linux 环境下完整安装 Vite / TypeScript 打包依赖。
- **启动命令**：`npm start`
- **环境变量**：在 Render 控制台的 **Environment** 中配置 `DATABASE_URL`（不写入代码仓库）。
- **免费套餐休眠机制**：闲置 15 分钟无访问时会自动休眠；下次首次打开网址需等待约 30~50 秒自动唤醒，唤醒后即可正常快速访问，数据不会丢失。

---

## 四、本地开发与 Git 协作流程

### 1. 分支规范与安全回退
- **`main`**：原始本地 SQLite 版本（保持不动，作为安全基线）。
- **`feat/supabase`**：云端数据库与公网部署开发分支（Render 自动同步此分支）。
- 如需一键回到原始版本：
  ```bash
  git checkout main
  ```

### 2. 本地运行项目
```bash
cd starwish-bank
npm run install:all
```

- **模式 A：连接本地 SQLite（零配置，适合离线开发）**
  直接运行：
  ```bash
  npm run dev
  ```
  前端访问 `http://localhost:5173`，后端 API 位于 `http://localhost:3001/api`。

- **模式 B：本地直连云端 Supabase**
  将 `starwish-bank/backend/.env.example` 复制为 `starwish-bank/backend/.env`，填入真实 `DATABASE_URL` 后运行 `npm run dev` 或 `npm start` 即可。

### 3. 日常协作与自动上线（后续优化只需这 4 步）
不需要再重复配置 Supabase 或 Render！每次改完代码或新增功能后：

```bash
# 1. 开工前先拉取队友最新代码
git pull

# 2. 修改代码并在本地测试通过后提交
git add .
git commit -m "feat: 描述你的改动"

# 3. 推送到 GitHub
git push
```

推送到 `feat/supabase` 后，Render 会**自动检测新提交并在 2~3 分钟内完成重新打包与上线**，网址和云端数据保持不变。

> 若新功能涉及新增数据表或字段，需先在 Supabase SQL Editor（或通过迁移脚本）执行对应 DDL 变更。

---

## 五、演示测试账号

初始种子数据内置账号的默认密码均为 **`1234`**，也可在网页端直接注册新账号：

| 角色 | 登录账号 | 昵称 | 6 位 ID |
| :--- | :--- | :--- | :--- |
| 管理员 | `admin` | 爸爸（管理员） | `100001` |
| 孩子 | `xiaoming` | 小明 | `100002` |
| 父母 | `mama` / `baba` | 妈妈 / 爸爸 | `100003` / `100004` |
| 长辈（老年模式） | `yeye` / `nainai` | 爷爷 / 奶奶 | `100005` / `100006` |
| 小伙伴 | `xiaohong` / `xiaogang` / `xiaomei` | 小红 / 小刚 / 小美 | `100007` ~ `100009` |
