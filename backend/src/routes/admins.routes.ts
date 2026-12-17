import { Router, type Request, type Response } from 'express';
import { createAuthenticateAdmin, requirePermission } from '../middleware/authenticateAdmin.js';
import { validateRequest } from '../middleware/validateRequest.js';
import type { AdminsService } from '../services/admins.service.js';
import { sendPaginated, sendSuccess } from '../utils/apiResponse.js';
import { getAuditContext } from '../utils/requestMeta.js';
import { uuidParamSchema } from '../validators/common.validator.js';
import {
  listAdminsQuerySchema,
  updateAdminRolesSchema,
  updateAdminStatusSchema,
} from '../validators/domain.validator.js';

export function createAdminsRouter(
  adminsService: AdminsService,
  accessSecretProvider?: () => string | undefined,
): Router {
  const router = Router();
  const authenticate = createAuthenticateAdmin(accessSecretProvider);

  router.use(authenticate);

  router.get(
    '/',
    requirePermission('admins:read'),
    validateRequest({ query: listAdminsQuerySchema }),
    async (req: Request, res: Response) => {
      const query = req.query as unknown as ReturnType<typeof listAdminsQuerySchema.parse>;
      const result = await adminsService.listAdmins(query);
      sendPaginated(res, result.items, {
        page: query.page,
        pageSize: query.pageSize,
        total: result.total,
      });
    },
  );

  router.patch(
    '/:id/roles',
    requirePermission('admins:manage'),
    validateRequest({ params: uuidParamSchema, body: updateAdminRolesSchema }),
    async (req: Request, res: Response) => {
      const { id } = req.params as { id: string };
      const body = req.body as ReturnType<typeof updateAdminRolesSchema.parse>;
      const updated = await adminsService.updateAdminRoles(
        id,
        body.roles,
        getAuditContext(req, req.admin!.adminId),
      );
      sendSuccess(res, updated);
    },
  );

  router.patch(
    '/:id/status',
    requirePermission('admins:manage'),
    validateRequest({ params: uuidParamSchema, body: updateAdminStatusSchema }),
    async (req: Request, res: Response) => {
      const { id } = req.params as { id: string };
      const body = req.body as ReturnType<typeof updateAdminStatusSchema.parse>;
      const updated = await adminsService.updateAdminStatus(
        id,
        body.status,
        body.reason ?? null,
        getAuditContext(req, req.admin!.adminId),
      );
      sendSuccess(res, updated);
    },
  );

  return router;
}
