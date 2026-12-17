import type { Prisma, PrismaClient } from '@prisma/client';

export class PrismaAuditLogsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(params: {
    page: number;
    pageSize: number;
    actorAdminId?: string;
    action?: string;
    targetType?: string;
    targetId?: string;
    from?: Date;
    to?: Date;
  }) {
    const where: Prisma.AuditLogWhereInput = {
      ...(params.actorAdminId ? { actorAdminId: params.actorAdminId } : {}),
      ...(params.action ? { action: { contains: params.action, mode: 'insensitive' } } : {}),
      ...(params.targetType ? { targetType: params.targetType } : {}),
      ...(params.targetId ? { targetId: params.targetId } : {}),
      ...(params.from || params.to
        ? {
            createdAt: {
              ...(params.from ? { gte: params.from } : {}),
              ...(params.to ? { lte: params.to } : {}),
            },
          }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        include: {
          actorAdmin: { select: { id: true, email: true, fullName: true } },
          targetUser: { select: { id: true, email: true, fullName: true } },
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return { items, total };
  }
}
