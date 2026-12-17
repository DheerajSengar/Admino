import type { Prisma, PrismaClient } from '@prisma/client';
import { ApiError } from '../../utils/ApiError.js';
import type { AuditContext } from './prismaUsers.repository.js';

export class PrismaNotificationsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(params: {
    page: number;
    pageSize: number;
    unreadOnly?: boolean;
    recipientId?: string;
  }) {
    const where: Prisma.NotificationWhereInput = {
      ...(params.unreadOnly ? { readAt: null } : {}),
      ...(params.recipientId ? { recipientId: params.recipientId } : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        include: {
          recipient: { select: { id: true, email: true, fullName: true } },
        },
      }),
      this.prisma.notification.count({ where }),
    ]);

    return { items, total };
  }

  async createMany(
    input: { recipientIds: string[]; title: string; body: string; category: string },
    audit: AuditContext,
  ) {
    const uniqueRecipientIds = Array.from(new Set(input.recipientIds));

    return this.prisma.$transaction(async (tx) => {
      const foundUsers = await tx.user.findMany({
        where: { id: { in: uniqueRecipientIds }, deletedAt: null },
        select: { id: true },
      });

      if (foundUsers.length !== uniqueRecipientIds.length) {
        const foundSet = new Set(foundUsers.map((u) => u.id));
        const missing = uniqueRecipientIds.filter((id) => !foundSet.has(id));
        throw ApiError.badRequest('One or more recipient users were not found', {
          missingRecipientIds: missing,
        });
      }

      const result = await tx.notification.createMany({
        data: uniqueRecipientIds.map((recipientId) => ({
          recipientId,
          title: input.title,
          body: input.body,
          category: input.category,
        })),
      });

      await tx.auditLog.create({
        data: {
          actorAdminId: audit.actorAdminId,
          action: 'NOTIFICATIONS_DISPATCHED',
          targetType: 'NOTIFICATION',
          metadata: {
            recipientCount: result.count,
            title: input.title,
            category: input.category,
          },
          ipAddress: audit.ipAddress,
          userAgent: audit.userAgent,
        },
      });

      return { createdCount: result.count };
    });
  }

  async markAsRead(id: string) {
    return this.prisma.notification.update({
      where: { id },
      data: { readAt: new Date() },
      include: {
        recipient: { select: { id: true, email: true, fullName: true } },
      },
    });
  }

  async findById(id: string) {
    return this.prisma.notification.findUnique({ where: { id } });
  }
}
