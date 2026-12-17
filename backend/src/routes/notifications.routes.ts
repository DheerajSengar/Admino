import { Router, type Request, type Response } from 'express';
import { createAuthenticateAdmin, requirePermission } from '../middleware/authenticateAdmin.js';
import { validateRequest } from '../middleware/validateRequest.js';
import type { NotificationsService } from '../services/notifications.service.js';
import { sendPaginated, sendSuccess } from '../utils/apiResponse.js';
import { getAuditContext } from '../utils/requestMeta.js';
import { uuidParamSchema } from '../validators/common.validator.js';
import {
  createNotificationSchema,
  listNotificationsQuerySchema,
} from '../validators/domain.validator.js';

export function createNotificationsRouter(
  notificationsService: NotificationsService,
  accessSecretProvider?: () => string | undefined,
): Router {
  const router = Router();
  const authenticate = createAuthenticateAdmin(accessSecretProvider);

  router.use(authenticate);

  router.get(
    '/',
    requirePermission('notifications:read'),
    validateRequest({ query: listNotificationsQuerySchema }),
    async (req: Request, res: Response) => {
      const query = req.query as unknown as ReturnType<typeof listNotificationsQuerySchema.parse>;
      const result = await notificationsService.listNotifications(query);
      sendPaginated(res, result.items, {
        page: query.page,
        pageSize: query.pageSize,
        total: result.total,
      });
    },
  );

  router.post(
    '/',
    requirePermission('notifications:write'),
    validateRequest({ body: createNotificationSchema }),
    async (req: Request, res: Response) => {
      const body = req.body as ReturnType<typeof createNotificationSchema.parse>;
      const result = await notificationsService.dispatchNotification(
        body,
        getAuditContext(req, req.admin!.adminId),
      );
      sendSuccess(res, result, 201);
    },
  );

  router.patch(
    '/:id/read',
    requirePermission('notifications:read'),
    validateRequest({ params: uuidParamSchema }),
    async (req: Request, res: Response) => {
      const { id } = req.params as { id: string };
      const updated = await notificationsService.markAsRead(id);
      sendSuccess(res, updated);
    },
  );

  return router;
}
