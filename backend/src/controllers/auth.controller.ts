import type { Request, Response } from 'express';
import type { AdminAuthService } from '../services/auth.service.js';
import type { AdminRole } from '../types/auth.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';

function getRequestMeta(req: Request) {
  return {
    ipAddress: req.ip || req.socket.remoteAddress || null,
    userAgent: req.header('user-agent') ?? null,
  };
}

export function createAuthController(authService: AdminAuthService) {
  return {
    async invite(req: Request, res: Response): Promise<void> {
      if (!req.admin) {
        throw ApiError.unauthorized();
      }
      const body = req.body as { email: string; fullName: string; roles: AdminRole[] };
      const result = await authService.inviteAdmin(body, req.admin.adminId, getRequestMeta(req));
      sendSuccess(res, result, 201);
    },

    async setup(req: Request, res: Response): Promise<void> {
      const body = req.body as { token: string; password: string };
      const result = await authService.completeAccountSetup(body, getRequestMeta(req));
      sendSuccess(res, result, 200);
    },

    async login(req: Request, res: Response): Promise<void> {
      const body = req.body as { email: string; password: string };
      const result = await authService.login(body, getRequestMeta(req));
      sendSuccess(res, result, 200);
    },

    async refresh(req: Request, res: Response): Promise<void> {
      const body = req.body as { refreshToken: string };
      const result = await authService.refreshSession(body.refreshToken, getRequestMeta(req));
      sendSuccess(res, result, 200);
    },

    async logout(req: Request, res: Response): Promise<void> {
      const body = (req.body ?? {}) as { refreshToken?: string };
      await authService.logout(body.refreshToken, req.admin?.adminId ?? null, getRequestMeta(req));
      sendSuccess(res, { loggedOut: true }, 200);
    },

    getSession(req: Request, res: Response): void {
      if (!req.admin) {
        throw ApiError.unauthorized();
      }
      sendSuccess(res, req.admin, 200);
    },
  };
}
