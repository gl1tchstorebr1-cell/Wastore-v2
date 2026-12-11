import { Router, type NextFunction, type Request, type Response } from 'express';
import type { AppPermission } from '../../../packages/shared-types/saas.ts';
import { createRequireAuthMiddleware } from '../../middleware/authMiddleware.ts';
import { createRequireAuthorizedStorePermission } from '../../middleware/authorizationMiddleware.ts';
import { createStoreContextMiddleware } from '../../middleware/storeContextMiddleware.ts';
import type { AuthService } from '../../services/authService.ts';
import type { AuthorizationService } from '../../services/authorizationService.ts';
import type { OrderRealtimeHub } from '../../services/orderRealtimeHub.ts';
import type { PushNotificationService } from '../../services/pushNotificationService.ts';
import type { QrCodeService } from '../../services/qrCodeService.ts';
import type { StoreBrandingService } from '../../services/storeBrandingService.ts';
import type { StoreBuilderService } from '../../services/storeBuilderService.ts';
import type { StoreCommerceService } from '../../services/storeCommerceService.ts';
import type { StoreResolverService } from '../../services/storeResolverService.ts';

export interface StoresRouterDeps {
  authService: AuthService;
  authorizationService: AuthorizationService;
  storeResolverService: StoreResolverService;
  storeBrandingService: StoreBrandingService;
  storeBuilderService: StoreBuilderService;
  pushNotificationService?: PushNotificationService;
  qrCodeService?: QrCodeService;
  storeCommerceService?: StoreCommerceService;
  realtimeHub?: OrderRealtimeHub;
}

function getParam(req: Request, key: string): string {
  const raw = req.params[key];
  return Array.isArray(raw) ? raw[0] : raw ?? '';
}

function extractBearerToken(req: Request): string | undefined {
  const raw = req.header('authorization');
  if (!raw) return undefined;
  const match = raw.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || undefined;
}

export function createStoresRouter(deps: StoresRouterDeps): Router {
  const router = Router();
  const requireAuth = createRequireAuthMiddleware({
    authService: deps.authService,
    authorizationService: deps.authorizationService,
  });
  const requireStoreContext = createStoreContextMiddleware({
    storeResolverService: deps.storeResolverService,
  });
  const requirePermission = (permission: AppPermission) =>
    createRequireAuthorizedStorePermission(deps.authorizationService, permission);

  // Resolve e retorna o contexto autorizado do estabelecimento ativo (com RLS ativa)
  router.get(
    '/context',
    requireAuth,
    requireStoreContext,
    requirePermission('store:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const ctx = await deps.storeResolverService.loadAuthorizedStoreContext(req.auth!, {
          store: req.storeContext!.store,
          role: req.storeContext!.role,
          resolvedBy: req.storeContext!.resolvedBy,
        });
        res.status(200).json({
          ok: true,
          data: ctx,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // Contexto autorizado por :storeId (pipeline: Auth -> StoreContext -> Authorization -> RLS)
  router.get(
    '/:storeId/context',
    requireAuth,
    requireStoreContext,
    requirePermission('store:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const ctx = await deps.storeResolverService.loadAuthorizedStoreContext(req.auth!, {
          store: req.storeContext!.store,
          role: req.storeContext!.role,
          resolvedBy: req.storeContext!.resolvedBy,
        });
        res.status(200).json({
          ok: true,
          data: ctx,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // Lê identidade visual do estabelecimento autorizado sob RLS
  router.get(
    '/:storeId/branding',
    requireAuth,
    requireStoreContext,
    requirePermission('store:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const identity = await deps.storeBrandingService.getStoreBranding(
          req.auth!,
          req.storeContext!.storeId
        );
        res.status(200).json({
          ok: true,
          data: identity,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // Atualiza identidade visual da loja com sanitização contra HTML/JS e RLS
  router.patch(
    '/:storeId/branding',
    requireAuth,
    requireStoreContext,
    requirePermission('settings:write'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const updated = await deps.storeBrandingService.updateStoreBranding(
          req.auth!,
          req.storeContext!.storeId,
          req.body
        );
        res.status(200).json({
          ok: true,
          data: updated,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // Upload seguro de logo ou favicon para Supabase Storage isolado por store_id
  router.post(
    '/:storeId/branding/assets',
    requireAuth,
    requireStoreContext,
    requirePermission('settings:write'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await deps.storeBrandingService.uploadStoreBrandingAsset(
          req.auth!,
          req.storeContext!.storeId,
          extractBearerToken(req),
          req.body
        );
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

  // =========================================================================
  // VISUAL STORE BUILDER (Draft, Publicação, Templates e Histórico sob RLS)
  // =========================================================================
  router.get(
    '/:storeId/builder',
    requireAuth,
    requireStoreContext,
    requirePermission('settings:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const state = await deps.storeBuilderService.getStoreBuilderState(
          req.auth!,
          req.storeContext!.storeId
        );
        res.status(200).json({
          ok: true,
          data: state,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.put(
    '/:storeId/builder/draft',
    requireAuth,
    requireStoreContext,
    requirePermission('settings:write'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const state = await deps.storeBuilderService.saveStoreBuilderDraft(
          req.auth!,
          req.storeContext!.storeId,
          req.body
        );
        res.status(200).json({
          ok: true,
          data: state,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/:storeId/builder/publish',
    requireAuth,
    requireStoreContext,
    requirePermission('settings:write'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const state = await deps.storeBuilderService.publishStoreBuilder(
          req.auth!,
          req.storeContext!.storeId,
          req.body
        );
        res.status(200).json({
          ok: true,
          data: state,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/:storeId/builder/apply-template',
    requireAuth,
    requireStoreContext,
    requirePermission('settings:write'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const state = await deps.storeBuilderService.applyStoreBuilderTemplate(
          req.auth!,
          req.storeContext!.storeId,
          req.body
        );
        res.status(200).json({
          ok: true,
          data: state,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    '/:storeId/builder/versions',
    requireAuth,
    requireStoreContext,
    requirePermission('settings:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const versions = await deps.storeBuilderService.listStoreBuilderVersions(
          req.auth!,
          req.storeContext!.storeId
        );
        res.status(200).json({
          ok: true,
          data: versions,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/:storeId/builder/versions/:versionId/restore',
    requireAuth,
    requireStoreContext,
    requirePermission('settings:write'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const state = await deps.storeBuilderService.restoreStoreBuilderVersion(
          req.auth!,
          req.storeContext!.storeId,
          getParam(req, 'versionId'),
          req.body
        );
        res.status(200).json({
          ok: true,
          data: state,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // Detalhes + configurações de um estabelecimento autorizado
  router.get(
    '/:storeId',
    requireAuth,
    requireStoreContext,
    requirePermission('store:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const ctx = await deps.storeResolverService.loadAuthorizedStoreContext(req.auth!, {
          store: req.storeContext!.store,
          role: req.storeContext!.role,
          resolvedBy: req.storeContext!.resolvedBy,
        });
        res.status(200).json({
          ok: true,
          data: {
            store: ctx.store,
            settings: ctx.settings,
          },
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // Atualização de configurações da loja (restrita a store_owner, store_admin e platform_owner)
  router.patch(
    '/:storeId/settings',
    requireAuth,
    requireStoreContext,
    requirePermission('settings:write'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
          string,
          unknown
        >;
        const updated = await deps.authorizationService.updateStoreSettingsForActor(
          req.auth!,
          req.storeContext!.storeId,
          body
        );
        res.status(200).json({
          ok: true,
          data: updated,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // Lista membros da loja (restrita a quem tem team:read naquela loja)
  router.get(
    '/:storeId/members',
    requireAuth,
    requireStoreContext,
    requirePermission('team:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const members = await deps.authorizationService.listStoreMembersForActor(
          req.auth!,
          req.storeContext!.storeId
        );
        res.status(200).json({
          ok: true,
          data: members,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // Associa um usuário existente (por e-mail ou userId) à loja
  router.post(
    '/:storeId/members',
    requireAuth,
    requireStoreContext,
    requirePermission('team:manage'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
          string,
          unknown
        >;
        const added = await deps.authorizationService.addStoreMemberForActor(
          req.auth!,
          req.storeContext!.storeId,
          {
            userId: body.userId,
            email: body.email,
            role: body.role,
          }
        );
        res.status(201).json({
          ok: true,
          data: added,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // Altera papel ou status de um membro da loja
  router.patch(
    '/:storeId/members/:memberId',
    requireAuth,
    requireStoreContext,
    requirePermission('team:manage'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
          string,
          unknown
        >;
        const updated = await deps.authorizationService.updateStoreMemberForActor(
          req.auth!,
          req.storeContext!.storeId,
          getParam(req, 'memberId'),
          {
            role: body.role,
            status: body.status,
          }
        );
        res.status(200).json({
          ok: true,
          data: updated,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // Remove associação de membro da loja
  router.delete(
    '/:storeId/members/:memberId',
    requireAuth,
    requireStoreContext,
    requirePermission('team:manage'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await deps.authorizationService.removeStoreMemberForActor(
          req.auth!,
          req.storeContext!.storeId,
          getParam(req, 'memberId')
        );
        res.status(200).json({
          ok: true,
          data: result,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // =========================================================================
  // NOTIFICAÇÕES PUSH WEB (VAPID) — MULTI-TENANT + RLS
  // =========================================================================
  router.get(
    '/:storeId/push/subscriptions',
    requireAuth,
    requireStoreContext,
    requirePermission('store:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!deps.pushNotificationService) {
          res.status(200).json({ ok: true, data: [], requestId: req.context?.requestId });
          return;
        }
        const subs = await deps.pushNotificationService.listMerchantSubscriptions(
          req.auth!,
          req.storeContext!.storeId
        );
        res.status(200).json({
          ok: true,
          data: subs,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/:storeId/push/subscriptions',
    requireAuth,
    requireStoreContext,
    requirePermission('store:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!deps.pushNotificationService) {
          res.status(503).json({
            ok: false,
            error: { code: 'PUSH_UNAVAILABLE', message: 'Serviço push indisponível.' },
          });
          return;
        }
        const saved = await deps.pushNotificationService.upsertMerchantSubscription(
          req.auth!,
          req.storeContext!.storeId,
          req.body,
          req.header('user-agent') || undefined
        );
        res.status(201).json({
          ok: true,
          data: saved,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.delete(
    '/:storeId/push/subscriptions/:subscriptionId',
    requireAuth,
    requireStoreContext,
    requirePermission('store:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!deps.pushNotificationService) {
          res.status(503).json({
            ok: false,
            error: { code: 'PUSH_UNAVAILABLE', message: 'Serviço push indisponível.' },
          });
          return;
        }
        const result = await deps.pushNotificationService.deleteMerchantSubscription(
          req.auth!,
          req.storeContext!.storeId,
          getParam(req, 'subscriptionId')
        );
        res.status(200).json({
          ok: true,
          data: result,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    '/:storeId/push/preferences',
    requireAuth,
    requireStoreContext,
    requirePermission('store:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!deps.pushNotificationService) {
          res.status(503).json({
            ok: false,
            error: { code: 'PUSH_UNAVAILABLE', message: 'Serviço push indisponível.' },
          });
          return;
        }
        const prefs = await deps.pushNotificationService.getMerchantPreferences(
          req.auth!,
          req.storeContext!.storeId
        );
        res.status(200).json({
          ok: true,
          data: prefs,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.patch(
    '/:storeId/push/preferences',
    requireAuth,
    requireStoreContext,
    requirePermission('store:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!deps.pushNotificationService) {
          res.status(503).json({
            ok: false,
            error: { code: 'PUSH_UNAVAILABLE', message: 'Serviço push indisponível.' },
          });
          return;
        }
        const prefs = await deps.pushNotificationService.updateMerchantPreferences(
          req.auth!,
          req.storeContext!.storeId,
          req.body
        );
        res.status(200).json({
          ok: true,
          data: prefs,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/:storeId/push/send',
    requireAuth,
    requireStoreContext,
    requirePermission('orders:manage'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!deps.pushNotificationService) {
          res.status(503).json({
            ok: false,
            error: { code: 'PUSH_UNAVAILABLE', message: 'Serviço push indisponível.' },
          });
          return;
        }
        const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
          string,
          unknown
        >;
        const summary = await deps.pushNotificationService.sendStorePushNotification(
          req.storeContext!.storeId,
          {
            ...body,
            storeSlug: req.storeContext!.store.slug,
          }
        );
        res.status(200).json({
          ok: true,
          data: summary,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // =========================================================================
  // QR CODES DA LOJA — MULTI-TENANT + RBAC 5 PAPÉIS + RLS
  // =========================================================================
  router.get(
    '/:storeId/qrcodes',
    requireAuth,
    requireStoreContext,
    requirePermission('store:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!deps.qrCodeService) {
          res.status(200).json({ ok: true, data: [], requestId: req.context?.requestId });
          return;
        }
        const items = await deps.qrCodeService.listStoreQrCodes(
          req.auth!,
          req.storeContext!.storeId,
          req.storeContext!.role,
          {
            search: typeof req.query.search === 'string' ? req.query.search : undefined,
            qrType: typeof req.query.qrType === 'string' ? req.query.qrType : undefined,
            mode: typeof req.query.mode === 'string' ? req.query.mode : undefined,
          }
        );
        res.status(200).json({
          ok: true,
          data: items,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/:storeId/qrcodes',
    requireAuth,
    requireStoreContext,
    requirePermission('store:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!deps.qrCodeService) {
          res.status(503).json({
            ok: false,
            error: { code: 'QR_SERVICE_UNAVAILABLE', message: 'Serviço de QR Codes indisponível.' },
          });
          return;
        }
        const created = await deps.qrCodeService.createStoreQrCode(
          req.auth!,
          req.storeContext!.storeId,
          req.storeContext!.role,
          req.body
        );
        res.status(201).json({
          ok: true,
          data: created,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.patch(
    '/:storeId/qrcodes/:qrId',
    requireAuth,
    requireStoreContext,
    requirePermission('store:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!deps.qrCodeService) {
          res.status(503).json({
            ok: false,
            error: { code: 'QR_SERVICE_UNAVAILABLE', message: 'Serviço de QR Codes indisponível.' },
          });
          return;
        }
        const updated = await deps.qrCodeService.updateStoreQrCode(
          req.auth!,
          req.storeContext!.storeId,
          req.storeContext!.role,
          getParam(req, 'qrId'),
          req.body
        );
        res.status(200).json({
          ok: true,
          data: updated,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/:storeId/qrcodes/:qrId/duplicate',
    requireAuth,
    requireStoreContext,
    requirePermission('store:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!deps.qrCodeService) {
          res.status(503).json({
            ok: false,
            error: { code: 'QR_SERVICE_UNAVAILABLE', message: 'Serviço de QR Codes indisponível.' },
          });
          return;
        }
        const copy = await deps.qrCodeService.duplicateStoreQrCode(
          req.auth!,
          req.storeContext!.storeId,
          req.storeContext!.role,
          getParam(req, 'qrId')
        );
        res.status(201).json({
          ok: true,
          data: copy,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/:storeId/qrcodes/:qrId/download',
    requireAuth,
    requireStoreContext,
    requirePermission('store:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!deps.qrCodeService) {
          res.status(503).json({
            ok: false,
            error: { code: 'QR_SERVICE_UNAVAILABLE', message: 'Serviço de QR Codes indisponível.' },
          });
          return;
        }
        const result = await deps.qrCodeService.incrementDownloadCount(
          req.auth!,
          req.storeContext!.storeId,
          req.storeContext!.role,
          getParam(req, 'qrId')
        );
        res.status(200).json({
          ok: true,
          data: result,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.delete(
    '/:storeId/qrcodes/:qrId',
    requireAuth,
    requireStoreContext,
    requirePermission('store:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!deps.qrCodeService) {
          res.status(503).json({
            ok: false,
            error: { code: 'QR_SERVICE_UNAVAILABLE', message: 'Serviço de QR Codes indisponível.' },
          });
          return;
        }
        const deleted = await deps.qrCodeService.deleteStoreQrCode(
          req.auth!,
          req.storeContext!.storeId,
          req.storeContext!.role,
          getParam(req, 'qrId')
        );
        res.status(200).json({
          ok: true,
          data: deleted,
          requestId: req.context?.requestId,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  // =========================================================================
  // COMÉRCIO (Catálogo, Pedidos, Cupons, Avaliações, Fidelidade, CRM & SSE)
  // =========================================================================
  const ensureCommerceService = (res: Response): StoreCommerceService | null => {
    if (!deps.storeCommerceService) {
      res.status(503).json({
        ok: false,
        error: { code: 'COMMERCE_UNAVAILABLE', message: 'Serviço comercial indisponível.' },
      });
      return null;
    }
    return deps.storeCommerceService;
  };

  router.get(
    '/:storeId/commerce',
    requireAuth,
    requireStoreContext,
    requirePermission('store:read'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const svc = ensureCommerceService(res);
        if (!svc) return;
        const data = await svc.getAdminCommerceState(req.auth!, req.storeContext!.storeId);
        res.status(200).json({ ok: true, data, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  // Stream SSE autenticado em tempo real para novos pedidos e atualizações
  router.get(
    '/:storeId/commerce/orders/stream',
    requireAuth,
    requireStoreContext,
    requirePermission('orders:read'),
    (req: Request, res: Response) => {
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      const storeId = req.storeContext!.storeId;
      res.write(`event: connected\ndata: ${JSON.stringify({ storeId, timestamp: new Date().toISOString() })}\n\n`);

      const unsubscribe = deps.realtimeHub?.subscribe(storeId, (event) => {
        res.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
      });

      const heartbeat = setInterval(() => {
        res.write(`: ping ${Date.now()}\n\n`);
      }, 25000);

      req.on('close', () => {
        clearInterval(heartbeat);
        unsubscribe?.();
      });
    }
  );

  router.put(
    '/:storeId/commerce/settings',
    requireAuth,
    requireStoreContext,
    requirePermission('settings:write'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const svc = ensureCommerceService(res);
        if (!svc) return;
        const data = await svc.saveCommerceSettings(req.auth!, req.storeContext!.storeId, req.body);
        res.status(200).json({ ok: true, data, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  router.put(
    '/:storeId/commerce/categories/:categoryId',
    requireAuth,
    requireStoreContext,
    requirePermission('catalog:write'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const svc = ensureCommerceService(res);
        if (!svc) return;
        const data = await svc.upsertCategory(
          req.auth!,
          req.storeContext!.storeId,
          getParam(req, 'categoryId'),
          req.body
        );
        res.status(200).json({ ok: true, data, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  router.delete(
    '/:storeId/commerce/categories/:categoryId',
    requireAuth,
    requireStoreContext,
    requirePermission('catalog:write'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const svc = ensureCommerceService(res);
        if (!svc) return;
        const data = await svc.deleteCategory(
          req.auth!,
          req.storeContext!.storeId,
          getParam(req, 'categoryId')
        );
        res.status(200).json({ ok: true, data, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  router.put(
    '/:storeId/commerce/products/:productId',
    requireAuth,
    requireStoreContext,
    requirePermission('catalog:write'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const svc = ensureCommerceService(res);
        if (!svc) return;
        const data = await svc.upsertProduct(
          req.auth!,
          req.storeContext!.storeId,
          getParam(req, 'productId'),
          req.body
        );
        res.status(200).json({ ok: true, data, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  router.delete(
    '/:storeId/commerce/products/:productId',
    requireAuth,
    requireStoreContext,
    requirePermission('catalog:write'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const svc = ensureCommerceService(res);
        if (!svc) return;
        const data = await svc.deleteProduct(
          req.auth!,
          req.storeContext!.storeId,
          getParam(req, 'productId')
        );
        res.status(200).json({ ok: true, data, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/:storeId/commerce/catalog/replace',
    requireAuth,
    requireStoreContext,
    requirePermission('catalog:write'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const svc = ensureCommerceService(res);
        if (!svc) return;
        const data = await svc.replaceCatalog(req.auth!, req.storeContext!.storeId, req.body);
        res.status(200).json({ ok: true, data, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  router.put(
    '/:storeId/commerce/coupons/:couponId',
    requireAuth,
    requireStoreContext,
    requirePermission('catalog:write'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const svc = ensureCommerceService(res);
        if (!svc) return;
        const data = await svc.upsertCoupon(
          req.auth!,
          req.storeContext!.storeId,
          getParam(req, 'couponId'),
          req.body
        );
        res.status(200).json({ ok: true, data, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  router.delete(
    '/:storeId/commerce/coupons/:couponId',
    requireAuth,
    requireStoreContext,
    requirePermission('catalog:write'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const svc = ensureCommerceService(res);
        if (!svc) return;
        const data = await svc.deleteCoupon(
          req.auth!,
          req.storeContext!.storeId,
          getParam(req, 'couponId')
        );
        res.status(200).json({ ok: true, data, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  router.patch(
    '/:storeId/commerce/orders/:orderId/status',
    requireAuth,
    requireStoreContext,
    requirePermission('orders:manage'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const svc = ensureCommerceService(res);
        if (!svc) return;
        const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
          string,
          unknown
        >;
        const data = await svc.updateOrderStatus(
          req.auth!,
          req.storeContext!.storeId,
          getParam(req, 'orderId'),
          body.status,
          req.storeContext!.store.slug
        );
        res.status(200).json({ ok: true, data, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  router.patch(
    '/:storeId/commerce/orders/:orderId/payment',
    requireAuth,
    requireStoreContext,
    requirePermission('orders:manage'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const svc = ensureCommerceService(res);
        if (!svc) return;
        const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
          string,
          unknown
        >;
        const data = await svc.updateOrderPayment(
          req.auth!,
          req.storeContext!.storeId,
          getParam(req, 'orderId'),
          body.paymentStatus
        );
        res.status(200).json({ ok: true, data, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  router.delete(
    '/:storeId/commerce/orders',
    requireAuth,
    requireStoreContext,
    requirePermission('settings:write'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const svc = ensureCommerceService(res);
        if (!svc) return;
        const data = await svc.clearOrders(req.auth!, req.storeContext!.storeId);
        res.status(200).json({ ok: true, data, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  router.delete(
    '/:storeId/commerce/reviews/:reviewId',
    requireAuth,
    requireStoreContext,
    requirePermission('orders:manage'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const svc = ensureCommerceService(res);
        if (!svc) return;
        const data = await svc.deleteReview(
          req.auth!,
          req.storeContext!.storeId,
          getParam(req, 'reviewId')
        );
        res.status(200).json({ ok: true, data, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/:storeId/commerce/points/adjust',
    requireAuth,
    requireStoreContext,
    requirePermission('orders:manage'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const svc = ensureCommerceService(res);
        if (!svc) return;
        const data = await svc.adjustCustomerPoints(
          req.auth!,
          req.storeContext!.storeId,
          req.body
        );
        res.status(200).json({ ok: true, data, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  router.put(
    '/:storeId/commerce/crm/:phoneKey',
    requireAuth,
    requireStoreContext,
    requirePermission('orders:manage'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const svc = ensureCommerceService(res);
        if (!svc) return;
        const data = await svc.upsertCrmProfile(
          req.auth!,
          req.storeContext!.storeId,
          getParam(req, 'phoneKey'),
          req.body
        );
        res.status(200).json({ ok: true, data, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  router.delete(
    '/:storeId/commerce/crm/:phoneKey',
    requireAuth,
    requireStoreContext,
    requirePermission('orders:manage'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const svc = ensureCommerceService(res);
        if (!svc) return;
        const data = await svc.deleteCrmProfile(
          req.auth!,
          req.storeContext!.storeId,
          getParam(req, 'phoneKey')
        );
        res.status(200).json({ ok: true, data, requestId: req.context?.requestId });
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
