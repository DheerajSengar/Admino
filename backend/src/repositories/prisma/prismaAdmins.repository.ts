import type { AdminStatus, Prisma, PrismaClient, RoleCode } from '@prisma/client';
import type { AuditContext } from './prismaUsers.repository.js';

export class PrismaAdminsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(params: { page: number; pageSize: number; role?: RoleCode; status?: AdminStatus }) {
    const where: Prisma.AdminWhereInput = {
      deletedAt: null,
      ...(params.status ? { status: params.status } : {}),
      ...(params.role ? { adminRoles: { some: { role: { code: params.role } } } } : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.admin.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        select: {
          id: true,
          email: true,
          fullName: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
          adminRoles: {
            select: {
              assignedAt: true,
              role: { select: { id: true, code: true, name: true } },
            },
          },
        },
      }),
      this.prisma.admin.count({ where }),
    ]);

    return { items, total };
  }

  async findById(id: string) {
    return this.prisma.admin.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        fullName: true,
        status: true,
        deletedAt: true,
        adminRoles: {
          select: { role: { select: { code: true } } },
        },
      },
    });
  }

  async countActiveSuperAdmins(): Promise<number> {
    return this.prisma.admin.count({
      where: {
        status: 'ACTIVE',
        deletedAt: null,
        adminRoles: { some: { role: { code: 'SUPER_ADMIN' } } },
      },
    });
  }

  async replaceRoles(adminId: string, roleCodes: RoleCode[], audit: AuditContext) {
    return this.prisma.$transaction(async (tx) => {
      const roles = await tx.role.findMany({
        where: { code: { in: roleCodes } },
      });

      await tx.adminRole.deleteMany({ where: { adminId } });

      if (roles.length > 0) {
        await tx.adminRole.createMany({
          data: roles.map((r) => ({
            adminId,
            roleId: r.id,
            assignedByAdminId: audit.actorAdminId,
          })),
        });
      }

      const updated = await tx.admin.findUniqueOrThrow({
        where: { id: adminId },
        select: {
          id: true,
          email: true,
          fullName: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
          adminRoles: {
            select: {
              assignedAt: true,
              role: { select: { id: true, code: true, name: true } },
            },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          actorAdminId: audit.actorAdminId,
          action: 'ADMIN_ROLE_UPDATED',
          targetType: 'ADMIN',
          targetId: adminId,
          metadata: { roles: roleCodes },
          ipAddress: audit.ipAddress,
          userAgent: audit.userAgent,
        },
      });

      return updated;
    });
  }

  async updateStatus(
    adminId: string,
    status: AdminStatus,
    reason: string | null,
    audit: AuditContext,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.admin.update({
        where: { id: adminId },
        data: { status },
        select: {
          id: true,
          email: true,
          fullName: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
          adminRoles: {
            select: {
              assignedAt: true,
              role: { select: { id: true, code: true, name: true } },
            },
          },
        },
      });

      if (status !== 'ACTIVE') {
        await tx.adminSession.updateMany({
          where: { adminId, revokedAt: null },
          data: { revokedAt: new Date(), revokedReason: `admin_${status.toLowerCase()}` },
        });
      }

      await tx.auditLog.create({
        data: {
          actorAdminId: audit.actorAdminId,
          action: 'ADMIN_STATUS_UPDATED',
          targetType: 'ADMIN',
          targetId: adminId,
          metadata: { status, reason: reason ?? '' },
          ipAddress: audit.ipAddress,
          userAgent: audit.userAgent,
        },
      });

      return updated;
    });
  }
}
