import type { PrismaNotificationsRepository } from '../repositories/prisma/prismaNotifications.repository.js';
import type { AuditContext } from '../repositories/prisma/prismaUsers.repository.js';
import { ApiError } from '../utils/ApiError.js';
import { getFirebaseMessaging } from './firebase.service.js';

export class NotificationsService {
  constructor(private readonly repo: PrismaNotificationsRepository) {}

  async listNotifications(params: {
    page: number;
    pageSize: number;
    unreadOnly?: boolean;
    recipientId?: string;
  }) {
    return this.repo.list(params);
  }

  async dispatchNotification(
    input: {
      recipientIds: string[];
      title: string;
      body: string;
      category: string;
      fcmTokens?: string[];
    },
    audit: AuditContext,
  ) {
    const created = await this.repo.createMany(
      {
        recipientIds: input.recipientIds,
        title: input.title,
        body: input.body,
        category: input.category,
      },
      audit,
    );

    let fcmSent = 0;
    const messaging = getFirebaseMessaging();
    if (messaging && input.fcmTokens && input.fcmTokens.length > 0) {
      try {
        const fcmResult = await messaging.sendEachForMulticast({
          tokens: input.fcmTokens,
          notification: { title: input.title, body: input.body },
          data: { category: input.category },
        });
        fcmSent = fcmResult.successCount;
      } catch {
        fcmSent = 0;
      }
    }

    return {
      ...created,
      fcmSent,
    };
  }

  async markAsRead(id: string) {
    const existing = await this.repo.findById(id);
    if (!existing) {
      throw ApiError.notFound('Notification not found');
    }
    return this.repo.markAsRead(id);
  }
}
