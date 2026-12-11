#!/bin/sh
set -e

echo "[entrypoint] 启动个人菜谱服务..."

# 微信云托管会注入 MYSQL_ADDRESS / MYSQL_USERNAME / MYSQL_PASSWORD 三个变量。
# 如果没手动配 DATABASE_URL，这里自动拼一个，省掉手动拼连接串的步骤。
if [ -z "${DATABASE_URL}" ] && [ -n "${MYSQL_ADDRESS}" ] && [ -n "${MYSQL_PASSWORD}" ]; then
  DB_USER="${MYSQL_USERNAME:-root}"
  DB_NAME="${MYSQL_DATABASE:-family_menu_personal}"
  export DATABASE_URL="mysql://${DB_USER}:${MYSQL_PASSWORD}@${MYSQL_ADDRESS}/${DB_NAME}"
  echo "[entrypoint] 已根据 MYSQL_ADDRESS 自动生成 DATABASE_URL"
fi

if [ -z "${DATABASE_URL}" ]; then
  echo "[entrypoint] 缺少 DATABASE_URL：请在环境变量里配置，或配置 MYSQL_ADDRESS/MYSQL_USERNAME/MYSQL_PASSWORD" >&2
  exit 1
fi

if [ "${PUBLIC_BASE_URL}" = "AUTO" ] || [ -z "${PUBLIC_BASE_URL}" ]; then
  export PUBLIC_BASE_URL="http://127.0.0.1:${PORT:-80}"
  echo "[entrypoint] PUBLIC_BASE_URL 未固定，接口将返回相对/内网地址（适合 cloudrun 模式）"
fi

# 首次部署时自动建表。已稳定运行后建议设置 SKIP_DB_PUSH=true，改为发布前单独执行。
if [ "${SKIP_DB_PUSH}" != "true" ]; then
  echo "[entrypoint] 同步数据库结构 (prisma db push)..."
  /app/apps/server/node_modules/.bin/prisma db push --schema prisma/schema.mysql.prisma --skip-generate || {
    echo "[entrypoint] 数据库同步失败，请检查 DATABASE_URL 与数据库连通性" >&2
    exit 1
  }
fi

# 演示数据仅在显式开启时写入，避免生产环境被覆盖。
# 云托管可以用「一次性任务」跑：RUN_SEED=true，跑完把该变量删掉。
if [ "${RUN_SEED}" = "true" ]; then
  echo "[entrypoint] 写入演示数据..."
  /app/apps/server/node_modules/.bin/ts-node prisma/seed.ts || echo "[entrypoint] 演示数据写入失败（忽略）"
fi

exec node dist/main.js

