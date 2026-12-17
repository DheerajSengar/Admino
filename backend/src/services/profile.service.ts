import type { PrismaProfileRepository } from '../repositories/prisma/prismaProfile.repository.js';
import type { AuditContext } from '../repositories/prisma/prismaUsers.repository.js';
import { ApiError } from '../utils/ApiError.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

export class ProfileService {
  constructor(private readonly repo: PrismaProfileRepository) {}

  async getProfile(adminId: string) {
    const admin = await this.repo.findById(adminId);
    if (!admin) {
      throw ApiError.notFound('Administrator profile not found');
    }

    return {
      adminId: admin.id,
      email: admin.email,
      fullName: admin.fullName,
      status: admin.status,
      lastLoginAt: admin.lastLoginAt,
      createdAt: admin.createdAt,
      roles: admin.adminRoles.map((ar) => ar.role.code),
    };
  }

  async updateProfile(adminId: string, fullName: string, audit: AuditContext) {
    const updated = await this.repo.updateProfile(adminId, fullName, audit);
    return {
      adminId: updated.id,
      email: updated.email,
      fullName: updated.fullName,
      status: updated.status,
      lastLoginAt: updated.lastLoginAt,
      createdAt: updated.createdAt,
      roles: updated.adminRoles.map((ar) => ar.role.code),
    };
  }

  async changePassword(
    adminId: string,
    currentPassword: string,
    newPassword: string,
    audit: AuditContext,
  ) {
    const admin = await this.repo.findById(adminId);
    if (!admin) {
      throw ApiError.notFound('Administrator not found');
    }

    const valid = await verifyPassword(admin.passwordHash, currentPassword);
    if (!valid) {
      throw ApiError.unauthorized('Current password is incorrect');
    }

    const nextHash = await hashPassword(newPassword);
    await this.repo.updatePassword(adminId, nextHash, audit);
    return { updated: true };
  }
}
