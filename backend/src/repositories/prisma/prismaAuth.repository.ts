import { RoleCode, type PrismaClient } from '@prisma/client';
import type {
  AdminAuthRepository,
  AuthAuditEventInput,
  CreateInvitedAdminInput,
  CreateSessionInput,
  StoredAdminRecord,
  StoredAdminSessionRecord,
} from '../auth.repository.js';
import type { AdminRole } from '../../types/auth.js';

function mapAdminRecord(admin: {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'DISABLED';
  lastLoginAt: Date | null;
  deletedAt: Date | null;
  adminRoles: Array<{
    role: {
      code: RoleCode;
      rolePermissions: Array<{ permission: { key: string } }>;
    };
  }>;
}): StoredAdminRecord {
  const roles = admin.adminRoles.map((ar) => ar.role.code as AdminRole);
  const permSet = new Set<string>();
  for (const ar of admin.adminRoles) {
    for (const rp of ar.role.rolePermissions) {
      permSet.add(rp.permission.key);
    }
  }

  return {
    id: admin.id,
    email: admin.email,
    fullName: admin.fullName,
    passwordHash: admin.passwordHash || null,
    status: admin.status,
    roles,
    permissions: [...permSet],
    lastLoginAt: admin.lastLoginAt,
    deletedAt: admin.deletedAt,
  };
}

const ADMIN_AUTH_INCLUDE = {
  adminRoles: {
    include: {
      role: {
        include: {
          rolePermissions: {
            include: {
              permission: true,
            },
          },
        },
      },
    },
  },
} as const;

export class PrismaAdminAuthRepository implements AdminAuthRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findAdminByEmail(email: string): Promise<StoredAdminRecord | null> {
    const admin = await this.prisma.admin.findUnique({
      where: { email },
      include: ADMIN_AUTH_INCLUDE,
    });
    return admin ? mapAdminRecord(admin) : null;
  }

  async findAdminById(adminId: string): Promise<StoredAdminRecord | null> {
    const admin = await this.prisma.admin.findUnique({
      where: { id: adminId },
      include: ADMIN_AUTH_INCLUDE,
    });
    return admin ? mapAdminRecord(admin) : null;
  }

  async findAdminByInviteTokenHash(inviteTokenHash: string): Promise<StoredAdminRecord | null> {
    const session = await this.prisma.adminSession.findUnique({
      where: { refreshTokenHash: inviteTokenHash },
      include: {
        admin: {
          include: ADMIN_AUTH_INCLUDE,
        },
      },
    });

    if (!session || session.revokedAt || session.revokedReason !== 'INVITE_PENDING') {
      return null;
    }

    const mapped = mapAdminRecord(session.admin);
    return {
      ...mapped,
      inviteTokenHash: session.refreshTokenHash,
      inviteExpiresAt: session.expiresAt,
    };
  }

  async createInvitedAdmin(input: CreateInvitedAdminInput): Promise<StoredAdminRecord> {
    return this.prisma.$transaction(async (tx) => {
      const roles = await tx.role.findMany({
        where: { code: { in: input.roles as RoleCode[] } },
      });

      const created = await tx.admin.create({
        data: {
          email: input.email,
          fullName: input.fullName,
          passwordHash: '',
          status: 'DISABLED',
          adminRoles: {
            create: roles.map((r) => ({
              roleId: r.id,
              assignedByAdminId: input.assignedByAdminId,
            })),
          },
          sessions: {
            create: {
              refreshTokenHash: input.inviteTokenHash,
              expiresAt: input.inviteExpiresAt,
              revokedReason: 'INVITE_PENDING',
            },
          },
        },
        include: ADMIN_AUTH_INCLUDE,
      });

      return mapAdminRecord(created);
    });
  }

  async completeAdminSetup(adminId: string, passwordHash: string): Promise<StoredAdminRecord> {
    return this.prisma.$transaction(async (tx) => {
      await tx.adminSession.updateMany({
        where: {
          adminId,
          revokedReason: 'INVITE_PENDING',
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
          revokedReason: 'INVITE_CONSUMED',
        },
      });

      const updated = await tx.admin.update({
        where: { id: adminId },
        data: {
          passwordHash,
          status: 'ACTIVE',
        },
        include: ADMIN_AUTH_INCLUDE,
      });

      return mapAdminRecord(updated);
    });
  }

  async updateLastLogin(adminId: string, loggedInAt: Date): Promise<void> {
    await this.prisma.admin.update({
      where: { id: adminId },
      data: { lastLoginAt: loggedInAt },
    });
  }

  async createSession(input: CreateSessionInput): Promise<StoredAdminSessionRecord> {
    return this.prisma.adminSession.create({
      data: {
        adminId: input.adminId,
        refreshTokenHash: input.refreshTokenHash,
        expiresAt: input.expiresAt,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
      },
    });
  }

  async findSessionByTokenHash(refreshTokenHash: string): Promise<StoredAdminSessionRecord | null> {
    const session = await this.prisma.adminSession.findUnique({
      where: { refreshTokenHash },
    });
    if (
      !session ||
      session.revokedReason === 'INVITE_PENDING' ||
      session.revokedReason === 'INVITE_CONSUMED'
    ) {
      return null;
    }
    return session;
  }

  async revokeSession(sessionId: string, reason: string, revokedAt: Date): Promise<void> {
    await this.prisma.adminSession.update({
      where: { id: sessionId },
      data: { revokedAt, revokedReason: reason },
    });
  }

  async revokeAllAdminSessions(adminId: string, reason: string, revokedAt: Date): Promise<void> {
    await this.prisma.adminSession.updateMany({
      where: { adminId, revokedAt: null },
      data: { revokedAt, revokedReason: reason },
    });
  }

  async recordAuditEvent(event: AuthAuditEventInput): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        actorAdminId: event.actorAdminId,
        action: event.action,
        targetType: 'ADMIN',
        targetId: event.targetId,
        metadata: (event.metadata ?? {}) as Record<string, string>,
        ipAddress: event.ipAddress,
        userAgent: event.userAgent,
      },
    });
  }
}
