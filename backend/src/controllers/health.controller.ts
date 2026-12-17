import type { Request, Response } from 'express';
import { getHealthStatus, getReadinessStatus } from '../services/health.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export function healthCheckController(_req: Request, res: Response): void {
  sendSuccess(res, getHealthStatus());
}

export async function readinessCheckController(_req: Request, res: Response): Promise<void> {
  const readiness = await getReadinessStatus();
  sendSuccess(res, readiness, readiness.status === 'ready' ? 200 : 503);
}
