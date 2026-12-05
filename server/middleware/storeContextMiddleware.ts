import type { NextFunction, Request, Response } from 'express';
import type {
  StoreMemberRole,
  StoreRecord,
  StoreResolutionSource,
} from '../../packages/shared-types/saas.ts';
import type { StoreResolverService } from '../services/storeResolverService.ts';
import { HttpError } from './errorHandler.ts';

export interface RequestStoreContext {
  store: StoreRecord;
  storeId: string;
  role: StoreMemberRole | null;
  resolvedBy: StoreResolutionSource;
}

declare global {
  namespace Express {
    interface Request {
      storeContext?: RequestStoreContext;
    }
  }
}

export interface StoreContextMiddlewareOptions {
  storeResolverService: StoreResolverService;
  allowSuspendedForPlatformOwner?: boolean;
}

/**
 * Middleware de CONTEXTO DA LOJA (Multi-Tenant).
 * Executa sempre APÓS o middleware de autenticação (`req.auth`).
 * Resolve o estabelecimento alvo no PostgreSQL, valida associação do usuário,
 * bloqueia cross-tenant tampering e trata loja inexistente (404), sem acesso (403)
 * e loja suspensa/arquivada (403).
 */
export function createStoreContextMiddleware(options: StoreContextMiddlewareOptions) {
  return async function storeContextMiddleware(
    req: Request,
    _res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.auth) {
        throw new HttpError(401, 'UNAUTHORIZED', 'Usuário não autenticado.');
      }

      const rawRouteStoreId = req.params.storeId;
      const routeStoreId = Array.isArray(rawRouteStoreId) ? rawRouteStoreId[0] : rawRouteStoreId;
      const headerStoreId = req.header('x-store-id');
      const headerStoreSlug = req.header('x-store-slug');
      const forwardedHost = req.header('x-forwarded-host') || req.header('host');
      const bodyStoreId =
        req.body && typeof req.body === 'object' && typeof (req.body as Record<string, unknown>).store_id === 'string'
          ? String((req.body as Record<string, unknown>).store_id)
          : undefined;

      const resolved = await options.storeResolverService.resolveAndValidateStore(req.auth, {
        routeStoreId,
        headerStoreId,
        headerStoreSlug,
        hostname: forwardedHost,
        bodyStoreId,
        allowSuspendedForPlatformOwner: options.allowSuspendedForPlatformOwner,
      });

      req.storeContext = {
        store: resolved.store,
        storeId: resolved.store.id,
        role: resolved.role,
        resolvedBy: resolved.resolvedBy,
      };

      next();
    } catch (error) {
      next(error);
    }
  };
}
