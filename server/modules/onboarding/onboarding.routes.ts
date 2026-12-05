import { Router, type NextFunction, type Request, type Response } from 'express';
import { createRequireAuthMiddleware } from '../../middleware/authMiddleware.ts';
import { createRequirePlatformPermission } from '../../middleware/authorizationMiddleware.ts';
import type { AuthService } from '../../services/authService.ts';
import type { AuthorizationService } from '../../services/authorizationService.ts';
import type { StoreOnboardingService } from '../../services/storeOnboardingService.ts';

export interface OnboardingRouterDeps {
  authService: AuthService;
  authorizationService: AuthorizationService;
  storeOnboardingService: StoreOnboardingService;
}

function getParam(req: Request, key: string): string {
  const raw = req.params[key];
  return Array.isArray(raw) ? raw[0] : raw ?? '';
}

export function createOnboardingRouter(deps: OnboardingRouterDeps): Router {
  const router = Router();
  const requireAuth = createRequireAuthMiddleware({
    authService: deps.authService,
    authorizationService: deps.authorizationService,
  });
  const requirePlatformManage = createRequirePlatformPermission(
    deps.authorizationService,
    'platform:manage'
  );
  const requirePlatformRead = createRequirePlatformPermission(
    deps.authorizationService,
    'platform:read'
  );

  // Catálogo de planos disponíveis (sem cobrança recorrente nesta etapa)
  router.get('/plans', (req: Request, res: Response) => {
    res.status(200).json({
      ok: true,
      data: deps.storeOnboardingService.getPlanCatalog(),
      requestId: req.context?.requestId,
    });
  });

  // Verificação pública/autenticada de disponibilidade de slug (nunca expõe PII)
  router.get('/slug-availability', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rawSlug = typeof req.query.slug === 'string' ? req.query.slug : '';
      const result = await deps.storeOnboardingService.checkSlugAvailability(rawSlug);
      res.status(200).json({
        ok: true,
        data: result,
        requestId: req.context?.requestId,
      });
    } catch (error) {
      next(error);
    }
  });

  // MODELO 2 — CADASTRO AUTOMÁTICO (Self-Service pelo cliente autenticado)
  router.post(
    '/self-service',
    requireAuth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
          string,
          unknown
        >;
        const result = await deps.storeOnboardingService.createStoreSelfService(req.auth!, body);
        res.status(201).json({
          ok: true,
          data: result,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // MODELO 1 — CADASTRO MANUAL (exclusivo para platform_owner)
  router.post(
    '/manual',
    requireAuth,
    requirePlatformManage,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
          string,
          unknown
        >;
        const result = await deps.storeOnboardingService.createStoreManual(req.auth!, body);
        res.status(201).json({
          ok: true,
          data: result,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // Listagem de lojas cadastradas + convites (painel do platform_owner / platform_support)
  router.get(
    '/manual/stores',
    requireAuth,
    requirePlatformRead,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const stores = await deps.storeOnboardingService.listPlatformOnboardingStores(req.auth!);
        res.status(200).json({
          ok: true,
          data: stores,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // Pré-visualização segura do convite de ativação (e-mail mascarado, sem segredos)
  router.get(
    '/invitations/:token',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const preview = await deps.storeOnboardingService.getInvitationPreview(
          getParam(req, 'token')
        );
        res.status(200).json({
          ok: true,
          data: preview,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // Aceite seguro do convite de proprietário (requer autenticação com o e-mail convidado)
  router.post(
    '/invitations/:token/accept',
    requireAuth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const accepted = await deps.storeOnboardingService.acceptOwnerInvitation(
          req.auth!,
          getParam(req, 'token')
        );
        res.status(200).json({
          ok: true,
          data: accepted,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
