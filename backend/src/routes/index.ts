import type { PrismaClient } from '@prisma/client';
import { Router } from 'express';
import { env } from '../config/env.js';
import { getPrismaClient } from '../config/prisma.js';
import { PrismaAdminsRepository } from '../repositories/prisma/prismaAdmins.repository.js';
import { PrismaAuditLogsRepository } from '../repositories/prisma/prismaAuditLogs.repository.js';
import { PrismaAdminAuthRepository } from '../repositories/prisma/prismaAuth.repository.js';
import { PrismaDashboardRepository } from '../repositories/prisma/prismaDashboard.repository.js';
import { PrismaNotificationsRepository } from '../repositories/prisma/prismaNotifications.repository.js';
import { PrismaProfileRepository } from '../repositories/prisma/prismaProfile.repository.js';
import { PrismaRolesRepository } from '../repositories/prisma/prismaRoles.repository.js';
import { PrismaUsersRepository } from '../repositories/prisma/prismaUsers.repository.js';
import { AdminsService } from '../services/admins.service.js';
import { AdminAuthService } from '../services/auth.service.js';
import { NotificationsService } from '../services/notifications.service.js';
import { ProfileService } from '../services/profile.service.js';
import { RolesService } from '../services/roles.service.js';
import { UsersService } from '../services/users.service.js';
import { createAdminsRouter } from './admins.routes.js';
import { createAuditLogsRouter } from './auditLogs.routes.js';
import { createAuthRouter } from './auth.routes.js';
import { createDashboardRouter } from './dashboard.routes.js';
import { healthRoutes } from './health.routes.js';
import { createNotificationsRouter } from './notifications.routes.js';
import { createProfileRouter } from './profile.routes.js';
import { createRolesRouter } from './roles.routes.js';
import { createUsersRouter } from './users.routes.js';

export interface ApiV1RouterOptions {
  prisma?: PrismaClient;
  jwtAccessSecret?: string;
}

export function createApiV1Router(options: ApiV1RouterOptions = {}): Router {
  const router = Router();
  const prisma = options.prisma ?? getPrismaClient();
  const secretProvider = () => options.jwtAccessSecret ?? env.JWT_ACCESS_SECRET;

  const authService = new AdminAuthService(new PrismaAdminAuthRepository(prisma), {
    jwtAccessSecret: secretProvider() ?? '',
    jwtAccessTtlSeconds: env.JWT_ACCESS_TTL_SECONDS,
    refreshTokenTtlDays: env.REFRESH_TOKEN_TTL_DAYS,
    inviteTtlHours: env.AUTH_INVITE_TTL_HOURS,
  });

  const usersService = new UsersService(new PrismaUsersRepository(prisma));
  const adminsService = new AdminsService(new PrismaAdminsRepository(prisma));
  const rolesService = new RolesService(new PrismaRolesRepository(prisma));
  const dashboardRepo = new PrismaDashboardRepository(prisma);
  const notificationsService = new NotificationsService(new PrismaNotificationsRepository(prisma));
  const auditLogsRepo = new PrismaAuditLogsRepository(prisma);
  const profileService = new ProfileService(new PrismaProfileRepository(prisma));

  router.use(healthRoutes);
  router.use('/auth', createAuthRouter(authService, { accessSecretProvider: secretProvider }));
  router.use('/dashboard', createDashboardRouter(dashboardRepo, secretProvider));
  router.use('/users', createUsersRouter(usersService, secretProvider));
  router.use('/admins', createAdminsRouter(adminsService, secretProvider));
  router.use('/roles', createRolesRouter(rolesService, secretProvider));
  router.use('/notifications', createNotificationsRouter(notificationsService, secretProvider));
  router.use('/audit-logs', createAuditLogsRouter(auditLogsRepo, secretProvider));
  router.use('/profile', createProfileRouter(profileService, secretProvider));

  return router;
}
