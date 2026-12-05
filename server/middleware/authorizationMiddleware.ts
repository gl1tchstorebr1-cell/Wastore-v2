import type { NextFunction, Request, Response } from 'express';
import type { AppPermission } from '../../packages/shared-types/saas.ts';
import type { AuthorizationService } from '../services/authorizationService.ts';
import { HttpError } from './errorHandler.ts';

/**
 * Middleware dedicado de AUTORIZAÇÃO (RBAC).
 * Valida a permissão solicitada utilizando exclusivamente o `req.auth` (JWT verificado)
 * e o `req.storeContext` já resolvido e validado no banco pelo middleware de contexto da loja.
 */
export function createRequireAuthorizedStorePermission(
  authorizationService: AuthorizationService,
  permission: AppPermission
) {
  return function requireAuthorizedStorePermissionMiddleware(
    req: Request,
    _res: Response,
    next: NextFunction
  ): void {
    try {
      if (!req.auth) {
        throw new HttpError(401, 'UNAUTHORIZED', 'Usuário não autenticado.');
      }

      const storeId = req.storeContext?.storeId;
      if (!storeId) {
        throw new HttpError(
          500,
          'STORE_CONTEXT_MISSING',
          'Contexto do estabelecimento não inicializado para validação de permissão.'
        );
      }

      authorizationService.assertStorePermission(req.auth, storeId, permission);
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function createRequirePlatformPermission(
  authorizationService: AuthorizationService,
  permission: AppPermission
) {
  return function requirePlatformPermissionMiddleware(
    req: Request,
    _res: Response,
    next: NextFunction
  ): void {
    try {
      if (!req.auth) {
        throw new HttpError(401, 'UNAUTHORIZED', 'Usuário não autenticado.');
      }

      authorizationService.assertPlatformPermission(req.auth, permission);
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Middleware exclusivo do painel Super Admin.
 * Exige estritamente platformRole === 'platform_owner', bloqueando lojistas,
 * platform_support e usuários sem papel global de proprietário da plataforma.
 */
export function createRequirePlatformOwner() {
  return function requirePlatformOwnerMiddleware(
    req: Request,
    _res: Response,
    next: NextFunction
  ): void {
    try {
      if (!req.auth) {
        throw new HttpError(401, 'UNAUTHORIZED', 'Usuário não autenticado.');
      }

      if (req.auth.platformRole !== 'platform_owner') {
        throw new HttpError(
          403,
          'PLATFORM_OWNER_REQUIRED',
          'Acesso exclusivo ao proprietário da plataforma (platform_owner).'
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

