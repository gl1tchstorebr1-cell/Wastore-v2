import { Router, type NextFunction, type Request, type Response } from 'express';
import { createRequireAuthMiddleware } from '../../middleware/authMiddleware.ts';
import type { AuthService } from '../../services/authService.ts';
import type { AuthorizationService } from '../../services/authorizationService.ts';

export interface AuthRouterDeps {
  authService: AuthService;
  authorizationService: AuthorizationService;
}

export function createAuthRouter(deps: AuthRouterDeps): Router {
  const router = Router();
  const requireAuth = createRequireAuthMiddleware(deps);

  router.get('/me', requireAuth, (req: Request, res: Response) => {
    res.status(200).json({
      ok: true,
      data: req.auth,
      requestId: req.context?.requestId,
    });
  });

  router.patch('/profile', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const updated = await deps.authService.updateOwnProfile(req.auth!.user.id, body);
      res.status(200).json({
        ok: true,
        data: updated,
        requestId: req.context?.requestId,
      });
    } catch (error) {
      next(error);
    }
  });

  // Rota explicitamente blindada: bloqueia qualquer tentativa de auto-promoção a platform_owner
  router.post('/platform-role', requireAuth, (_req: Request, _res: Response, next: NextFunction) => {
    try {
      deps.authorizationService.rejectPlatformSelfPromotion();
    } catch (error) {
      next(error);
    }
  });

  return router;
}
