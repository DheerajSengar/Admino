import { Router, type NextFunction, type Request, type Response } from 'express';
import { ApiError } from '../utils/ApiError.js';

export function createModulePlaceholderRouter(moduleName: string): Router {
  const router = Router();

  router.all('/', (_req: Request, _res: Response, next: NextFunction) => {
    next(ApiError.notImplemented(`${moduleName} endpoints are pending PostgreSQL integration`));
  });

  router.all('/*rest', (_req: Request, _res: Response, next: NextFunction) => {
    next(ApiError.notImplemented(`${moduleName} endpoints are pending PostgreSQL integration`));
  });

  return router;
}
