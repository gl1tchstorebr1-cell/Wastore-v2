import type { NextFunction, Request, Response } from 'express';
import type { AppPermission, AuthAccessContext } from '../../packages/shared-types/saas.ts';
import type { AuthService } from '../services/authService.ts';
import { extractBearerToken } from '../services/authService.ts';
import type { AuthorizationService } from '../services/authorizationService.ts';
import { HttpError } from './errorHandler.ts';

declare global {
  namespace Express {
    interface Request {
      auth?: AuthAccessContext;
    }
  }
}

export interface AuthMiddlewareDeps {
  authService: AuthService;
  authorizationService: AuthorizationService;
}

/**
 * Exige Bearer Token válido emitido pelo Supabase Auth e carrega o contexto
 * real de permissões diretamente do banco PostgreSQL.
 */
export function createRequireAuthMiddleware(deps: AuthMiddlewareDeps) {
  return async function requireAuthMiddleware(
    req: Request,
    _res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const token = extractBearerToken(req.header('authorization'));
      if (!token) {
        throw new HttpError(
          401,
          'UNAUTHORIZED',
          'Autenticação obrigatória. Envie um token Bearer válido.'
        );
      }

      const verifiedUser = await deps.authService.verifyToken(token);
      const profile = await deps.authService.ensureUserProfile(verifiedUser);
      req.auth = await deps.authorizationService.getUserAccessContext(verifiedUser, profile);
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Valida acesso ao estabelecimento (:storeId da rota) e permissão específica
 * contra o banco de dados — nunca confia em store_id enviado no body/headers.
 */
export function createRequireStorePermissionMiddleware(
  authorizationService: AuthorizationService,
  permission: AppPermission
) {
  return function requireStorePermissionMiddleware(
    req: Request,
    _res: Response,
    next: NextFunction
  ): void {
    try {
      if (!req.auth) {
        throw new HttpError(401, 'UNAUTHORIZED', 'Usuário não autenticado.');
      }

      const rawStoreId = req.params.storeId;
      const storeId = Array.isArray(rawStoreId) ? rawStoreId[0] : rawStoreId;
      if (!storeId) {
        throw new HttpError(400, 'INVALID_STORE_ID', 'Parâmetro storeId é obrigatório.');
      }

      authorizationService.assertStorePermission(req.auth, storeId, permission);
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function createRequirePlatformPermissionMiddleware(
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
