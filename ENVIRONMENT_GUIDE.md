# 《星愿积分屋（StarWish Bank）》双端运行环境说明文档

本文档说明当前合并目录 `D:\Desktop\心愿` 下 **微信小程序端** 与 **Web 网页端（含共享后端服务）** 两个运行环境的目录结构、依赖要求、启动步骤、双端联动机制及常见问题排查。

---

## 一、 总体目录结构与隔离说明

当前项目已将**微信小程序端**与**Web 网页端 + 共享后端**统一归拢在 `D:\Desktop\心愿` 目录下，结构如下：

```text
D:\Desktop\心愿\
├── miniprogram/                 # 【环境一】微信小程序源码（TypeScript + WXML + WXSS）
│   ├── app.json / app.ts / app.wxss
│   ├── images/gifts/            # 4 款实物奖励本地高清照片（lego/rc_car/books/telescope.jpg）
│   ├── pages/index/             # 独立注册/登录页、五角色主工作台、老年模式、家庭/好友/私聊群聊弹窗
│   ├── pages/logs/              # 积分收支明细与全量操作审计日志页
│   └── utils/                   # api.ts（双模通信）、mockStore.ts（离线演示引擎）、types.ts
├── typings/                     # 微信小程序 TypeScript 类型声明
├── project.config.json          # 小程序编译配置（已开启 es6/enhance/minified，并忽略 starwish-bank）
├── project.private.config.json  # 本地开发配置（已开启 urlCheck: false 允许直连本地 3001 端口）
├── tsconfig.json                # 小程序 TS 配置（target: ES2017，已 exclude starwish-bank）
├── ENVIRONMENT_GUIDE.md         # 本文档：双端环境说明
└── starwish-bank/               # 【环境二】Web 网页端 + 共享 Node.js 后端
    ├── package.json             # 根目录 concurrently 一键并行启动脚本
    ├── backend/                 # Express + sql.js（SQLite WASM，16 张表）后端服务（端口 3001）
    │   ├── data/starwish.sqlite # 本地 SQLite 数据库持久化文件（首次启动自动建表并注入种子数据）
    │   └── src/                 # db.js / seed.js / server.js / resetDb.js
    └── frontend/                # React 18 + TypeScript + Vite + Tailwind + Recharts 网页端（端口 5173）
        ├── public/gifts/        # 4 款实物奖励高清照片
        └── src/                 # App.tsx / SocialModals.tsx / views/*
```

> **防冲突隔离机制**：已在 `tsconfig.json` 的 `exclude` 与 `project.config.json` 的 `packOptions.ignore` 中显式排除 `starwish-bank` 文件夹，确保微信开发者工具编译、代码检查及扫码预览时不会扫描到 Web 端代码和 `node_modules`，双端完全互不干扰。

---

## 二、 环境一：Web 网页端 + 共享后端环境

### 1. 基础环境要求
- **Node.js**：`18.x` 及以上版本（自带 `npm`）
- **数据库依赖**：**零外部数据库依赖**。后端采用 WebAssembly 版 SQLite（`sql.js`），无需安装 MySQL、Redis 或本地 C++ 编译工具链，开箱即用。

### 2. 技术栈
- **前端**：React 18 + TypeScript + Vite 5 + Tailwind CSS + Lucide Icons + Recharts + Canvas-Confetti
- **后端**：Node.js + Express + `sql.js`（16 张关系型数据表，单事务原子落盘）

### 3. 常用命令（在 PowerShell / 终端中执行）

```powershell
# 进入 Web 与后端项目目录
cd D:\Desktop\心愿\starwish-bank

# 1. 首次运行安装全部依赖（若已安装可跳过）
npm run install:all

# 2. 一键同时启动后端（3001）与网页前端（5173）【日常演示推荐】
npm run dev

# 3. 仅执行网页前端生产构建（验证 TypeScript 与打包）
npm run build

# 4. 演示结束后重置为全新干净种子数据（下次启动自动重建数据库）
npm run reset-db --prefix backend
```

### 4. 访问地址与端口
- **Web 网页前端**：`http://localhost:5173`
- **共享后端 API**：`http://localhost:3001/api`（Vite 已内置 `/api` 代理至 `3001`，前端无跨域问题）

---

## 三、 环境二：微信小程序端环境

### 1. 基础环境要求
- **开发工具**：微信开发者工具（已启用内置 TypeScript 编译插件）
- **编译配置**（已预配置完成）：
  - `tsconfig.json`：`target: "ES2017"`，全面规避 ES2020 可选链 `?.` 导致预览上传语法校验失败的问题。
  - `project.config.json`：开启 `es6: true`、`enhance: true`、`minified: true`。
  - `project.private.config.json`：开启 `urlCheck: false`（本地调试不校验合法域名）。

### 2. 打开与预览步骤
1. 打开 **微信开发者工具**，选择「导入项目」，项目目录填写 **`D:\Desktop\心愿`**（保留原有 `AppID: wx71ad78f4c1aeced2`）。
2. 点击工具栏 **「编译」** 即可在模拟器中完整运行。
3. 点击工具栏 **「预览」** 可生成二维码供手机微信扫码体验；如需长期分享给老师/助教使用，点击 **「上传」** 并在微信公众平台设为 **「体验版」** 并添加体验成员即可（无需 ICP 备案）。

### 3. 双模式运行机制（实时同步 + 离线容灾）
微信小程序通信层（`miniprogram/utils/api.ts`）内置了自动探测与降级机制：

| 运行模式 | 顶部状态胶囊 | 触发条件 | 特点说明 |
| :--- | :---: | :--- | :--- |
| **实时同步模式** | 🟢 `实时同步` | 本机已通过 `npm run dev` 启动 3001 端口后端，且在微信开发者工具模拟器中运行 | 小程序通过 `http://127.0.0.1:3001/api` 直连共享后端，与 Web 网页端**实时共享同一份 SQLite 数据库**，两端操作即时互通 |
| **本地演示模式** | 🟡 `本地演示` | 未启动本地后端，或使用**手机微信扫码真机预览**（手机无法访问电脑 `127.0.0.1`） | 请求超时（2200 ms）后自动无缝切换至 `miniprogram/utils/mockStore.ts` 本地引擎，5 大角色、注册登录、家庭管理、6 位 ID 加好友、老年模式、实物照片与私聊群聊均可完整交互，绝不白屏 |

*(点击小程序顶部状态胶囊可随时手动重连检测后端服务。)*

---

## 四、 双端统一功能与测试账号速查

Web 端与微信小程序端均采用**独立注册/登录页面**（界面隐藏全部系统账号列表，保护隐私）：
- **新用户流程**：切换到「新成员注册」→ 设置账号密码并选择角色（孩子/父母/爷爷奶奶/小伙伴）→ 系统自动分配 **6 位专属数字 ID**（长辈默认开启**老年模式**）→ 点击「🏡 家庭」创建家庭（默认成为管理员）或输入 6 位邀请码绑定家庭关系。
- **已有内置演示账号**（统一演示密码：**`1234`** ｜ 默认家庭邀请码：**`886620`**）：

| 成员姓名 | 登录账号 | 6 位数字 ID | 角色与初始设定 |
| :--- | :---: | :---: | :--- |
| 爸爸（管理员） | `admin` | `100001` | 家庭创建者 / 默认家庭管理员 |
| 小明 | `xiaoming` | `100002` | 孩子（初始可用 278 分，已加好友小红/小刚/小美，待审批小乐） |
| 妈妈 | `mama` | `100003` | 父母 / 已授权家庭管理员 |
| 爸爸 | `baba` | `100004` | 父母（可在家庭管理中被管理员授权） |
| 爷爷 / 奶奶 | `yeye` / `nainai` | `100005` / `100006` | 爷爷奶奶（登录默认开启**老年模式**，每日宠爱加分上限 10 分） |
| 小红 / 小刚 / 小美 | `xiaohong` / `xiaogang` / `xiaomei` | `100007`~`100009` | 已同意的好友（参与排行榜、五维 PK 与伙伴群聊） |
| 小乐 | `xiaole` | `100010` | 已向小明发送待审批好友申请 |
| 小天 | `xiaotian` | `100011` | 未加好友的小伙伴（可用小明输入 `100011` 演示 6 位 ID 加好友） |

---

## 五、 常见问题排查

1. **微信小程序顶部一直显示「本地演示」，想切回「实时同步」怎么办？**
   - 确认已在终端运行 `cd D:\Desktop\心愿\starwish-bank` 并执行 `npm run dev`（看到 `[server] 星愿积分屋后端已启动: http://localhost:3001/api`）；
   - 确认微信开发者工具「详情 → 本地设置」中已勾选 **“不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书”**；
   - 点击小程序右上角黄色「本地演示」胶囊即可重连变绿。
2. **启动后端提示 `EADDRINUSE: address already in use :::3001` 怎么办？**
   - 说明上一次的后端进程仍在后台运行，在终端关闭旧窗口或在 PowerShell 中结束占用 3001 端口的 `node` 进程后重新运行 `npm run dev` 即可。
3. **演示完想恢复初始 278 分与默认好友/聊天状态怎么办？**
   - 停止后端服务，执行 `npm run reset-db --prefix D:\Desktop\心愿\starwish-bank\backend`，再次启动 `npm run dev` 即可自动注入全新种子数据。
