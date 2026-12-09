/**
 * 生成生产用 MySQL 版 Prisma Schema。
 * 原因：Prisma 的 datasource provider 不支持环境变量，因此开发用 SQLite、生产用 MySQL 时需要两份 schema。
 * 用法：node scripts/sync-schema.mjs  然后  prisma db push --schema prisma/schema.mysql.prisma
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'prisma', 'schema.prisma');
const target = join(root, 'prisma', 'schema.mysql.prisma');

const content = readFileSync(source, 'utf8').replace(
  /datasource db \{[^}]*\}/,
  `datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}`,
);

writeFileSync(target, content, 'utf8');
console.log('已生成 prisma/schema.mysql.prisma（provider = mysql）');
