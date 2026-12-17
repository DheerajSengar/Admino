import { Router, type NextFunction, type Request, type Response } from 'express';
import { createAuthController } from '../controllers/auth.controller.js';
import { createAuthenticateAdmin, requireRoles } from '../middleware/authenticateAdmin.js';
import { createRateLimiter } from '../middleware/rateLimiter.js';
import { validateRequest } from '../middleware/validateRequest.js';
import type { AdminAuthService } from '../services/auth.service.js';
import { ADMIN_ROLES } from '../types/auth.js';
import { ApiError } from '../utils/ApiError.js';
import {
  inviteAdminSchema,
  loginSchema,
  logoutSchema,
  refreshSessionSchema,
  setupAdminSchema,
} from '../validators/auth.validator.js';

export interface AuthRouterOptions {
  accessSecretProvider?: () => string | undefined;
  loginRateLimitMax?: number;
}

export function createAuthRouter(
  authService: AdminAuthService,
  options: AuthRouterOptions = {},
): Router {
  const router = Router();
  const controller = createAuthController(authService);
  const authenticate = createAuthenticateAdmin(options.accessSecretProvider);

  const authRateLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: options.loginRateLimitMax ?? 10,
    keyPrefix: 'auth',
  });

  router.post(
    '/invite',
    authenticate,
    requireRoles(ADMIN_ROLES.SUPER_ADMIN),
    validateRequest({ body: inviteAdminSchema }),
    controller.invite,
  );

  router.post(
    '/setup',
    authRateLimiter,
    validateRequest({ body: setupAdminSchema }),
    controller.setup,
  );

  router.post('/login', authRateLimiter, validateRequest({ body: loginSchema }), controller.login);

  router.post(
    '/refresh',
    authRateLimiter,
    validateRequest({ body: refreshSessionSchema }),
    controller.refresh,
  );

  router.post('/logout', validateRequest({ body: logoutSchema }), controller.logout);

  router.get('/session', authenticate, controller.getSession);

  return router;
}

/**
 * Default mounted router when Firestore data layer (`firebase-admin`) is not yet wired.
 * Preserves 501 NOT_IMPLEMENTED until `firebase-admin` package installation is approved.
 */
export const authRoutes = Router();
authRoutes.all('/', (_req: Request, _res: Response, next: NextFunction) => {
  next(ApiError.notImplemented('Auth endpoints are awaiting firebase-admin Firestore adapter'));
});
authRoutes.all('/*rest', (_req: Request, _res: Response, next: NextFunction) => {
  next(ApiError.notImplemented('Auth endpoints are awaiting firebase-admin Firestore adapter'));
});
