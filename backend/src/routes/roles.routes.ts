import { Router, type Request, type Response } from 'express';
import { createAuthenticateAdmin, requirePermission } from '../middleware/authenticateAdmin.js';
import { validateRequest } from '../middleware/validateRequest.js';
import type { RolesService } from '../services/roles.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getAuditContext } from '../utils/requestMeta.js';
import { uuidParamSchema } from '../validators/common.validator.js';
import { updateRolePermissionsSchema } from '../validators/domain.validator.js';

export function createRolesRouter(
  rolesService: RolesService,
  accessSecretProvider?: () => string | undefined,
): Router {
  const router = Router();
  const authenticate = createAuthenticateAdmin(accessSecretProvider);

  router.use(authenticate);

  router.get('/', requirePermission('roles:read'), async (_req: Request, res: Response) => {
    const roles = await rolesService.listRoles();
    sendSuccess(res, roles);
  });

  router.get(
    '/permissions',
    requirePermission('roles:read'),
    async (_req: Request, res: Response) => {
      const permissions = await rolesService.listPermissions();
      sendSuccess(res, permissions);
    },
  );

  router.put(
    '/:id/permissions',
    requirePermission('roles:manage'),
    validateRequest({ params: uuidParamSchema, body: updateRolePermissionsSchema }),
    async (req: Request, res: Response) => {
      const { id } = req.params as { id: string };
      const body = req.body as ReturnType<typeof updateRolePermissionsSchema.parse>;
      const updated = await rolesService.updateRolePermissions(
        id,
        body.permissionKeys,
        getAuditContext(req, req.admin!.adminId),
      );
      sendSuccess(res, updated);
    },
  );

  return router;
}
