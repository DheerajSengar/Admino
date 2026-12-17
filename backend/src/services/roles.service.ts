import type { PrismaRolesRepository } from '../repositories/prisma/prismaRoles.repository.js';
import type { AuditContext } from '../repositories/prisma/prismaUsers.repository.js';
import { ApiError } from '../utils/ApiError.js';

export class RolesService {
  constructor(private readonly repo: PrismaRolesRepository) {}

  async listRoles() {
    return this.repo.listRoles();
  }

  async listPermissions() {
    return this.repo.listPermissions();
  }

  async updateRolePermissions(roleId: string, permissionKeys: string[], audit: AuditContext) {
    const role = await this.repo.findRoleById(roleId);
    if (!role) {
      throw ApiError.notFound('Role not found');
    }

    if (role.code === 'SUPER_ADMIN') {
      const required = ['admins:manage', 'roles:manage', 'users:read'];
      for (const reqKey of required) {
        if (!permissionKeys.includes(reqKey)) {
          throw ApiError.badRequest(`SUPER_ADMIN must retain core permission: ${reqKey}`);
        }
      }
    }

    return this.repo.replaceRolePermissions(roleId, [...new Set(permissionKeys)], audit);
  }
}
