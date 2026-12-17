import { Router, type Request, type Response } from 'express';
import { createAuthenticateAdmin, requirePermission } from '../middleware/authenticateAdmin.js';
import { validateRequest } from '../middleware/validateRequest.js';
import type { ProfileService } from '../services/profile.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getAuditContext } from '../utils/requestMeta.js';
import { changePasswordSchema, updateProfileSchema } from '../validators/domain.validator.js';

export function createProfileRouter(
  profileService: ProfileService,
  accessSecretProvider?: () => string | undefined,
): Router {
  const router = Router();
  const authenticate = createAuthenticateAdmin(accessSecretProvider);

  router.use(authenticate);

  router.get('/', requirePermission('profile:manage'), async (req: Request, res: Response) => {
    const profile = await profileService.getProfile(req.admin!.adminId);
    sendSuccess(res, profile);
  });

  router.patch(
    '/',
    requirePermission('profile:manage'),
    validateRequest({ body: updateProfileSchema }),
    async (req: Request, res: Response) => {
      const body = req.body as ReturnType<typeof updateProfileSchema.parse>;
      const updated = await profileService.updateProfile(
        req.admin!.adminId,
        body.fullName,
        getAuditContext(req, req.admin!.adminId),
      );
      sendSuccess(res, updated);
    },
  );

  router.post(
    '/password',
    requirePermission('profile:manage'),
    validateRequest({ body: changePasswordSchema }),
    async (req: Request, res: Response) => {
      const body = req.body as ReturnType<typeof changePasswordSchema.parse>;
      const result = await profileService.changePassword(
        req.admin!.adminId,
        body.currentPassword,
        body.newPassword,
        getAuditContext(req, req.admin!.adminId),
      );
      sendSuccess(res, result);
    },
  );

  return router;
}
