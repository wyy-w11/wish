# 《星愿积分屋（StarWish Bank）》全栈云端版项目说明（v4.3）

> **公网在线体验**：[https://starwish-bank.onrender.com](https://starwish-bank.onrender.com)（Render 云端部署 + Supabase PostgreSQL 免费云数据库，首次冷启动约需 30~50 秒唤醒）  
> **团队成员**：组长 **翁毓阳**（`wyy-w11`） · 成员 **丁晓帆**（`Ding-coder`）  
> **项目定位**：面向家庭育儿激励场景的双端协同全栈应用（**微信小程序 + Web 云端全栈版 + Supabase PostgreSQL / SQLite 双模共享后端**）  
> **技术栈**：微信小程序（TypeScript + WXML + WXSS） / React 18 + TypeScript + Vite + Tailwind CSS + Recharts + HTML5 Canvas / Node.js + Express + `pg`（Supabase PostgreSQL 25 表）& `sql.js`（本地 SQLite 自动降级）  
> **部署与开发手册**：[DEPLOYMENT_SUPABASE_GUIDE.md](./DEPLOYMENT_SUPABASE_GUIDE.md) · **小程序本地环境**：[ENVIRONMENT_GUIDE.md](./ENVIRONMENT_GUIDE.md)

---

## 🚀 v4.3 云端全栈核心升级亮点（在原有双端基础上的全面演进）

| 升级维度 | 核心能力与技术亮点 |
| :--- | :--- |
| **1. 云端 25 表双模数据库与公网部署** | 后端支持 `DATABASE_URL` 连接 **Supabase PostgreSQL**（共 25 张关系型数据表，全表启用 RLS），未配置时自动降级本地 SQLite；配合 `render.yaml` 实现 GitHub `main` 一键公网发布 |
| **2. 多孩子独立数据隔离** | 后端 `resolveChildId(req)` 按登录孩子 ID 严格隔离余额、累计积分、星球阶段、建筑等级、存钱罐与心愿计划；新注册孩子均从 0 分独立起步 |
| **3. 6 套高对比度视觉主题 + 全屏特效 + 电影入场** | 内置可爱软萌、霸气科幻、酷炫国风、清新森林、元气潮玩、梦幻魔法 6 套主题与多款中文字体，配备 60fps 全屏 Canvas 动态粒子特效、3.1s 电影级入场动画及注册后自由选风格弹窗，深色主题全面通过高对比度校验 |
| **4. 成长星球 4 阶都市化 & 建筑 4 阶演化平台** | 总积分驱动星球从“光秃荒星 → 希望绿洲 → 活力小镇 → 璀璨未来都市”动态进化；学习/家务/运动/作息 4 类习惯对应建筑从 `Lv.0 空地 → Lv.1 毛坯 → Lv.2 木屋 → Lv.3 馆舍 → Lv.4 气派大楼` 逐步升级，支持查看蓝图并在个人名片炫耀高等级建筑 |
| **5. 60 款星愿仓库 & 心愿协商台（均值自动成交）** | 内置 6 大类 60 款精选愿望支持关键词检索；孩子一键发起报价并同步至私聊/家庭群，亲子双方报价分差 `≤ 阈值` 时自动取均值达成共识并上架至心愿兑换屋 |
| **6. 财商与陪伴创新玩法** | 新增**星愿存钱罐**（3/7/14 天定期生息）、**全家心愿众筹**、**星愿幸运扭蛋**、**亲子协力挑战**（双倍积分）、**个性化心愿计划 3 步问卷**与**心愿许愿池**（家庭群半数投票/管理员直批自动上架） |
| **7. 真·长辈关怀模式 & 14 款写实实物商城** | 长辈模式精简为大白话极简界面 + 中文语音朗读（Web Speech API）+ 一键快捷加减分；商城扩展至 14 款写实照片好礼并采用左侧分层导航 + 全局搜索 |

---

## 📄 第四次课程大作业完整 PDF 文档索引（0–7 号独立成册）

已同步归档至 [`docs/第四次作业PDF文档/`](./docs/第四次作业PDF文档/)：

- [0.小组分工与自评.pdf](./docs/第四次作业PDF文档/0.小组分工与自评.pdf)
- [1.需求文档.pdf](./docs/第四次作业PDF文档/1.需求文档.pdf)
- [2.典型用户和典型场景文档.pdf](./docs/第四次作业PDF文档/2.典型用户和典型场景文档.pdf)
- [3.用例文档.pdf](./docs/第四次作业PDF文档/3.用例文档.pdf)
- [4.软件规格说明书.pdf](./docs/第四次作业PDF文档/4.软件规格说明书.pdf)
- [5.用户说明手册.pdf](./docs/第四次作业PDF文档/5.用户说明手册.pdf)
- [6.缺陷报告.pdf](./docs/第四次作业PDF文档/6.缺陷报告.pdf)
- [7.测试文档.pdf](./docs/第四次作业PDF文档/7.测试文档.pdf)

---

> 以下保留项目早期双端基础架构与微信小程序技术报告原文，便于对照演进历程：

## 目录

- [一、项目概述与核心升级亮点](#一项目概述与核心升级亮点)
- [二、双端融合系统总体架构与技术栈](#二双端融合系统总体架构与技术栈)
- [三、数据库设计（16 张关系型数据表）](#三数据库设计16-张关系型数据表)
- [四、后端 RESTful API 与核心业务校验机制](#四后端-restful-api-与核心业务校验机制)
- [五、微信小程序与 Web 双端界面与交互设计](#五微信小程序与-web-双端界面与交互设计)
- [六、构建、缺陷闭环与 67 项测试验证报告](#六构建缺陷闭环与-67-项测试验证报告)
- [七、快速启动、演示账号速查与 5 分钟答辩路线](#七快速启动演示账号速查与-5-分钟答辩路线)
- [八、项目总结与未来迭代规划](#八项目总结与未来迭代规划)

---

## 一、项目概述与核心升级亮点

### 1.1 项目背景与业务目标

在小学阶段的家庭教育中，家长往往面临**习惯难坚持、纸质小红花易丢失、跨代际（父母与爷爷奶奶）奖励标准不统一、孩子独自打卡缺少同龄陪伴**等痛点。**《星愿积分屋（StarWish Bank）》**围绕“让每一份努力都被看见”的核心理念，将儿童在学习习惯、家务劳动、运动健康、早睡早起四个维度的日常表现量化为可积累、可追溯的成长积分，并形成覆盖**孩子、父母、爷爷奶奶、小伙伴、家庭管理员**五类角色的完整激励闭环。

### 1.2 最新版本五大核心升级

| 升级维度 | 核心实现内容 | 解决的实际问题 |
| :--- | :--- | :--- |
| **1. 长辈专属「老年模式」** | 爷爷奶奶注册或登录时默认开启老年模式（`senior_mode = 1`），顶部提供一键开关；开启后全局放大字号、加粗卡片边框与按钮热区，保留高对比度超大点赞/暖心评论/额外加分交互 | 彻底消除长辈使用智能手机时“字小看不清、按钮点不准”的操作障碍 |
| **2. 隐私化独立注册登录 + 家庭绑定与管理员授权** | 登录页**严禁列出任何已有账号列表**；新用户需注册设置密码并选择角色，系统自动分配唯一 **6 位数字 ID**；注册后可创建家庭（**创建者默认成为家庭管理员**并生成 6 位邀请码）或输入邀请码/家人 6 位 ID 绑定称谓；管理员可自由授/撤其他家庭成员的管理员权限 | 消除账号列表隐私泄露风险，还原真实家庭注册、组家与分权治理流程 |
| **3. 孩子 6 位 ID 双向加好友** | 孩子/小伙伴可在「好友中心」查看自己的 6 位专属 ID，并输入对方 6 位 ID 发送好友申请；经对方点击「同意」后才正式结成好友关系，自动进入排行榜、五维度 PK 与私聊/伙伴群 | 避免陌生人随意关联，确保排行榜与社交 PK 均基于双方同意的真实伙伴关系 |
| **4. 实物奖励高清照片本地化** | 4 款核心实物玩具（乐高星际战舰、四驱遥控越野赛车、科幻绘本套装、天文望远镜）全部配置高清写实实物照片，分别本地化部署至 Web `public/gifts/` 与小程序 `images/gifts/` | 提升心愿商城的真实视觉吸引力，且离线与真机扫码均可秒开零白屏 |
| **5. 成员私聊 + 奖励互动自动推送 + 家庭/伙伴群聊** | 支持家庭成员与已同意好友一对一私聊及自定义新建「家庭群」「伙伴群」；父母打分、爷爷奶奶宠爱加分、小明兑换心愿、父母确认发奖均**自动向对应两人私聊框推送彩色互动卡片** | 将冷冰冰的数据变动转化为有温度的家庭与伙伴即时对话留痕 |

---

## 二、双端融合系统总体架构与技术栈

### 2.1 双端融合总体架构图

```mermaid
flowchart TD
    subgraph MP["展示端 A：微信小程序（D:\\Desktop\\心愿）"]
        MPUI["pages/index & pages/logs<br/>独立注册登录 / 五角色视图 / 老年模式<br/>实物照片商城 / 家庭 / 6位ID好友 / 私聊群聊"]
        MPAPI["utils/api.ts 双模通信层<br/>wx.request + x-user-id 鉴权头"]
        MPMOCK["utils/mockStore.ts 离线演示引擎<br/>真机/断网 2200ms 自动降级兜底"]
        MPUI --> MPAPI
        MPAPI -.->|断网自动降级| MPMOCK
    end

    subgraph WEB["展示端 B：Web 网页端（starwish-bank/frontend :5173）"]
        WUI["App.tsx + SocialModals.tsx + 5 Views<br/>独立注册登录 / Recharts 看板 / 老年模式 / 私聊群聊"]
        WPROXY["Vite 反向代理 /api -> :3001"]
        WUI --> WPROXY
    end

    subgraph BE["共享后端服务（starwish-bank/backend :3001）"]
        AUTH["actor() RBAC + is_family_admin 双重鉴权"]
        BIZ["核心业务引擎<br/>积分聚合 / 限额校验 / 6位ID好友 / 家庭绑定"]
        CHAT["pushDirectEvent() 互动卡片自动推私聊引擎"]
        AUDIT["audit() 全量审计留痕"]
        DB["db.js（sql.js SQLite WASM 事务封装）"]
        AUTH --> BIZ
        BIZ --> CHAT
        BIZ --> AUDIT
        CHAT --> DB
        AUDIT --> DB
    end

    STORAGE[("SQLite 持久化数据库<br/>backend/data/starwish.sqlite<br/>16 张关系型数据表")]

    MPAPI -->|HTTP JSON localhost:3001| AUTH
    WPROXY -->|HTTP JSON| AUTH
    DB <--> STORAGE
```

### 2.2 技术选型与工程隔离

| 层次 | 核心技术选型 | 关键工程考量 |
| :--- | :--- | :--- |
| **微信小程序端** | TypeScript (`ES2017`) + WXML + WXSS | 清除全部 ES2020 可选链 `?.`，开启 `es6/enhance/minified` 确保预览上传 0 报错；在 `tsconfig.json` 与 `project.config.json` 中排除 `starwish-bank` 实现双端共存隔离 |
| **Web 网页端** | React 18 + TypeScript + Vite 5 + Tailwind CSS + Recharts | 提供桌面大屏数据可视化（近 14 天复合趋势图、分类环形/柱状图）与撒花动效；通过 `.senior-mode` 实现一键老年大字模式 |
| **共享后端服务** | Node.js 18+ + Express 4 + `sql.js`（SQLite WASM） | 零原生 C++ 编译依赖，无需 MySQL/Redis 即可在 Windows/macOS 一键启动；启动时自动检测旧表结构并无损升级重建 |
| **本地静态资源** | 4 张 640×480 优化 JPG 实物照片（22~56 KB/张） | 双端本地化存储，规避外链防盗链与微信小程序域名白名单限制 |

### 2.3 合并后完整目录结构树

```text
D:\Desktop\心愿\
├── miniprogram/                        # 微信小程序源码
│   ├── app.json / app.ts / app.wxss    # 全局配置与卡片样式
│   ├── images/gifts/                   # lego.jpg / rc_car.jpg / books.jpg / telescope.jpg
│   ├── pages/index/                    # 独立登录注册、五角色工作台、老年模式、家庭/好友/聊天弹窗
│   ├── pages/logs/                     # 积分收支明细与全量审计日志页
│   └── utils/                          # api.ts（双模）、mockStore.ts（离线引擎）、types.ts
├── typings/                            # 微信小程序 TypeScript 类型定义
├── project.config.json                 # 小程序构建配置（已忽略 starwish-bank）
├── project.private.config.json         # 本地调试配置（urlCheck: false）
├── tsconfig.json                       # 小程序 TS 配置（target: ES2017，exclude: starwish-bank）
├── ENVIRONMENT_GUIDE.md                # 双端运行环境说明文档
├── README.md                           # 本文档：新版完整项目技术报告
└── starwish-bank/                      # Web 网页端 + 共享后端工程
    ├── package.json                    # concurrently 一键并发启动
    ├── backend/
    │   ├── data/starwish.sqlite        # 16 表 SQLite 持久化数据库
    │   ├── scripts/api-test.js         # 自动化接口测试脚本
    │   └── src/                        # db.js / seed.js / server.js / resetDb.js
    └── frontend/
        ├── public/gifts/               # Web 端实物照片静态资源
        └── src/                        # App.tsx / components/SocialModals.tsx / views/*.tsx
```

---

## 三、数据库设计（16 张关系型数据表）

### 3.1 16 张数据表清单与核心约束

系统在 `starwish-bank/backend/src/db.js` 中定义了 **16 张关系型数据表**，所有跨表写操作均包裹于 `transaction(fn)` 中保证原子性：

| 序号 | 表名 | 核心字段 | 业务职责与完整性约束 |
| :---: | :--- | :--- | :--- |
| 1 | `families` | `id`, `name`, `invite_code`(UNIQUE), `creator_id`, `created_at` | 家庭主表，自动生成 6 位邀请码，创建者默认成管理员 |
| 2 | `users` | `id`, `uid_code`(6位UNIQUE), `username`(UNIQUE), `name`, `role`, `password`, `family_id`, `relation`, `is_family_admin`, `senior_mode` | 成员账号表，支持 6 位 ID 登录、家庭关系绑定、管理员授权与老年模式开关 |
| 3 | `friendships` | `id`, `requester_id`, `addressee_id`, `status`(`pending`/`accepted`/`rejected`), `message` | 孩子 6 位 ID 双向好友申请与审批表，`UNIQUE(requester_id, addressee_id)` |
| 4 | `chat_rooms` | `id`, `type`(`direct`/`family`/`friends`), `name`, `family_id`, `creator_id`, `direct_key`(UNIQUE) | 私聊与家庭/伙伴群聊房间表，私聊以 `dm:min:max` 保证唯一 |
| 5 | `chat_room_members` | `room_id`, `user_id`, `joined_at`（复合主键） | 聊天室成员权限表，非房间成员禁止读写消息 |
| 6 | `chat_messages` | `id`, `room_id`, `sender_id`, `msg_type`(`text`/`score`/`bonus`/`redeem`/`fulfill`/`system`), `content`, `meta_json` | 聊天消息表，支持普通文本及打分/加分/兑换/发奖彩色互动卡片 |
| 7 | `tasks` | `id`, `name`, `category`, `points`, `icon`, `description`, `active` | 4 大类日常习惯任务规则库 |
| 8 | `gifts` | `id`, `name`, `type`, `cost`, `icon`, `image_url`, `stock`, `is_top_wish`, `active` | 心愿礼物库，实物玩具绑定 `image_url`，`is_top_wish` 全局互斥唯一 |
| 9 | `point_logs` | `id`, `child_id`, `delta`, `type`, `category`, `task_id`, `comment`, `operator_id`, `created_at` | 不可篡改积分流水总账本，实时聚合计算余额与累计分 |
| 10 | `posts` | `id`, `author_id`, `content`, `emoji`, `category`, `created_at` | 小明成长表现动态表 |
| 11 | `post_likes` | `id`, `post_id`, `user_id`, `created_at` | 动态点赞表，`UNIQUE(post_id, user_id)` 防重复点赞 |
| 12 | `comments` | `id`, `post_id`, `user_id`, `content`, `bonus`, `created_at` | 动态评论与长辈宠爱加分记录 |
| 13 | `redemptions` | `id`, `gift_id`, `child_id`, `gift_name`, `cost`, `status`, `fulfilled_at`, `fulfilled_by` | 心愿兑换申请与发奖核销单（`pending -> fulfilled` 单向流转） |
| 14 | `friend_stats` | `user_id`(PK), `total`, `study`, `chores`, `sports`, `sleep`, `motto` | 小伙伴五维度统计表，支撑排行榜与 PK 对比 |
| 15 | `settings` | `key`(PK), `value`, `label`, `updated_at` | 全局规则参数表（热更新即刻生效） |
| 16 | `audit_logs` | `id`, `actor_id`, `actor_name`, `actor_role`, `action`, `type`, `detail`, `created_at` | 全量写操作与登录/家庭/好友事件审计日志 |

### 3.2 核心实体关系（ER 图）

```mermaid
erDiagram
    families ||--o{ users : "family_id"
    users ||--o{ friendships : "requester_id / addressee_id"
    users ||--o{ chat_room_members : "user_id"
    chat_rooms ||--o{ chat_room_members : "room_id"
    chat_rooms ||--o{ chat_messages : "room_id"
    users ||--o{ point_logs : "operator_id / child_id"
    tasks ||--o{ point_logs : "task_id"
    gifts ||--o{ redemptions : "gift_id"
    users ||--o{ posts : "author_id"
    posts ||--o{ comments : "post_id"
    users ||--o| friend_stats : "user_id"
    users ||--o{ audit_logs : "actor_id"
```

### 3.3 财务级余额聚合与种子数据设计

- **零误差实时聚合**：系统不冗余存储小明静态余额字段，每次查询与兑换均由 `point_logs` 实时计算 `Balance = SUM(delta)` 与 `TotalEarned = SUM(delta > 0)`，从根源杜绝余额与账单脱节。
- **确定性初始种子数据（`backend/src/seed.js`）**：空库启动自动注入默认家庭「小明的温馨星愿家」（邀请码 `886620`）、11 位带 6 位 ID（`100001`~`100011`）的成员、12 条任务、8 个心愿礼物（含 4 张本地实物照片）、75 条历史流水（初始可用 **278 分** / 累计 **558 分** / 连签 **14 天** / 头号心愿乐高 **93%**）、3 位已同意好友 + 1 条待审批申请（小乐）+ 1 位未加好友（小天 `100011`），以及「温馨一家人群」「三年级星愿打卡小队」与带历史互动卡片的私聊记录。

---

## 四、后端 RESTful API 与核心业务校验机制

### 4.1 核心 RESTful API 接口清单

| 业务域 | 方法与路径 | 权限控制 | 功能说明 |
| :--- | :--- | :---: | :--- |
| **认证与老年模式** | `POST /api/auth/register`<br/>`POST /api/auth/login`<br/>`GET /api/auth/me`<br/>`PUT /api/users/me/senior-mode` | 公开 / 已登录 | 注册选角色并分配唯一 6 位 ID（长辈默认开老年模式）；账号或 6 位 ID 登录；切换老年模式开关 |
| **家庭与管理员** | `GET /api/family/current`<br/>`POST /api/family/create`<br/>`POST /api/family/join`<br/>`PUT /api/family/members/:id/admin` | 已登录 / 家庭管理员 | 查询家庭与成员；创建家庭（创建者默认管理员）；凭 6 位邀请码或成员 ID 绑定关系；授/撤家庭管理员 |
| **6 位 ID 好友** | `GET /api/friends/requests`<br/>`POST /api/friends/request`<br/>`POST /api/friends/requests/:id/respond`<br/>`GET /api/friends/leaderboard` & `/compare/:id` | `child` / `friend` | 输入对方 6 位 ID 发起好友申请；接收方同意/拒绝；仅将已同意好友纳入排行榜与五维度 PK |
| **私聊与群聊** | `GET /api/chat/contacts` & `/rooms`<br/>`POST /api/chat/direct` & `/groups`<br/>`GET/POST /api/chat/rooms/:id/messages` | 房间成员 | 获取家庭/好友联系人与会话列表；发起一对一私聊；新建家庭群或伙伴群；收发消息及互动卡片 |
| **打分、兑换与加分** | `POST /api/scores`<br/>`POST /api/redemptions`<br/>`POST /api/redemptions/:id/fulfill`<br/>`POST /api/posts/:id/bonus` & `GET /grandparent/quota` | 按角色隔离 | 父母打分、小明兑换、父母发奖、长辈 +2/+5 宠爱加分；**四类写操作均自动调用 `pushDirectEvent()` 推送彩色互动卡片至私聊框** |
| **后台治理与审计** | `GET/POST/PUT/DELETE /api/tasks` & `/gifts`<br/>`GET/PUT /api/settings`<br/>`GET /api/admin/kpi` & `/api/audit` | 读公开 / 写管理员 | 任务与礼物全量 CRUD（含 `image_url` 与头号心愿互斥）、每日上限热更新、KPI 与多维审计日志 |

### 4.2 关键业务防护机制

1. **双重管理员鉴权**：`isAdminUser(u)` 同时放行系统 `admin` 与经家庭授权的 `is_family_admin === 1` 成员，且取消管理员时保护家庭至少保留 1 位管理员。
2. **爷爷奶奶每日宠爱上限（`BONUS_LIMIT_EXCEEDED`）**：仅允许 `grandparent` 角色发放 `{2, 5}` 分值，汇总当日 `type='bonus'` 流水超限即返回 HTTP `400`，随管理员修改参数当天热生效。
3. **积分不足与防重复兑现防线**：兑换不足返回 HTTP `400`（`INSUFFICIENT_POINTS`），库存为 0 返回 `409`；父母对已 `fulfilled` 订单重复确认发奖返回 HTTP `409 Conflict`。
4. **互动消息自动入私聊（`pushDirectEvent`）**：在打分、宠爱加分、心愿兑换与发奖确认的同一数据库事务中，自动 `ensureDirectRoom(fromUid, toUid)` 并写入对应 `msg_type` 互动卡片消息，保证业务操作与私聊通知强一致。

---

## 五、微信小程序与 Web 双端界面与交互设计

1. **隐私优先的独立登录/注册页**：未登录时两端均只呈现干净的「已有账号登录 / 新成员注册」表单，绝不暴露任何已有成员列表；注册选择「爷爷奶奶」角色时自动开启老年模式。
2. **五角色动态主题与老年模式**：
   - 登录后界面随角色动态切换主题（孩子天空蓝+暖阳金、父母薄荷绿+温馨蓝、长辈温暖橘红、好友元气紫+竞技橙、管理员专业深蓝），微信小程序同步调用 `wx.setNavigationBarColor` 切换原生顶部栏颜色。
   - 顶部常驻 **「👓 老年模式」** 一键开关，开启后全局应用 `.senior-mode`（Web）/ `.senior-root`（小程序）高对比大字样式。
3. **实物照片心愿商城**：乐高星际战舰、四驱遥控越野赛车、科幻绘本套装、天文望远镜 4 款实物玩具以高清实拍照片呈现，愿望特权类以精致渐变图标呈现，视觉层次饱满。
4. **一站式私聊与群聊弹窗**：支持左侧/顶部切换私聊与家庭/伙伴群聊、一键发起私聊、勾选成员新建群聊；聊天流内将打分（蓝卡）、宠爱加分（橘卡）、兑换申请（金卡）、奖励发放（绿卡）以高亮互动卡片清晰呈现。
5. **小程序双模容灾**：开发工具连接 3001 后端时顶部亮绿灯 **🟢 实时同步**；手机微信扫码预览无法访问 `127.0.0.1` 时 2200 ms 自动降级为 **🟡 本地演示**，内置 `mockStore.ts` 保障 5 大角色全部新功能均可流畅操作。

---

## 六、构建、缺陷闭环与 67 项测试验证报告

### 6.1 双端编译与构建验证

| 验证项 | 执行命令 | 实测结果 |
| :--- | :--- | :---: |
| **Web 前端生产构建** | `cd D:\Desktop\心愿\starwish-bank\frontend && npm run build` | **0 报错通过**（2187 modules，产出 `dist/`） |
| **微信小程序 TS 严格检查** | `tsc -p D:\Desktop\心愿\tsconfig.json --noEmit --skipLibCheck` | **退出码 0（0 报错）** |
| **ES2020 可选链扫描** | 递归扫描 `miniprogram/**/*.ts` 中的 `?.` 与 `??` | **0 处残留**（完美支持微信预览上传） |

### 6.2 8 项典型工程缺陷闭环摘要

项目在开发、微信扫码预览及安全复盘阶段共定位并闭环修复 **8 项缺陷（关闭率 100%）**：
- **BUG-001（P0）**：微信开发者工具预览报 `SyntaxError: Unexpected token .` → 清除全部 9 处 `?.`，`tsconfig` 降级 `ES2017` 并开启 `es6/enhance/minified`。
- **BUG-002 & BUG-008（P1）**：初版顶部免密切换栏及登录弹窗列出全部成员账号存在越权与隐私隐患 → 彻底移除两端账号列表，升级为独立注册/登录与家庭绑定架构。
- **BUG-003（P1）**：真机扫码预览无法访问 `127.0.0.1:3001` 导致白屏 → 引入 `api.ts` + `mockStore.ts` 双模容灾引擎。
- **BUG-004 ~ BUG-007（P1/P2）**：依次修复静态余额漂移（改为流水实时聚合）、长辈加分越限拦截（`BONUS_LIMIT_EXCEEDED`）、重复发奖幂等拦截（409）、连签跨日归零与头号心愿互斥。

### 6.3 67 项全链路测试通过汇总

| 测试模块 | 用例数 | 覆盖核心断言 | 通过率 |
| :--- | :---: | :--- | :---: |
| **原有基础与业务 API 自动化测试** | 50 项 | 登录鉴权、父母打分上限与越权、长辈限额拦截、兑换余额拦截与防重 409、排行 PK、管理员 CRUD 与 138 条审计日志 | **100%** |
| **5 项新功能端到端 API 实测** | 11 项 | 注册自动生成 6 位 ID 与默认老年模式、老年模式切换、创建家庭成默认管理员、6 位邀请码绑定、授权管理员、6 位 ID 加好友与同意、4 款实物照片校验、打分自动推私聊卡片、建伙伴群与发消息 | **100%** |
| **小程序编译、隐私隔离与双模容灾** | 6 项 | `tsc` 零报错、0 可选链扫描、登录页零账号暴露、真机离线自动降级、实物本地图秒开 | **100%** |
| **总计** | **67 项** | **67 通过 / 0 失败** | **100%** |

---

## 七、快速启动、演示账号速查与 5 分钟答辩路线

### 7.1 双端快速启动
1. **启动 Web 网页端与共享后端**：
   ```powershell
   cd D:\Desktop\心愿\starwish-bank
   npm run dev
   ```
   浏览器访问 **`http://localhost:5173`**（后端运行于 `http://localhost:3001/api`）。
2. **启动微信小程序端**：使用微信开发者工具导入 **`D:\Desktop\心愿`**，点击「编译」即进入 **🟢 实时同步** 模式（点击「预览」手机扫码自动进入 **🟡 本地演示** 模式）。

### 7.2 内置测试账号速查（登录界面本身隐藏，仅供答辩测试）
统一密码：**`1234`** ｜ 默认家庭邀请码：**`886620`**
- 家庭管理员：`admin`（ID `100001`）｜ 小明：`xiaoming`（ID `100002`）｜ 妈妈：`mama`（ID `100003`）｜ 奶奶：`nainai`（ID `100006`，默认老年模式）｜ 未加好友伙伴小天：`xiaotian`（ID `100011`）。

### 7.3 推荐 5 分钟答辩演示路线
1. **0:00 - 1:00｜注册、建家庭与隐私隔离**：展示独立登录/注册页（无账号列表暴露），快速演示注册新成员自动生成 6 位 ID、创建家庭成为默认管理员，再切换登录 `xiaoming`。
2. **1:00 - 2:00｜实物照片商城与 6 位 ID 加好友**：展示小明首页 278 分与 4 款高清实物玩具照片（乐高 93%）；打开「🤝 加好友」同意小乐申请，并输入 `100011` 向小天发起好友申请。
3. **2:00 - 3:10｜父母打分 + 私聊互动卡片**：退出登录切入 `mama`，为小明打分 +15 分并确认发奖；打开「💬 私聊/群聊」展示打分与发奖自动生成的彩色互动卡片，并演示新建家庭/伙伴群聊。
4. **3:10 - 4:10｜爷爷奶奶老年模式与限额保护**：登录 `nainai` 展示默认开启的老年大字模式及顶部一键开关，演示点赞、快捷夸夸与 +5 加分触发每日 10 分上限拦截。
5. **4:10 - 5:00｜小程序真机同步/离线双模展示**：在微信开发者工具与手机扫码端同时展示与 Web 端一致的完整交互与家庭管理员授权后台。

---

## 八、项目总结与未来迭代规划

### 8.1 项目总结
《星愿积分屋》新版系统完成了从“教学演示原型”向“真实家庭可用产品”的跨越：在隐私安全上实现了独立注册登录与家庭关系绑定；在人文关怀上落地了长辈老年模式与每日防溺爱限额；在社交互动上打通了 6 位 ID 双向好友、私聊奖励卡片推送与多群聊体系；在工程交付上以零原生依赖架构实现了 Web 端与微信小程序端的双端协同与 67 项 100% 测试通过。

### 8.2 未来演进方向
1. **云端部署与 WebSocket 实时推送**：接入云托管 HTTPS 域名与 WebSocket，实现手机真机实时同步聊天与积分变动提醒。
2. **多子女独立账本隔离**：按 `family_id + child_id` 维度扩展，支持二胎/多胎家庭为每个孩子维护独立心愿商城与成长曲线。
3. **语音播报与拍照打卡**：在长辈老年模式中引入语音播报与语音转文字夸夸，支持孩子上传作业/运动实拍照片。
