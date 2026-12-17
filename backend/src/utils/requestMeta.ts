import type { Request } from 'express';
import type { AuditContext } from '../repositories/prisma/prismaUsers.repository.js';

export function getAuditContext(req: Request, actorAdminId: string): AuditContext {
  return {
    actorAdminId,
    ipAddress: req.ip || req.socket.remoteAddress || null,
    userAgent: req.header('user-agent') ?? null,
  };
}
