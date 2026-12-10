# 今天吃什么 · 微信小程序（全栈）

家庭内部使用的多人协作点菜工具：一起维护菜谱、发起点菜、查看每个人想吃什么、生成菜单汇总。
不含支付、外卖、骑手等复杂功能，专注「今天吃什么」这一件事。

## 技术栈

| 层 | 选型 |
| --- | --- |
| 小程序端 | uni-app + Vue 3 + TypeScript + Pinia |
| 服务端 | NestJS 10 + Prisma 5 + JWT |
| 数据库 | 开发 SQLite（零依赖）／生产 MySQL 8 |
| 部署 | Docker（微信云托管 或 阿里云 ECS） |

## 界面预览

| 首页 | 菜谱 | 点菜详情 |
| --- | --- | --- |
| ![](docs/screenshots/01-home.png) | ![](docs/screenshots/02-dishes.png) | ![](docs/screenshots/03-meal-detail.png) |

| 菜单汇总 | 我的 | 创建家庭 |
| --- | --- | --- |
| ![](docs/screenshots/04-summary.png) | ![](docs/screenshots/05-mine.png) | ![](docs/screenshots/06-setup.png) |

> 截图来自 H5 预览通道（与小程序共用同一套 Vue 页面），由 `scripts/shot.mjs` 在 390×844 视口下自动截取；
> 菜品图为项目内置的占位插画。

## 目录结构

```
Order/
├─ apps/
│  ├─ server/                 服务端（NestJS）
│  │  ├─ prisma/
│  │  │  ├─ schema.prisma        数据模型（SQLite，本地开发）
│  │  │  ├─ schema.mysql.prisma  生产用 MySQL 版（由脚本生成）
│  │  │  └─ seed.ts              演示数据
│  │  └─ src/
│  │     ├─ common/            统一响应、异常、鉴权、家庭权限、审计
│  │     ├─ modules/           auth / users / families / categories / dishes / meals / uploads
│  │     └─ prisma/
│  └─ miniprogram/            小程序端（uni-app）
│     └─ src/
│        ├─ api/               请求封装（支持 HTTP 与云托管双模式）
│        ├─ components/        AppDishCard / AppMealCard / AppSheet 等
│        ├─ pages/             17 个页面
│        ├─ stores/            Pinia（user / family）
│        └─ utils/format.ts    状态、日期、配色等展示逻辑
├─ deploy/                    Dockerfile、compose、Nginx、生产环境变量模板
├─ docs/                      部署方案与接口说明
└─ scripts/                   资源生成、冒烟测试、H5 预览与截图、一键启动脚本
```

## 快速开始

```bash
# 1. 安装依赖
pnpm install

# 2. 初始化数据库并写入演示数据
pnpm --filter @family-menu/server db:push
pnpm --filter @family-menu/server db:seed

# 3. 启动服务端（http://localhost:3000，接口文档 /api/docs）
pnpm dev:server

# 4. 另开一个终端，构建小程序
pnpm build:mp
```

### 一键跑起来（推荐）

双击项目根目录的 **`scripts/start-mp.bat`**：脚本会检查（必要时拉起）服务端、必要时重新构建小程序，
再调用微信开发者工具打开项目。

> 命令行打开项目要求 `appid` 是**真实 AppID**。没有 AppID 时（`touristappid`）命令行会报
> `不存在此 AppID`，此时脚本会把开发者工具启动起来并提示路径，手动「导入项目」并选择
> **测试号 / 无 AppID** 即可。

手动方式也一样：小程序产物在 `apps/miniprogram/dist/build/mp-weixin`，
用开发者工具「导入项目」选择这个目录即可。
首次打开请确认**详情 → 本地设置 → 不校验合法域名、web-view、TLS 版本以及 HTTPS 证书**已勾选
（构建产物里的 `project.config.json` 已预置 `urlCheck: false`，一般无需再改）。

开发时也可以用 `pnpm dev:mp` 监听编译，改代码后开发者工具会自动刷新。

> 没有 AppID 时 `manifest.json` 里的 `appid` 保持 `touristappid` 即可（游客模式），
> 本地调试登录走 `devId` 模拟，不依赖 `code2session`。

想在浏览器里快速看页面效果（不装开发者工具也行）：

```bash
pnpm build:h5
node scripts/preview-h5.mjs 5174   # 打开 http://localhost:5174
```

H5 与小程序共用同一套页面代码，调样式很方便，但最终上线仍以小程序端为准。

### 演示账号

服务端未配置 `WECHAT_APPID` 时进入本地调试模式，用 `devId` 模拟 openid，方便没有 AppID 时开发：

| devId | 昵称 | 角色 |
| --- | --- | --- |
| `demo1` | 爸爸 | 家庭创建者 |
| `demo2` | 妈妈 | 成员 |
| `demo3` | 小雨 | 成员 |

小程序端会自动生成并持久化一个 devId，所以同一台设备重复登录仍是同一个用户。
想在开发者工具里切换演示账号，清掉 Storage 里的 `fm_dev_id` 与 `fm_token` 即可。

首次进入「创建家庭」页时，下方有一个 **「先看看演示数据 →」** 入口，
点一下即以 `demo1`（爸爸）登录并进入「温暖小家」，可以直接看到有数据的首页、点菜活动和历史菜单。
这个入口由 `apps/miniprogram/src/config.ts` 里的 `DEMO_DEV_ID` 控制，**正式上线前置为空字符串**。

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `pnpm dev:server` | 服务端开发模式（热重载） |
| `pnpm build:server` | 编译服务端 |
| `pnpm dev:mp` | 小程序监听编译 |
| `pnpm build:mp` | 小程序生产构建 |
| `pnpm db:seed` | 重建演示数据（会清空当前库） |
| `scripts/start-mp.bat` | 一键启动：服务端 + 小程序构建 + 打开开发者工具 |
| `node scripts/preview-h5.mjs 5174` | 本地预览 H5 构建产物 |
| `node scripts/shot.mjs <url> <out.png>` | 无头 Chrome 截图（支持 `--click` 点击、`--full` 整页） |
| `node scripts/use-cloudrun.mjs` | 切换云托管模式 / `--local` 切回本地，并自动构建 |
| `node scripts/smoke-test.mjs` | 接口冒烟测试（33 项，需服务端已启动） |
| `node scripts/gen-assets.mjs` | 重新生成占位图与 TabBar 图标 |

## 已实现的功能

- 微信登录（含无 AppID 的本地调试模式）、JWT 鉴权
- 家庭创建 / 邀请码加入（HMAC 哈希存储、48 小时有效、使用次数上限）/ 角色权限（创建者、管理员、成员、只读）
- 家庭数据强隔离：所有 `familyId` 读写都经 `FamilyAccessService` 校验
- 菜品分类管理、菜品 CRUD（软删除）、食材与步骤、图片上传
- 点菜活动全生命周期：草稿 → 点菜中 → 待确认 → 已确认 → 已完成 / 已取消
- 成员点菜（份数 + 备注、份数上限、候选菜品校验、事务提交）
- 菜单汇总（按菜品 / 按成员）、管理员调整份数、确认后生成快照
- 历史菜单复制、审计日志、统一错误码与 requestId

## 部署上线

**逐步操作手册见 [docs/go-live.md](docs/go-live.md)**（云托管路线，从建环境到提交审核）。
**备案审核期间能做什么见 [docs/waiting-for-icp.md](docs/waiting-for-icp.md)**（哪些能并行、哪些必须等）。
**公众平台填表资料见 [docs/mp-submission.md](docs/mp-submission.md)**（名称、简介、类目、隐私指引、审核备注，可直接复制）。
三种部署方式的对比与取舍见 [docs/deployment.md](docs/deployment.md)。

一句话结论：**个人主体、家庭内部使用，推荐微信云托管**（免域名、免域名备案、免运维、按量计费）；
已有备案域名或想长期自己掌控服务器，再选阿里云 ECS。

切换小程序到云托管模式（一条命令，会自动关掉演示入口并重新构建）：

```bash
node scripts/use-cloudrun.mjs --env <环境ID> --appid <AppID> --asset <图片域名>
node scripts/use-cloudrun.mjs --local    # 切回本地
```

## 注意事项

- 小程序**本身**必须完成小程序备案（在微信公众平台提交），这与后端部署在哪无关。
- 服务类目建议选「工具」类，不要选餐饮外卖类（会要求食品经营许可）。
- 图片目前存本机 `uploads/` 目录，云托管容器重启会丢失。正式使用建议换成对象存储（COS/OSS），
  或给容器挂载持久化存储。
- `ALLOW_DEV_LOGIN` 生产环境必须为 `false`，否则任何人都能伪造身份登录。
