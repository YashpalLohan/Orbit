import { PrismaClient } from '@prisma/client';
export type { Prisma } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { teamflowPrisma?: PrismaClient };

export const prisma = globalForPrisma.teamflowPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.teamflowPrisma = prisma;
