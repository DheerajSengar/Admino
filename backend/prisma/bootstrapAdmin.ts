import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { seedRbacCatalog } from '../src/config/seedRbac.js';
import { hashPassword } from '../src/utils/password.js';
import { passwordPolicySchema } from '../src/validators/auth.validator.js';

async function main() {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const fullName = process.env.BOOTSTRAP_ADMIN_NAME?.trim() || 'Super Admin';
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;

  if (!email || !password) {
    console.error(
      'Set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD environment variables before running.',
    );
    process.exit(1);
  }

  const passwordCheck = passwordPolicySchema.safeParse(password);
  if (!passwordCheck.success) {
    console.error('Password does not meet policy:', passwordCheck.error.flatten().formErrors);
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    await seedRbacCatalog(prisma);

    const existing = await prisma.admin.findUnique({ where: { email } });
    if (existing) {
      console.log(`Admin "${email}" already exists (id: ${existing.id}).`);
      return;
    }

    const superRole = await prisma.role.findUniqueOrThrow({ where: { code: 'SUPER_ADMIN' } });
    const passwordHash = await hashPassword(password);

    const admin = await prisma.admin.create({
      data: {
        email,
        fullName,
        passwordHash,
        status: 'ACTIVE',
        adminRoles: {
          create: { roleId: superRole.id },
        },
      },
    });

    console.log(`Created initial SUPER_ADMIN "${admin.email}" (id: ${admin.id}).`);
  } finally {
    await prisma.$disconnect();
  }
}

void main();
