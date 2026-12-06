import { PrismaClient } from '@prisma/client';
import { importProducts } from './import-products';

const prisma = new PrismaClient();
importProducts(prisma)
  .catch((error) => { console.error(error); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
