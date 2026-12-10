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

### 3.1 建环境

1. 打开 <https://cloud.weixin.qq.com/>，小程序管理员扫码
2. 新建环境 → 计费方式 **按量计费** → 地域选上海或广州
3. 记下 **环境 ID**（形如 `prod-1g2h3j4k5l6m`）

> 首个环境通常有 3 个月免费额度，先跑起来看效果没问题。

### 3.2 建 MySQL

控制台 →「数据库」→ 新建 MySQL（最小规格）→ 库名填 `family_menu`，字符集 `utf8mb4`。

建好后云托管会往容器里注入三个变量：  
`MYSQL_ADDRESS` / `MYSQL_USERNAME` / `MYSQL_PASSWORD`。

**我已经在 `deploy/docker-entrypoint.sh` 里加了自动拼接**：  
只要这三个变量存在，就不用手写 `DATABASE_URL`。

### 3.3 建服务

控制台 →「服务管理」→ 新建服务：

| 配置项        | 填什么                                |
| ---------- | ---------------------------------- |
| 服务名称       | `family-menu`                      |
| 部署方式       | **本地代码上传**（不用装 Docker）             |
| 代码目录       | 仓库根目录（有 `pnpm-workspace.yaml` 那一层） |
| Dockerfile | `deploy/Dockerfile`                |
| 监听端口       | `80`                               |
| 最小实例数      | `0`（省钱，冷启动几秒）                      |
| 最大实例数      | `1`                                |

### 3.4 环境变量（照抄）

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

**不要**手动填 `DATABASE_URL`，让它由 `MYSQL_*` 自动拼（除非你的库不在云托管内网）。

### 3.5 PUBLIC_BASE_URL 怎么填

它只影响**上传后返回的图片地址**。

- 有对外的 https 图片域名 → 填域名，例如 `https://img.example.com`
- 暂时没有 → 填云托管给的**默认公网域名**（形如 `https://xxx.ap-shanghai.app.tcloudbase.com`）  
  ⚠️ 官方说明默认域名仅适合测试，长期请按第 6 节换 COS

### 3.6 首次部署

上传代码后，容器会依次执行：

1. `prisma db push` 建表（用的是 `schema.mysql.prisma`，MySQL 版）
2. `node dist/main.js`

等状态变「运行中」，访问 `https://<公网域名>/health`，  
返回 `{"code":"SUCCESS",...}` 就成了。

> 如果要灌演示数据：加一个临时环境变量 `RUN_SEED=true`，部署一次，跑完删掉。  
> 生产环境不要留着，否则每次发布都会写一遍种子数据。

### 3.7 建表稳定后

加 `SKIP_DB_PUSH=true`，避免每次发布都跑结构同步。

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

---

## 9. 上线后的日常

- **看日志**：云托管控制台 → 服务 → 日志，报错先看这里
- **改代码重新发**：重新上传 → 平台自动构建 → 滚动更新
- **数据库备份**：控制台有自动备份，建议开启；重要节点手动导出
- **成本**：0.25 核常驻约 10 元/月 + MySQL 固定月费，家庭规模几十元/月
