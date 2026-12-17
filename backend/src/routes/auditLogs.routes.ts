import { Router, type Request, type Response } from 'express';
import { createAuthenticateAdmin, requirePermission } from '../middleware/authenticateAdmin.js';
import { validateRequest } from '../middleware/validateRequest.js';
import type { PrismaAuditLogsRepository } from '../repositories/prisma/prismaAuditLogs.repository.js';
import { sendPaginated } from '../utils/apiResponse.js';
import { listAuditLogsQuerySchema } from '../validators/domain.validator.js';

export function createAuditLogsRouter(
  auditLogsRepo: PrismaAuditLogsRepository,
  accessSecretProvider?: () => string | undefined,
): Router {
  const router = Router();
  const authenticate = createAuthenticateAdmin(accessSecretProvider);

  router.use(authenticate);

  router.get(
    '/',
    requirePermission('audit:read'),
    validateRequest({ query: listAuditLogsQuerySchema }),
    async (req: Request, res: Response) => {
      const query = req.query as unknown as ReturnType<typeof listAuditLogsQuerySchema.parse>;
      const result = await auditLogsRepo.list({
        page: query.page,
        pageSize: query.pageSize,
        actorAdminId: query.actorAdminId,
        action: query.action,
        targetType: query.targetType,
        targetId: query.targetId,
        from: query.from ? new Date(query.from) : undefined,
        to: query.to ? new Date(query.to) : undefined,
      });

      sendPaginated(res, result.items, {
        page: query.page,
        pageSize: query.pageSize,
        total: result.total,
      });
    },
  );

  return router;
}
