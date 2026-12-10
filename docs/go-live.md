# 往小程序上部署（云托管路线 · 逐步操作）

> 面向「已跑通本地，准备正式上线」的场景。  
> 本地当前用的是 SQLite + `localhost:3000`，上线要同时改**后端落点**和**小程序指向**。

---

## 0. 先分清三件事

很多人卡住是因为把这三件事混在一起：

| 名词            | 是什么                   | 谁来做              |
| ------------- | --------------------- | ---------------- |
| **小程序备案**     | 小程序这个「产品」在工信部备案       | 微信公众平台提交，1~5 工作日 |
| **域名 ICP 备案** | 域名备案（7~20 工作日）        | **云托管路线完全不需要**   |
| **服务器部署**     | 把 NestJS + MySQL 跑在云上 | 云托管控制台点几下        |

云托管的优势就在这里：小程序通过 `wx.cloud.callContainer` 走微信内网调你的服务，  
**不需要域名，也就不需要域名 ICP 备案**。你需要做的只有「小程序备案 + 部署」。

---

## 1. 一张图看清最终形态

```
┌──────────────┐   callContainer(内网)   ┌────────────────────┐
│  微信小程序   │ ──────────────────────> │  云托管容器         │
│  (已发布)     │     无需域名/备案        │  NestJS :80         │
└──────────────┘                          └─────────┬──────────┘
       │                                            │ 内网
       │ <image src=https>                          ▼
       │                                    ┌────────────────┐
       └──────────── 图片需 https 地址 ────> │  云托管 MySQL   │
                （见第 6 节，最容易漏）        └────────────────┘
```

关键点：**接口走内网（不用域名），图片走公网（必须有 https 地址）**。  
两件事分开配，别指望一个地址解决所有问题。

---

## 2. 前置条件（缺一不可）

- [ ] 小程序 **AppID**（`wx` 开头）与 **AppSecret**  
  路径：公众平台 → 开发管理 → 开发设置
- [ ] 小程序**已完成备案**（否则最后无法提交审核，但可以先部署联调）
- [ ] 微信云托管账号（用小程序管理员扫码登录即可，无需单独注册）

---

## 3. 部署后端到云托管

> ⚠️ **先看这条**：控制台首页会让你「选择模板」（Express / Spring Boot / Django / Flask…）。  
> 那是**从零创建示例服务**用的，你的项目已有完整代码和 `Dockerfile`，**一个都不要选**。  
> 正确入口在左侧菜单：「服务管理」→「新建服务」→ 选「代码仓库」。

### 3.1 建环境

1. 打开 <https://cloud.weixin.qq.com/>，小程序管理员扫码
2. 新建环境 → 计费方式 **按量计费** → 地域选上海或广州
3. 记下 **环境 ID**（形如 `prod-1g2h3j4k5l6m`）

> 首个环境通常有 3 个月免费额度，先跑起来看效果没问题。

### 3.2 建 MySQL（从零开始）

控制台 →「数据库」→ **新建 MySQL**。

| 配置项   | 填什么                                                          |
| ----- | ------------------------------------------------------------ |
| 实例规格  | 最低配即可（1 核 0.5G / 20G 存储）                                      |
| 数据库名  | `family_menu`（必须和 `MYSQL_DATABASE` 一致，或用默认值）                 |
| 字符集   | `utf8mb4`（菜品名会有 emoji，`utf8` 存不下）                            |
| 用户名   | `root` 或新建专用账号                                               |
| 密码    | **记下来**，等下要填环境变量                                            |
| 外网访问  | **关闭**（服务在同一个环境内，走内网即可，开了反而多一个暴露面）                           |

建好后云托管会往容器里注入三个变量：  
`MYSQL_ADDRESS` / `MYSQL_USERNAME` / `MYSQL_PASSWORD`。

**我已经在 `deploy/docker-entrypoint.sh` 里加了自动拼接**：  
只要这三个变量存在，就不用手写 `DATABASE_URL`。

> 如果你的库名不是 `family_menu`，额外加一个 `MYSQL_DATABASE=<你的库名>`。
> 这套 `MYSQL_*` 是云托管的标准注入变量，**不要在控制台手动重复创建**，同名会冲突。

### 3.3 建服务（从代码仓库拉）

控制台 →「服务管理」→「新建服务」→ 部署方式选 **代码仓库**。

#### ① 先授权 GitHub

- 点「绑定代码仓库」→ 选 GitHub → 弹出 OAuth 授权页 → 授权 `qizhongtian/Order`
- 只勾这一个仓库即可（最小权限原则）
- 授权后回到控制台，仓库列表里应该能看到 `Order`

> 如果列表是空的，检查是不是授权给了个人账号而不是组织，或者刷新页面重新拉取。

#### ② 填服务配置

| 配置项           | 填什么                                          |
| ------------- | -------------------------------------------- |
| 服务名称          | `family-menu`                                |
| 代码仓库          | `qizhongtian/Order`                          |
| 分支            | `master`                                     |
| **代码根目录**     | `/`（**必须是仓库根**，因为有 `pnpm-workspace.yaml`）    |
| **Dockerfile 路径** | `deploy/Dockerfile`                          |
| 监听端口          | `80`（和 `Dockerfile` 里的 `EXPOSE 80` 对应）        |
| 最小实例数         | `0`（省钱，冷启动 3~5 秒）                            |
| 最大实例数         | `1`                                          |
| CPU / 内存      | `0.25 核 / 0.5G` 起步                           |

> **代码根目录填错是这个环节最常见的失败原因。**
> 填成 `apps/server` 会导致 `pnpm install` 找不到 workspace，构建直接挂掉。
> 判断依据：那一层要有 `pnpm-workspace.yaml`、`pnpm-lock.yaml`、`deploy/` 三个东西。

#### ③ 触发首次构建

配好点「部署」。平台会拉代码 → `docker build -f deploy/Dockerfile` → 推镜像 → 起容器。  
首次约 5~8 分钟（要装整棵依赖树）。

构建完成后修改代码只需 `git push` 到 `master`，平台自动重新构建，不用再回来点。

### 3.4 环境变量（照抄）

在服务详情 →「环境变量」里逐个添加：

```
NODE_ENV          = production
PORT              = 80
JWT_SECRET        = <openssl rand -hex 32 生成>
JWT_EXPIRES_IN    = 30d
WECHAT_APPID      = wx你的AppID
WECHAT_SECRET     = 你的AppSecret
ALLOW_DEV_LOGIN   = false          ← 必须是 false
UPLOAD_DIR        = /app/uploads
PUBLIC_BASE_URL   = <见 3.5>
```

生成 `JWT_SECRET`（本地执行，把输出贴进去）：

```bash
openssl rand -hex 32
# Windows 没装 openssl 就用这条：
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**不要**手动填 `DATABASE_URL`，让它由 `MYSQL_*` 自动拼（除非你的库不在云托管内网）。

> `ALLOW_DEV_LOGIN=false` 漏填的后果：服务端仍会拒绝调试登录（代码里有生产环境硬兜底），
> 但会把真实报错藏在日志里，前端只看到 503，排查时容易绕远路。
> 顺带一提，这个兜底是我在提交 `92deaa5` 里加的——之前如果误设 `true`，生产环境能直接拿 `dev_xxx` 当 openid 登录。

### 3.5 PUBLIC_BASE_URL 怎么填

它只影响**上传后返回的图片地址**。

- 有对外的 https 图片域名 → 填域名，例如 `https://img.example.com`
- 暂时没有 → 填云托管给的**默认公网域名**（形如 `https://xxx.ap-shanghai.app.tcloudbase.com`）  
  ⚠️ 官方说明默认域名仅适合测试，长期请按第 6 节换 COS

> **cloudrun 模式下可以先不填。** 入口脚本会在为空时兜底成 `http://127.0.0.1:80`，
> 接口返回相对路径，小程序端 `UPLOAD_URL` 会自己拼上正确的 asset 前缀。
> 真正需要它的是「在小程序外部访问图片」的场景（比如你把链接发给别人）。

### 3.6 首次部署

代码推上去后，容器会依次执行：

1. `prisma db push` 建表（用的是 `schema.mysql.prisma`，MySQL 版）
2. `node dist/main.js`

等状态变「运行中」，在控制台点「公网访问」打开域名，访问 `/health`：

```bash
curl https://<公网域名>/health
# 期望：{"code":"SUCCESS","message":"ok","data":{"status":"ok",...}}
```

返回 `SUCCESS` 就说明数据库连上了、服务起来了。  
如果返回 502/504，说明容器没起来，去「日志」页看，通常是数据库连不上或环境变量拼错。

> 如果要灌演示数据：加一个临时环境变量 `RUN_SEED=true`，触发一次部署，跑完删掉该变量再部署一次。  
> 生产环境不要留着，否则每次发布都会把种子数据写一遍。

### 3.7 建表稳定后

加 `SKIP_DB_PUSH=true`，避免每次发布都跑结构同步。

这一步不是必须，但 `db push` 每次发布都会连一次库、比对全表结构，发布耗时会多 10~20 秒，
而且如果哪次 schema 改得不兼容，会在发布阶段直接失败。表结构稳定后关掉更干净。

### 3.8 常见报错对照

| 现象 | 大概率原因 | 怎么办 |
| --- | --- | --- |
| 构建失败，日志有 `ERR_PNPM_NO_LOCKFILE` | 代码根目录填成了子目录 | 改回仓库根 `/` |
| 构建失败，`pnpm-workspace.yaml` 找不到 | 同上 | 同上 |
| 构建成功但容器反复重启 | `DATABASE_URL` 没拼上 | 检查 `MYSQL_ADDRESS`/`MYSQL_PASSWORD` 是否存在 |
| `/health` 返回 502 | 端口不对 | 确认「监听端口」是 `80`，`PORT` 也是 `80` |
| 日志有 `P1001: Can't reach database` | MySQL 没建好或不在同环境 | 检查实例状态，确认没开外网限制 |
| 日志有 `P1000: Authentication failed` | 密码错了 | 重置 MySQL 密码并同步更新环境变量 |
| 小程序调接口报 `env check invalid` | 环境 ID 填错 | 用第 4 节脚本重新写一次 |
| 图片全部 404 | 容器重启后 uploads 丢了 | 正常现象，按第 6 节接对象存储 |

---

## 4. 切换小程序到云托管模式（一条命令）

**这一步我已经做成脚本了**，不用手改代码：

```bash
node scripts/use-cloudrun.mjs \
  --env prod-1g2h3j4k5l6m \
  --appid wx1234567890abcdef \
  --asset https://你的图片域名
```

它会：

1. `config.ts` 里 `API_MODE` → `'cloudrun'`
2. 填入 `CLOUD_RUN.env` 与 `service`
3. **把 `DEMO_DEV_ID` 置空**（关掉演示入口，这步千万别漏）
4. `manifest.json` 的 `appid` 换成真实 AppID
5. 自动跑 `pnpm build:mp`

想切回来：

```bash
node scripts/use-cloudrun.mjs --local
```

---

## 4.5 部署前自检（强烈建议）

推代码之前跑一下，把云托管构建阶段才会暴露的问题提前抓出来——
云上一次构建失败要等 3~5 分钟才知道，本地几秒就查完。

```bash
pnpm preflight
```

检查项包括：

| 类别 | 具体内容 |
| --- | --- |
| 构建根目录 | `pnpm-workspace.yaml` / `pnpm-lock.yaml` / `package.json` 是否都在仓库根 |
| Dockerfile | 每个 `COPY` 的源在本地是否存在（跳过 `--from=` 的镜像内路径） |
| 入口脚本 | 是否处理 `MYSQL_ADDRESS`、换行符是否为 LF（CRLF 会让容器报 bad interpreter） |
| Prisma | 本地 sqlite / 生产 mysql 两份 schema 是否齐全 |
| 上线开关 | `API_MODE` 是否已切 cloudrun、`DEMO_DEV_ID` 是否已清空 |
| 仓库卫生 | 是否误提交 `.env` / `dev.db` / `node_modules` / `dist`；种子图是否入库 |
| 构建上下文 | `.dockerignore` 是否忽略 `node_modules` |

退出码非 0 表示有必须修复的问题。想连警告一起卡住用 `pnpm preflight -- --strict`。

当前状态（尚未切换上线模式）会得到两条预期内的提醒：

```
! API_MODE = 'http'         → 上线前需执行 use-cloudrun.mjs 切换
! DEMO_DEV_ID = 'demo1'     → 提交审核前必须置空
```

---

## 5. 上传代码 + 提交审核

1. 开发者工具 → 导入 `apps/miniprogram/dist/build/mp-weixin`
2. 点「上传」→ 填版本号 `1.0.0` 与备注
3. 公众平台 → 版本管理 → **先设为体验版**，自己扫码全流程走一遍：  
   登录 → 建家庭 → 加菜 → 发起点菜 → 换账号点菜 → 确认菜单
4. 没问题后「提交审核」，1~7 天出结果
5. 通过后点「发布」

### 提交审核前检查

- [ ] 服务类目：**工具 → 效率**（不要选餐饮外卖，会要食品经营许可证）
- [ ] 用户隐私保护指引已填：头像、昵称、相册
- [ ] 小程序备案已通过
- [ ] `ALLOW_DEV_LOGIN=false`
- [ ] `DEMO_DEV_ID` 为空（用第 4 节脚本会自动处理）

---

## 6. 最容易被忘的一步：图片

容器的文件系统是**临时**的，重新发布后 `uploads/` 里的图片全丢。  
而且默认公网域名不适合长期做上传入口。

三种解法（详细对比见 `docs/deployment.md` 3.7）：

| 方案      | 成本          | 改动                                        |
| ------- | ----------- | ----------------------------------------- |
| 腾讯云 COS | 家庭用量每月几毛~几元 | 改 `uploads.controller.ts` + `api/dish.ts` |
| 云开发存储   | 免费额度内 0 元   | 小程序端换 `wx.cloud.uploadFile`               |
| 绑定备案域名  | 需要备案域名      | 只改环境变量                                    |

**上线初期如果菜品图不多**，可以先接受「图片偶尔 404，重新上传即可」，  
但正式给家人用之前建议至少接上 COS 或云开发存储。

---

## 7. 数据怎么迁（SQLite → MySQL）

现在的本地数据在 `apps/server/prisma/dev.db`，**不能直接搬**（结构方言不同）。  
但因为是 Prisma，字段一一对应，用双客户端读写即可：

```
读 SQLite（另一个 PrismaClient，指向 dev.db）
  → upsert 到 MySQL（线上 DATABASE_URL）
```

注意迁移顺序（外键）：`users → families → family_members → dish_categories → dishes
→ 相关子表 → meals → meal_participants → meal_dishes → meal_selections → meal_dish_snapshots`。

如果线上本来就打算从零开始（家人自己重新建家庭、重新加菜），**这一步可以跳过**，  
直接部署即可，`db push` 会建好空表。

---

## 8. 这次为部署补的代码改动

| 文件                               | 改动                                                                                          | 为什么                                                |
| -------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `deploy/docker-entrypoint.sh`    | 自动用 `MYSQL_ADDRESS/USERNAME/PASSWORD` 拼 `DATABASE_URL`；缺连接串时明确报错退出                          | 云托管只注入这三个变量，原来必须手拼                                 |
| 同上                               | `PUBLIC_BASE_URL` 为空时自动兜底为内网地址                                                              | 避免返回 `undefined/static/xx`                         |
| `deploy/docker-compose.yml`      | 给 `PUBLIC_BASE_URL` 加了注释说明                                                                  | 之前容易误填成容器名 `api`                                   |
| `apps/miniprogram/src/config.ts` | `UPLOAD_URL` 按模式区分：http 走 `API_BASE_URL/uploads`，cloudrun 走 `ASSET_BASE_URL/api/v1/uploads` | 原来固定拼 `/uploads`，没带 `/api/v1`，且 cloudrun 下会退化成相对路径 |
| `scripts/use-cloudrun.mjs`       | 新增一键切换脚本                                                                                    | 手改 4 处配置容易漏（尤其忘关 `DEMO_DEV_ID`）                    |
| `scripts/preflight.mjs`          | 新增部署前自检（构建根目录 / COPY 源 / 换行符 / 上线开关 / 仓库卫生）                                                | 云上构建失败反馈慢，本地可秒级发现                                   |
| 本文档 3.3 节                       | 部署方式由「本地代码上传」改为「代码仓库拉取」，补 GitHub 授权与代码根目录说明                                         | 实际采用的是仓库拉取，旧说明代码根目录易填错                              |

---

## 9. 上线后的日常

- **看日志**：云托管控制台 → 服务 → 日志，报错先看这里
- **改代码重新发**：`git push origin master` → 平台自动构建 → 滚动更新（约 3~5 分钟）
- **数据库备份**：控制台有自动备份，建议开启；重要节点手动导出
- **成本**：0.25 核常驻约 10 元/月 + MySQL 固定月费，家庭规模几十元/月

> 建议在 GitHub 仓库设置里，把 `master` 分支加一个「构建状态」检查，
> 或者干脆本地 `pnpm build` 过了再推——云托管一次构建失败不会影响线上，
> 但会多等 5 分钟才知道挂了。
