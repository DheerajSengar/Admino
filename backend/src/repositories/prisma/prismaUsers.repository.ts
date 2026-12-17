import type { Prisma, PrismaClient, UserStatus } from '@prisma/client';

export interface UserListParams {
  page: number;
  pageSize: number;
  search?: string;
  status?: UserStatus;
  includeDeleted?: boolean;
  sortBy?: 'createdAt' | 'fullName' | 'email' | 'status';
  sortDir?: 'asc' | 'desc';
}

export interface AuditContext {
  actorAdminId: string;
  ipAddress: string | null;
  userAgent: string | null;
}

export class PrismaUsersRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(params: UserListParams) {
    const where: Prisma.UserWhereInput = {
      ...(params.includeDeleted ? {} : { deletedAt: null }),
      ...(params.status ? { status: params.status } : {}),
      ...(params.search
        ? {
            OR: [
              { email: { contains: params.search, mode: 'insensitive' } },
              { fullName: { contains: params.search, mode: 'insensitive' } },
              { externalUserId: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const sortField = params.sortBy ?? 'createdAt';
    const sortDir = params.sortDir ?? 'desc';
    const orderBy: Prisma.UserOrderByWithRelationInput = { [sortField]: sortDir };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy,
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      this.prisma.user.count({ where }),
    ]);

    return { items, total };
  }

  async findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async create(
    data: { email: string; fullName: string; externalUserId?: string; status?: UserStatus },
    audit: AuditContext,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: data.email,
          fullName: data.fullName,
          externalUserId: data.externalUserId ?? null,
          status: data.status ?? 'ACTIVE',
        },
      });

      await tx.auditLog.create({
        data: {
          actorAdminId: audit.actorAdminId,
          action: 'USER_CREATED',
          targetType: 'USER',
          targetId: user.id,
          targetUserId: user.id,
          metadata: { email: user.email, status: user.status },
          ipAddress: audit.ipAddress,
          userAgent: audit.userAgent,
        },
      });

      return user;
    });
  }

  async update(
    id: string,
    data: {
      fullName?: string;
      email?: string;
      avatarUrl?: string | null;
      externalUserId?: string | null;
    },
    audit: AuditContext,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data,
      });

      await tx.auditLog.create({
        data: {
          actorAdminId: audit.actorAdminId,
          action: 'USER_UPDATED',
          targetType: 'USER',
          targetId: user.id,
          targetUserId: user.id,
          metadata: data as Record<string, string | null>,
          ipAddress: audit.ipAddress,
          userAgent: audit.userAgent,
        },
      });

      return user;
    });
  }

  async updateStatus(
    id: string,
    status: UserStatus,
    action: 'USER_ACTIVATED' | 'USER_SUSPENDED' | 'USER_BLOCKED',
    reason: string | null,
    suspendedUntil: Date | null,
    audit: AuditContext,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data: {
          status,
          statusReason: reason,
          suspendedUntil,
        },
      });

      await tx.auditLog.create({
        data: {
          actorAdminId: audit.actorAdminId,
          action,
          targetType: 'USER',
          targetId: user.id,
          targetUserId: user.id,
          metadata: {
            status,
            reason: reason ?? '',
            suspendedUntil: suspendedUntil?.toISOString() ?? null,
          },
          ipAddress: audit.ipAddress,
          userAgent: audit.userAgent,
        },
      });

      return user;
    });
  }

  async softDelete(id: string, reason: string | null, audit: AuditContext) {
    return this.prisma.$transaction(async (tx) => {
      const deletedAt = new Date();
      const user = await tx.user.update({
        where: { id },
        data: { deletedAt },
      });

      await tx.auditLog.create({
        data: {
          actorAdminId: audit.actorAdminId,
          action: 'USER_DELETED',
          targetType: 'USER',
          targetId: user.id,
          targetUserId: user.id,
          metadata: { reason: reason ?? '', deletedAt: deletedAt.toISOString() },
          ipAddress: audit.ipAddress,
          userAgent: audit.userAgent,
        },
      });

      return user;
    });
  }

  async restore(id: string, reason: string | null, audit: AuditContext) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data: { deletedAt: null, status: 'ACTIVE', statusReason: reason, suspendedUntil: null },
      });

      await tx.auditLog.create({
        data: {
          actorAdminId: audit.actorAdminId,
          action: 'USER_RESTORED',
          targetType: 'USER',
          targetId: user.id,
          targetUserId: user.id,
          metadata: { reason: reason ?? '' },
          ipAddress: audit.ipAddress,
          userAgent: audit.userAgent,
        },
      });

      return user;
    });
  }
}
