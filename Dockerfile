# CloudBase CLI 使用根目录 Dockerfile；本文件与根目录副本保持同步
# 家庭点菜 - 服务端镜像
# 构建（在仓库根目录执行）：docker build -f deploy/Dockerfile -t family-menu-server:1.0.0 .
# 说明：镜像内使用 MySQL 版 Prisma Schema（生产环境），本地开发仍用 SQLite。

FROM node:22-alpine AS builder
RUN apk add --no-cache openssl libc6-compat
WORKDIR /app
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable && corepack prepare pnpm@12.14.0 --activate

# 先复制依赖清单，利用层缓存
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/server/package.json ./apps/server/package.json
COPY apps/miniprogram/package.json ./apps/miniprogram/package.json

RUN pnpm install --frozen-lockfile --filter "@family-menu/server..." --config.confirmModulesPurge=false

# 复制服务端源码并构建
COPY apps/server ./apps/server
RUN cd apps/server \
 && node scripts/sync-schema.mjs \
 && npx prisma generate --schema prisma/schema.mysql.prisma \
 && npx nest build

FROM node:22-alpine AS runner
RUN apk add --no-cache openssl libc6-compat curl
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=80
ENV UPLOAD_DIR=/app/uploads

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/server/node_modules ./apps/server/node_modules
COPY --from=builder /app/apps/server/dist ./apps/server/dist
COPY --from=builder /app/apps/server/prisma ./apps/server/prisma
COPY --from=builder /app/apps/server/package.json ./apps/server/package.json
COPY --from=builder /app/apps/server/scripts ./apps/server/scripts
COPY --from=builder /app/apps/server/uploads/seed ./apps/server/uploads/seed
COPY deploy/docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh && mkdir -p /app/uploads

# 把内置的种子图片放进上传目录，否则种子菜品的图片会 404。
# 注意：容器文件系统是临时的，用户自己上传的图片重启后会丢，
# 正式使用请按 docs/deployment.md 3.7 换成对象存储。
RUN mkdir -p /app/uploads && cp -r /app/apps/server/uploads/seed /app/uploads/seed

WORKDIR /app/apps/server
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fsS http://127.0.0.1:${PORT}/health || exit 1

CMD ["/app/docker-entrypoint.sh"]
