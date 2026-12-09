#!/bin/sh
set -e

echo "[entrypoint] 启动家庭点菜服务..."

# 首次部署时自动建表。已稳定运行后建议设置 SKIP_DB_PUSH=true，改为发布前单独执行。
if [ "${SKIP_DB_PUSH}" != "true" ]; then
  echo "[entrypoint] 同步数据库结构 (prisma db push)..."
  npx prisma db push --schema prisma/schema.mysql.prisma --skip-generate || {
    echo "[entrypoint] 数据库同步失败，请检查 DATABASE_URL 与数据库连通性" >&2
    exit 1
  }
fi

# 演示数据仅在显式开启时写入，避免生产环境被覆盖
if [ "${RUN_SEED}" = "true" ]; then
  echo "[entrypoint] 写入演示数据..."
  npx ts-node prisma/seed.ts || echo "[entrypoint] 演示数据写入失败（忽略）"
fi

exec node dist/main.js
