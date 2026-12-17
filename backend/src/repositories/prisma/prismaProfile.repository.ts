import type { PrismaClient } from '@prisma/client';
import type { AuditContext } from './prismaUsers.repository.js';

export class PrismaProfileRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(adminId: string) {
    return this.prisma.admin.findUnique({
      where: { id: adminId },
      select: {
        id: true,
        email: true,
        fullName: true,
        passwordHash: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        adminRoles: {
          select: { role: { select: { code: true, name: true } } },
        },
      },
    });
  }

  async updateProfile(adminId: string, fullName: string, audit: AuditContext) {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.admin.update({
        where: { id: adminId },
        data: { fullName },
        select: {
          id: true,
          email: true,
          fullName: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          adminRoles: {
            select: { role: { select: { code: true, name: true } } },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          actorAdminId: adminId,
          action: 'ADMIN_PROFILE_UPDATED',
          targetType: 'ADMIN',
          targetId: adminId,
          metadata: { fullName },
          ipAddress: audit.ipAddress,
          userAgent: audit.userAgent,
        },
      });

      return updated;
    });
  }

  async updatePassword(adminId: string, passwordHash: string, audit: AuditContext) {
    return this.prisma.$transaction(async (tx) => {
      await tx.admin.update({
        where: { id: adminId },
        data: { passwordHash },
      });

      await tx.adminSession.updateMany({
        where: { adminId, revokedAt: null },
        data: { revokedAt: new Date(), revokedReason: 'password_changed' },
      });

      await tx.auditLog.create({
        data: {
          actorAdminId: adminId,
          action: 'ADMIN_PASSWORD_CHANGED',
          targetType: 'ADMIN',
          targetId: adminId,
          ipAddress: audit.ipAddress,
          userAgent: audit.userAgent,
        },
      });
    });
  }
}
