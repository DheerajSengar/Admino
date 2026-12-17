import { Router, type Request, type Response } from 'express';
import { createAuthenticateAdmin, requirePermission } from '../middleware/authenticateAdmin.js';
import { validateRequest } from '../middleware/validateRequest.js';
import type { PrismaDashboardRepository } from '../repositories/prisma/prismaDashboard.repository.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { dashboardActivityQuerySchema } from '../validators/domain.validator.js';

export function createDashboardRouter(
  dashboardRepo: PrismaDashboardRepository,
  accessSecretProvider?: () => string | undefined,
): Router {
  const router = Router();
  const authenticate = createAuthenticateAdmin(accessSecretProvider);

  router.use(authenticate);

  router.get(
    '/stats',
    requirePermission('dashboard:read'),
    async (_req: Request, res: Response) => {
      const stats = await dashboardRepo.getStats();
      sendSuccess(res, stats);
    },
  );

  router.get(
    '/activity',
    requirePermission('dashboard:read'),
    validateRequest({ query: dashboardActivityQuerySchema }),
    async (req: Request, res: Response) => {
      const query = req.query as unknown as ReturnType<typeof dashboardActivityQuerySchema.parse>;
      const activity = await dashboardRepo.getRecentActivity(query.limit);
      sendSuccess(res, activity);
    },
  );

  return router;
}
