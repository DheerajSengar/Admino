import { Router } from 'express';
import {
  healthCheckController,
  readinessCheckController,
} from '../controllers/health.controller.js';

export const healthRoutes = Router();

healthRoutes.get('/health', healthCheckController);
healthRoutes.get('/ready', readinessCheckController);
