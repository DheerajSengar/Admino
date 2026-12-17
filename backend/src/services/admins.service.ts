import type { AdminStatus, RoleCode } from '@prisma/client';
import type { PrismaAdminsRepository } from '../repositories/prisma/prismaAdmins.repository.js';
import type { AuditContext } from '../repositories/prisma/prismaUsers.repository.js';
import { ApiError } from '../utils/ApiError.js';

export class AdminsService {
  constructor(private readonly repo: PrismaAdminsRepository) {}

  async listAdmins(params: {
    page: number;
    pageSize: number;
    role?: RoleCode;
    status?: AdminStatus;
  }) {
    return this.repo.list(params);
  }

  async updateAdminRoles(adminId: string, roleCodes: RoleCode[], audit: AuditContext) {
    const target = await this.repo.findById(adminId);
    if (!target || target.deletedAt) {
      throw ApiError.notFound('Administrator not found');
    }

    const wasSuperAdmin = target.adminRoles.some((ar) => ar.role.code === 'SUPER_ADMIN');
    const willBeSuperAdmin = roleCodes.includes('SUPER_ADMIN');

    if (wasSuperAdmin && !willBeSuperAdmin) {
      const superAdminCount = await this.repo.countActiveSuperAdmins();
      if (superAdminCount <= 1) {
        throw ApiError.conflict('Cannot remove SUPER_ADMIN from the last active Super Admin');
      }
    }

    return this.repo.replaceRoles(adminId, [...new Set(roleCodes)], audit);
  }

  async updateAdminStatus(
    adminId: string,
    status: AdminStatus,
    reason: string | null,
    audit: AuditContext,
  ) {
    if (adminId === audit.actorAdminId && status !== 'ACTIVE') {
      throw ApiError.forbidden('You cannot suspend or disable your own administrator account');
    }

    const target = await this.repo.findById(adminId);
    if (!target || target.deletedAt) {
      throw ApiError.notFound('Administrator not found');
    }

    const isSuperAdmin = target.adminRoles.some((ar) => ar.role.code === 'SUPER_ADMIN');
    if (isSuperAdmin && status !== 'ACTIVE') {
      const superAdminCount = await this.repo.countActiveSuperAdmins();
      if (superAdminCount <= 1) {
        throw ApiError.conflict('Cannot deactivate the last active Super Admin');
      }
    }

    return this.repo.updateStatus(adminId, status, reason, audit);
  }
}
