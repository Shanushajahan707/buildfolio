import { Router } from 'express';
import {
  createReadinessHandler,
  getHealth,
  type DatabasePingResult,
} from '../controllers/health.controller.js';

export function createHealthRouter(
  ping?: () => Promise<DatabasePingResult>,
): Router {
  const router = Router();
  router.get('/', getHealth);
  if (ping) {
    router.get('/ready', createReadinessHandler(ping));
  }
  return router;
}
