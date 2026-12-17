import type { PrismaClient } from '@prisma/client';

export class PrismaDashboardRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getStats() {
    const [totalUsers, activeUsers, suspendedUsers, blockedUsers, totalAdmins] =
      await this.prisma.$transaction([
        this.prisma.user.count({ where: { deletedAt: null } }),
        this.prisma.user.count({ where: { deletedAt: null, status: 'ACTIVE' } }),
        this.prisma.user.count({ where: { deletedAt: null, status: 'SUSPENDED' } }),
        this.prisma.user.count({ where: { deletedAt: null, status: 'BLOCKED' } }),
        this.prisma.admin.count({ where: { deletedAt: null, status: 'ACTIVE' } }),
      ]);

    return {
      totalUsers,
      activeUsers,
      suspendedUsers,
      blockedUsers,
      totalAdmins,
    };
  }

  async getRecentActivity(limit = 10) {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        actorAdmin: { select: { id: true, email: true, fullName: true } },
        targetUser: { select: { id: true, email: true, fullName: true } },
      },
    });
  }
}
