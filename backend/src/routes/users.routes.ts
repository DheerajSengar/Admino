import { Router, type Request, type Response } from 'express';
import { createAuthenticateAdmin, requirePermission } from '../middleware/authenticateAdmin.js';
import { validateRequest } from '../middleware/validateRequest.js';
import type { UsersService } from '../services/users.service.js';
import { ADMIN_ROLES } from '../types/auth.js';
import { sendPaginated, sendSuccess } from '../utils/apiResponse.js';
import { getAuditContext } from '../utils/requestMeta.js';
import { uuidParamSchema } from '../validators/common.validator.js';
import {
  blockUserSchema,
  createUserSchema,
  listUsersQuerySchema,
  optionalReasonSchema,
  suspendUserSchema,
  updateUserSchema,
} from '../validators/domain.validator.js';

export function createUsersRouter(
  usersService: UsersService,
  accessSecretProvider?: () => string | undefined,
): Router {
  const router = Router();
  const authenticate = createAuthenticateAdmin(accessSecretProvider);

  router.use(authenticate);

  router.get(
    '/',
    requirePermission('users:read'),
    validateRequest({ query: listUsersQuerySchema }),
    async (req: Request, res: Response) => {
      const query = req.query as unknown as ReturnType<typeof listUsersQuerySchema.parse>;
      const isSuperAdmin = req.admin?.roles.includes(ADMIN_ROLES.SUPER_ADMIN) ?? false;
      const result = await usersService.listUsers(query, isSuperAdmin);
      sendPaginated(res, result.items, {
        page: query.page,
        pageSize: query.pageSize,
        total: result.total,
      });
    },
  );

  router.get(
    '/:id',
    requirePermission('users:read'),
    validateRequest({ params: uuidParamSchema }),
    async (req: Request, res: Response) => {
      const { id } = req.params as { id: string };
      const user = await usersService.getUserById(id);
      sendSuccess(res, user);
    },
  );

  router.post(
    '/',
    requirePermission('users:create'),
    validateRequest({ body: createUserSchema }),
    async (req: Request, res: Response) => {
      const body = req.body as ReturnType<typeof createUserSchema.parse>;
      const user = await usersService.createUser(body, getAuditContext(req, req.admin!.adminId));
      sendSuccess(res, user, 201);
    },
  );

  router.patch(
    '/:id',
    requirePermission('users:update'),
    validateRequest({ params: uuidParamSchema, body: updateUserSchema }),
    async (req: Request, res: Response) => {
      const { id } = req.params as { id: string };
      const body = req.body as ReturnType<typeof updateUserSchema.parse>;
      const user = await usersService.updateUser(
        id,
        body,
        getAuditContext(req, req.admin!.adminId),
      );
      sendSuccess(res, user);
    },
  );

  router.post(
    '/:id/activate',
    requirePermission('users:moderate'),
    validateRequest({ params: uuidParamSchema, body: optionalReasonSchema }),
    async (req: Request, res: Response) => {
      const { id } = req.params as { id: string };
      const body = req.body as ReturnType<typeof optionalReasonSchema.parse>;
      const user = await usersService.activateUser(
        id,
        body.reason ?? null,
        getAuditContext(req, req.admin!.adminId),
      );
      sendSuccess(res, user);
    },
  );

  router.post(
    '/:id/suspend',
    requirePermission('users:moderate'),
    validateRequest({ params: uuidParamSchema, body: suspendUserSchema }),
    async (req: Request, res: Response) => {
      const { id } = req.params as { id: string };
      const body = req.body as ReturnType<typeof suspendUserSchema.parse>;
      const user = await usersService.suspendUser(
        id,
        body.reason,
        body.suspendedUntil,
        getAuditContext(req, req.admin!.adminId),
      );
      sendSuccess(res, user);
    },
  );

  router.post(
    '/:id/block',
    requirePermission('users:moderate'),
    validateRequest({ params: uuidParamSchema, body: blockUserSchema }),
    async (req: Request, res: Response) => {
      const { id } = req.params as { id: string };
      const body = req.body as ReturnType<typeof blockUserSchema.parse>;
      const user = await usersService.blockUser(
        id,
        body.reason,
        getAuditContext(req, req.admin!.adminId),
      );
      sendSuccess(res, user);
    },
  );

  router.delete(
    '/:id',
    requirePermission('users:delete'),
    validateRequest({ params: uuidParamSchema }),
    async (req: Request, res: Response) => {
      const { id } = req.params as { id: string };
      const user = await usersService.softDeleteUser(
        id,
        null,
        getAuditContext(req, req.admin!.adminId),
      );
      sendSuccess(res, { id: user.id, deletedAt: user.deletedAt });
    },
  );

  router.post(
    '/:id/restore',
    requirePermission('users:restore'),
    validateRequest({ params: uuidParamSchema, body: optionalReasonSchema }),
    async (req: Request, res: Response) => {
      const { id } = req.params as { id: string };
      const body = req.body as ReturnType<typeof optionalReasonSchema.parse>;
      const user = await usersService.restoreUser(
        id,
        body.reason ?? null,
        getAuditContext(req, req.admin!.adminId),
      );
      sendSuccess(res, user);
    },
  );

  return router;
}
