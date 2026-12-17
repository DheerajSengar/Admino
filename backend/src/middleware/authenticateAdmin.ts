import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import type { AdminRole } from '../types/auth.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../utils/token.js';

export function createAuthenticateAdmin(
  accessSecretProvider: () => string | undefined = () => env.JWT_ACCESS_SECRET,
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const secret = accessSecretProvider();
    if (!secret) {
      next(ApiError.serviceUnavailable('Authentication secret is not configured'));
      return;
    }

    const authHeader = req.header('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next(ApiError.unauthorized('Missing or invalid Authorization header'));
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    const payload = verifyAccessToken(token, secret);
    if (!payload) {
      next(ApiError.unauthorized('Invalid or expired access token'));
      return;
    }

    const primaryRole = payload.roles[0] ?? 'MODERATOR';
    req.admin = {
      adminId: payload.sub,
      userId: payload.sub,
      role: primaryRole,
      roles: payload.roles,
      email: payload.email,
      permissions: payload.permissions,
    };
    next();
  };
}

export function requireRoles(...allowedRoles: AdminRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.admin) {
      next(ApiError.unauthorized());
      return;
    }

    const hasRole = req.admin.roles.some((role) => allowedRoles.includes(role));
    if (!hasRole) {
      next(ApiError.forbidden('Your role does not permit this operation'));
      return;
    }

    next();
  };
}

export function requirePermission(permissionKey: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.admin) {
      next(ApiError.unauthorized());
      return;
    }

    if (!req.admin.permissions.includes(permissionKey)) {
      next(ApiError.forbidden(`Missing required permission: ${permissionKey}`));
      return;
    }

    next();
  };
}
