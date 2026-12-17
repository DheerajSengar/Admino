import type { PrismaClient } from '@prisma/client';
import type { AuditContext } from './prismaUsers.repository.js';

export class PrismaRolesRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listRoles() {
    return this.prisma.role.findMany({
      orderBy: { code: 'asc' },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
        _count: {
          select: { adminRoles: true },
        },
      },
    });
  }

  async listPermissions() {
    return this.prisma.permission.findMany({
      orderBy: { key: 'asc' },
    });
  }

  async findRoleById(id: string) {
    return this.prisma.role.findUnique({ where: { id } });
  }

  async replaceRolePermissions(roleId: string, permissionKeys: string[], audit: AuditContext) {
    return this.prisma.$transaction(async (tx) => {
      const permissions = await tx.permission.findMany({
        where: { key: { in: permissionKeys } },
      });

      await tx.rolePermission.deleteMany({ where: { roleId } });

      if (permissions.length > 0) {
        await tx.rolePermission.createMany({
          data: permissions.map((p) => ({
            roleId,
            permissionId: p.id,
          })),
        });
      }

      const updated = await tx.role.findUniqueOrThrow({
        where: { id: roleId },
        include: {
          rolePermissions: {
            include: { permission: true },
          },
          _count: { select: { adminRoles: true } },
        },
      });

      await tx.auditLog.create({
        data: {
          actorAdminId: audit.actorAdminId,
          action: 'ROLE_PERMISSIONS_UPDATED',
          targetType: 'ROLE',
          targetId: roleId,
          metadata: { permissionKeys },
          ipAddress: audit.ipAddress,
          userAgent: audit.userAgent,
        },
      });

      return updated;
    });
  }
}
