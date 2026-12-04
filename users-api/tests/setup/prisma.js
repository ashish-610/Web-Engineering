// tests/setup/prisma.js
import { execSync } from 'node:child_process';
import { createPrisma } from '../../src/db/prisma.js';

export async function resetTestDb() {
  const url = process.env.TEST_DATABASE_URL
    ?? 'postgres://users:users@127.0.0.1:5432/users_api_test';
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'inherit',
  });
  const prisma = createPrisma();
  // PrismaClient reads DATABASE_URL from env — set it before createPrisma, or use datasources override:
  // new PrismaClient({ datasources: { db: { url } } })
  await prisma.user.deleteMany();
  return prisma;
}