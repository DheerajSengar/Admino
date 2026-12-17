import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { corsOptions } from './config/cors.js';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import { requestLogger } from './middleware/requestLogger.js';
import { createApiV1Router, type ApiV1RouterOptions } from './routes/index.js';

export function createApp(options: ApiV1RouterOptions = {}) {
  const app = express();

  app.use(helmet());
  app.use(cors(corsOptions));
  app.use(requestIdMiddleware);
  app.use(requestLogger);
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.use(env.apiPrefix, createApiV1Router(options));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
