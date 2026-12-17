import { PrismaClient } from '@prisma/client';
import { seedRbacCatalog } from '../src/config/seedRbac.js';

const prisma = new PrismaClient();

seedRbacCatalog(prisma)
  .then(() => {
    console.log('Seeded canonical AdminFlow roles and permissions.');
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
