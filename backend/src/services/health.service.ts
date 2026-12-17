import { env } from '../config/env.js';
import { getPrismaClient } from '../config/prisma.js';
import { getFirebaseConfigSummary } from './firebase.service.js';

export interface HealthStatus {
  status: 'ok';
  service: string;
  version: string;
  environment: string;
  uptimeSeconds: number;
  timestamp: string;
}

export interface ReadinessStatus {
  status: 'ready' | 'degraded';
  service: string;
  checks: {
    environment: 'ok';
    database: 'connected' | 'not_configured' | 'error';
    firebase: 'configured' | 'not_configured';
  };
  timestamp: string;
}

export function getHealthStatus(): HealthStatus {
  return {
    status: 'ok',
    service: 'adminflow-backend',
    version: env.API_VERSION,
    environment: env.NODE_ENV,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  };
}

export async function getReadinessStatus(): Promise<ReadinessStatus> {
  let database: ReadinessStatus['checks']['database'] = 'not_configured';

  if (env.DATABASE_URL) {
    try {
      const prisma = getPrismaClient();
      await prisma.$queryRawUnsafe('SELECT 1');
      database = 'connected';
    } catch {
      database = 'error';
    }
  }

  const firebaseSummary = getFirebaseConfigSummary();

  return {
    status: database === 'error' ? 'degraded' : 'ready',
    service: 'adminflow-backend',
    checks: {
      environment: 'ok',
      database,
      firebase: firebaseSummary.configured ? 'configured' : 'not_configured',
    },
    timestamp: new Date().toISOString(),
  };
}
