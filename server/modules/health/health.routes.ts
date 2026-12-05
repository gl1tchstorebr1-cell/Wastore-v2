import { Router } from 'express';
import type { ServerEnvConfig } from '../../config/env.ts';
import { HealthController } from './health.controller.ts';
import { HealthService } from './health.service.ts';

export function createHealthRouter(env: ServerEnvConfig): Router {
  const router = Router();
  const healthService = new HealthService(env);
  const healthController = new HealthController(healthService);

  router.get('/', healthController.getHealth);
  router.get('/db', healthController.getDatabaseHealth);

  return router;
}
