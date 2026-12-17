import { PrismaClient, RoleCode } from '@prisma/client';

export const CANONICAL_PERMISSIONS = [
  { key: 'dashboard:read', description: 'View dashboard statistics and recent activity' },
  { key: 'users:read', description: 'List, search, filter, and view user details' },
  { key: 'users:create', description: 'Create new managed users' },
  { key: 'users:update', description: 'Edit managed user profiles' },
  { key: 'users:moderate', description: 'Suspend, block, or reactivate users' },
  { key: 'users:delete', description: 'Soft-delete managed users' },
  { key: 'users:restore', description: 'Restore soft-deleted users' },
  { key: 'admins:read', description: 'List administrator accounts' },
  { key: 'admins:manage', description: 'Invite admins, assign roles, and change admin status' },
  { key: 'roles:read', description: 'View roles and permission assignments' },
  { key: 'roles:manage', description: 'Modify role-to-permission assignments' },
  { key: 'notifications:read', description: 'View notifications' },
  { key: 'notifications:write', description: 'Create and dispatch notifications' },
  { key: 'audit:read', description: 'View activity and audit logs' },
  { key: 'profile:manage', description: 'Manage own admin profile and password' },
] as const;

const ROLE_DEFINITIONS: Array<{
  code: RoleCode;
  name: string;
  description: string;
  permissions: string[];
}> = [
  {
    code: RoleCode.SUPER_ADMIN,
    name: 'Super Admin',
    description: 'Full platform, RBAC, and administrator lifecycle control.',
    permissions: CANONICAL_PERMISSIONS.map((p) => p.key),
  },
  {
    code: RoleCode.ADMIN,
    name: 'Admin',
    description: 'Operational user, notification, and audit log management.',
    permissions: [
      'dashboard:read',
      'users:read',
      'users:create',
      'users:update',
      'users:moderate',
      'users:delete',
      'notifications:read',
      'notifications:write',
      'audit:read',
      'profile:manage',
    ],
  },
  {
    code: RoleCode.MODERATOR,
    name: 'Moderator',
    description: 'User inspection, reversible moderation, and scoped audit viewing.',
    permissions: [
      'dashboard:read',
      'users:read',
      'users:moderate',
      'notifications:read',
      'audit:read',
      'profile:manage',
    ],
  },
];

export async function seedRbacCatalog(prisma: PrismaClient): Promise<void> {
  const permissionMap = new Map<string, string>();

  for (const perm of CANONICAL_PERMISSIONS) {
    const upserted = await prisma.permission.upsert({
      where: { key: perm.key },
      update: { description: perm.description },
      create: { key: perm.key, description: perm.description },
    });
    permissionMap.set(perm.key, upserted.id);
  }

  for (const roleDef of ROLE_DEFINITIONS) {
    const role = await prisma.role.upsert({
      where: { code: roleDef.code },
      update: { name: roleDef.name, description: roleDef.description },
      create: {
        code: roleDef.code,
        name: roleDef.name,
        description: roleDef.description,
      },
    });

    for (const permKey of roleDef.permissions) {
      const permissionId = permissionMap.get(permKey);
      if (!permissionId) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId } },
        update: {},
        create: { roleId: role.id, permissionId },
      });
    }
  }
}
