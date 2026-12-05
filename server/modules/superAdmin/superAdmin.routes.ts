import { Router, type NextFunction, type Request, type Response } from 'express';
import type {
  PlatformRole,
  SuperAdminStoreStatusAction,
  UpdatePlatformSettingsInput,
  UpdateSuperAdminStoreInput,
} from '../../../packages/shared-types/saas.ts';
import { createRequireAuthMiddleware } from '../../middleware/authMiddleware.ts';
import { createRequirePlatformOwner } from '../../middleware/authorizationMiddleware.ts';
import type { AuthService } from '../../services/authService.ts';
import type { AuthorizationService } from '../../services/authorizationService.ts';
import type { AuditRequestMeta, SuperAdminService } from '../../services/superAdminService.ts';

export interface SuperAdminRouterDeps {
  authService: AuthService;
  authorizationService: AuthorizationService;
  superAdminService: SuperAdminService;
}

function getParam(req: Request, key: string): string {
  const raw = req.params[key];
  return Array.isArray(raw) ? raw[0] : raw ?? '';
}

function getQueryString(req: Request, key: string): string | undefined {
  const raw = req.query[key];
  return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined;
}

function extractAuditMeta(req: Request): AuditRequestMeta {
  const forwarded = req.header('x-forwarded-for');
  const ipAddress = (forwarded ? forwarded.split(',')[0]?.trim() : req.ip) || null;
  const userAgent = req.header('user-agent')?.slice(0, 240) || null;
  return { ipAddress, userAgent };
}

/**
 * Rotas exclusivas do painel Super Admin (/api/super-admin/*).
 * TODAS as rotas exigem autenticação válida (requireAuth) + platform_owner (requirePlatformOwner).
 */
export function createSuperAdminRouter(deps: SuperAdminRouterDeps): Router {
  const router = Router();
  const requireAuth = createRequireAuthMiddleware({
    authService: deps.authService,
    authorizationService: deps.authorizationService,
  });
  const requirePlatformOwner = createRequirePlatformOwner();

  // Trava global no roteador: nenhuma rota aqui pode ser acessada sem platform_owner
  router.use(requireAuth, requirePlatformOwner);

  router.get('/dashboard', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const summary = await deps.superAdminService.getDashboardSummary(req.auth!);
      res.status(200).json({ ok: true, data: summary, requestId: req.context?.requestId });
    } catch (error) {
      next(error);
    }
  });

  router.get('/stores', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const stores = await deps.superAdminService.listStores(req.auth!, {
        search: getQueryString(req, 'search'),
        status: getQueryString(req, 'status'),
        plan: getQueryString(req, 'plan'),
        segment: getQueryString(req, 'segment'),
        limit: Number(getQueryString(req, 'limit')) || undefined,
      });
      res.status(200).json({ ok: true, data: stores, requestId: req.context?.requestId });
    } catch (error) {
      next(error);
    }
  });

  router.post('/stores', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const created = await deps.superAdminService.createStoreManual(
        req.auth!,
        body,
        extractAuditMeta(req)
      );
      res.status(201).json({ ok: true, data: created, requestId: req.context?.requestId });
    } catch (error) {
      next(error);
    }
  });

  router.get('/stores/:storeId', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const detail = await deps.superAdminService.getStoreDetail(
        req.auth!,
        getParam(req, 'storeId')
      );
      res.status(200).json({ ok: true, data: detail, requestId: req.context?.requestId });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/stores/:storeId', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as UpdateSuperAdminStoreInput;
      const updated = await deps.superAdminService.updateStore(
        req.auth!,
        getParam(req, 'storeId'),
        body,
        extractAuditMeta(req)
      );
      res.status(200).json({ ok: true, data: updated, requestId: req.context?.requestId });
    } catch (error) {
      next(error);
    }
  });

  router.post('/stores/:storeId/status', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
        action?: SuperAdminStoreStatusAction;
        reason?: string;
      };
      const updated = await deps.superAdminService.changeStoreStatus(
        req.auth!,
        getParam(req, 'storeId'),
        body.action as SuperAdminStoreStatusAction,
        body.reason,
        extractAuditMeta(req)
      );
      res.status(200).json({ ok: true, data: updated, requestId: req.context?.requestId });
    } catch (error) {
      next(error);
    }
  });

  router.get('/plans', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const overview = await deps.superAdminService.getPlansOverview(req.auth!);
      res.status(200).json({ ok: true, data: overview, requestId: req.context?.requestId });
    } catch (error) {
      next(error);
    }
  });

  router.get('/users', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const users = await deps.superAdminService.listUsers(req.auth!, {
        search: getQueryString(req, 'search'),
        roleFilter: getQueryString(req, 'roleFilter'),
      });
      res.status(200).json({ ok: true, data: users, requestId: req.context?.requestId });
    } catch (error) {
      next(error);
    }
  });

  router.patch(
    '/users/:userId/platform-role',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
          role?: PlatformRole | null;
        };
        const updated = await deps.superAdminService.updateUserPlatformRole(
          req.auth!,
          getParam(req, 'userId'),
          { role: body.role === undefined ? null : body.role },
          extractAuditMeta(req)
        );
        res.status(200).json({ ok: true, data: updated, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/users/:userId/memberships',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
          string,
          unknown
        >;
        const membership = await deps.superAdminService.upsertUserStoreMembership(
          req.auth!,
          getParam(req, 'userId'),
          {
            storeId: body.storeId,
            role: body.role,
            status: body.status,
          },
          extractAuditMeta(req)
        );
        res.status(200).json({ ok: true, data: membership, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  router.delete(
    '/memberships/:membershipId',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await deps.superAdminService.removeUserStoreMembership(
          req.auth!,
          getParam(req, 'membershipId'),
          extractAuditMeta(req)
        );
        res.status(200).json({ ok: true, data: result, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  router.get('/settings', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const settings = await deps.superAdminService.getPlatformSettings(req.auth!);
      res.status(200).json({ ok: true, data: settings, requestId: req.context?.requestId });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/settings', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = (req.body && typeof req.body === 'object'
        ? req.body
        : {}) as UpdatePlatformSettingsInput;
      const updated = await deps.superAdminService.updatePlatformSettings(
        req.auth!,
        body,
        extractAuditMeta(req)
      );
      res.status(200).json({ ok: true, data: updated, requestId: req.context?.requestId });
    } catch (error) {
      next(error);
    }
  });

  router.get('/audit-logs', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const logs = await deps.superAdminService.listAuditLogs(req.auth!, {
        action: getQueryString(req, 'action'),
        targetType: getQueryString(req, 'targetType'),
        search: getQueryString(req, 'search'),
        limit: Number(getQueryString(req, 'limit')) || undefined,
      });
      res.status(200).json({ ok: true, data: logs, requestId: req.context?.requestId });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
