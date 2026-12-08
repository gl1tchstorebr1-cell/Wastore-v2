import { Router, type Request, type Response } from 'express';
import type { PushNotificationService } from '../../services/pushNotificationService.ts';

export interface PushRouterDeps {
  pushNotificationService: PushNotificationService;
}

/**
 * Rota pública segura expondo exclusivamente a chave pública VAPID
 * (a chave privada permanece estritamente em process.env no servidor).
 */
export function createPushRouter(deps: PushRouterDeps): Router {
  const router = Router();

  router.get('/vapid-public-key', (req: Request, res: Response) => {
    const config = deps.pushNotificationService.getPublicVapidConfig();
    res.status(200).json({
      ok: true,
      data: config,
      requestId: req.context?.requestId,
    });
  });

  return router;
}
