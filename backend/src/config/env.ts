import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  API_VERSION: z.string().min(1).default('v1'),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  DATABASE_URL: z.string().optional(),
  LOG_LEVEL: z.enum(['combined', 'common', 'dev', 'short', 'tiny']).default('dev'),
  JWT_ACCESS_SECRET: z.string().min(16).optional(),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(7),
  AUTH_INVITE_TTL_HOURS: z.coerce.number().int().positive().default(24),
  FIREBASE_PROJECT_ID: z.string().trim().optional(),
  FIREBASE_CLIENT_EMAIL: z.string().trim().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid backend environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  apiPrefix: `/api/${parsed.data.API_VERSION}`,
  corsOriginList: parsed.data.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  firebasePrivateKey: parsed.data.FIREBASE_PRIVATE_KEY
    ? parsed.data.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
    : undefined,
} as const;
