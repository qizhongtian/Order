# 接口清单

- 基础路径：`/api/v1`
- 鉴权：除登录与健康检查外，全部需要 `Authorization: Bearer <token>`
- 统一响应：`{ "code": "SUCCESS", "message": "ok", "data": ..., "requestId": "..." }`
- 错误响应：HTTP 状态码 + `{ "code": "FORBIDDEN", "message": "没有操作权限", "data": null, "requestId": "..." }`
- 在线文档（开发环境）：`http://localhost:3000/api/docs`

## 鉴权与用户

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/auth/wechat-login` | 微信登录，入参 `{ code, devId?, nickname?, avatarUrl? }` |
| POST | `/auth/logout` | 退出（客户端清 token） |
| GET | `/users/me` | 当前用户资料 |
| PATCH | `/users/me` | 修改昵称、头像 |

## 家庭

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/families` | 创建家庭（自动成为 OWNER，初始化 8 个默认分类） |
| GET | `/families` | 我加入的家庭 |
| GET | `/families/:id` | 家庭详情（含 myRole） |
| PATCH | `/families/:id` | 修改资料（管理员） |
| GET | `/families/:id/home` | 首页聚合数据（成员、进行中活动、推荐、最近点过） |
| GET | `/families/:id/members` | 成员列表 |
| POST | `/families/:id/invites` | 生成邀请码（管理员，明文只返回一次，48h 有效） |
| POST | `/families/join` | 凭邀请码加入 |
| PATCH | `/families/:id/members/:memberId` | 修改成员角色（管理员） |
| DELETE | `/families/:id/members/:memberId` | 移出成员 / 退出家庭 |
| POST | `/families/:id/transfer-owner` | 移交所有权 |

## 分类

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/families/:familyId/categories` | 分类列表（含菜品数） |
| POST | `/families/:familyId/categories` | 新增（管理员） |
| POST | `/families/:familyId/categories/sort` | 排序（管理员，入参 `{ ids: [] }`） |
| PATCH | `/categories/:id` | 修改（管理员） |
| DELETE | `/categories/:id` | 删除（管理员，分类下有菜时拒绝） |

## 菜品

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/families/:familyId/dishes` | 列表，支持 `keyword/categoryId/dishType/spicyLevel/sort/page/pageSize` |
| GET | `/families/:familyId/dishes/recent` | 最近点过 |
| GET | `/families/:familyId/dishes/recommend` | 随机推荐 |
| POST | `/families/:familyId/dishes` | 新增（管理员，含 images/ingredients/steps） |
| GET | `/dishes/:id` | 详情 |
| PATCH | `/dishes/:id` | 修改（管理员，嵌套数据全量覆盖） |
| DELETE | `/dishes/:id` | 软删除（历史快照不受影响） |

## 点菜活动

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/families/:familyId/meals` | 列表，`status` 支持逗号分隔多状态 |
| POST | `/families/:familyId/meals` | 创建（管理员，草稿） |
| POST | `/families/:familyId/meals/from/:sourceMealId` | 复制历史菜单 |
| GET | `/me/meals?type=joined\|created` | 我的点菜记录 |
| GET | `/meals/:id` | 详情（含我的份数、他人选择、可否点菜） |
| PATCH | `/meals/:id` | 修改（管理员，仅草稿/点菜中） |
| POST | `/meals/:id/publish` | 发布（草稿 → 点菜中） |
| POST | `/meals/:id/close` | 截止（点菜中 → 待确认） |
| POST | `/meals/:id/cancel` | 取消 |
| POST | `/meals/:id/complete` | 标记完成（已确认 → 已完成） |
| POST | `/meals/:id/dishes` | 加入候选菜品（管理员） |
| DELETE | `/meals/:id/dishes/:dishId` | 移除候选菜品（管理员） |
| PUT | `/meals/:id/selections` | 提交我的点菜（全量覆盖，事务） |
| GET | `/meals/:id/selections` | 点菜明细 |
| GET | `/meals/:id/my-selections` | 我的点菜 |
| GET | `/meals/:id/summary` | 汇总（按菜品 / 按成员） |
| POST | `/meals/:id/confirm` | 确认菜单，生成快照（管理员） |
| GET | `/meals/:id/snapshots` | 快照列表 |

## 上传

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/uploads` | `multipart/form-data`，字段名 `file`，jpg/png/webp/gif，≤5MB |
| GET | `/static/<filename>` | 访问已上传图片（开发环境由 Node 直接托管） |
| GET | `/health` | 健康检查（不在 `/api/v1` 下） |

## 状态机

```
DRAFT ──publish──> OPEN ──close──> CLOSED ──confirm──> CONFIRMED ──complete──> COMPLETED
  │                  │               │
  └────cancel────────┴───cancel──────┴──cancel──> CANCELLED
```

- 过期自动截止：`OPEN` 且 `deadlineAt < now` 时，读取列表/详情会惰性置为 `CLOSED`，无需定时任务。
- 确认菜单：`OPEN` 需带 `force: true`；`CLOSED` 直接确认。确认时在同一事务内写入快照并改状态。
- 点菜校验：活动必须在 `OPEN`、未过截止时间（管理员例外）、菜品属于本家庭且在候选范围内、
  份数不超过 `maxPerDish`、道数不超过 `maxDishes`。
