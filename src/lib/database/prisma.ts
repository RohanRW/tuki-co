import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  sqliteTuned: boolean | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

// Tune SQLite for non-blocking concurrent reads (WAL) + busy retry queue + RAM page cache
if (!globalForPrisma.sqliteTuned && (process.env.DATABASE_URL ?? '').startsWith('file:')) {
  globalForPrisma.sqliteTuned = true;
  void (async () => {
    try {
      await prisma.$queryRawUnsafe('PRAGMA journal_mode = WAL;');
      await prisma.$queryRawUnsafe('PRAGMA busy_timeout = 5000;');
      await prisma.$queryRawUnsafe('PRAGMA synchronous = NORMAL;');
      await prisma.$queryRawUnsafe('PRAGMA cache_size = -32000;');
      await prisma.$queryRawUnsafe('PRAGMA temp_store = MEMORY;');
    } catch {
      // Safe fallback if connection is not yet ready or non-SQLite provider
    }
  })();
}
