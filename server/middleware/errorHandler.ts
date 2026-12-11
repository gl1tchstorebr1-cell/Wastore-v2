import type { NextFunction, Request, Response } from 'express';
import type { AppEnvironment, StandardApiErrorCode } from '../../packages/shared-types/env.ts';
import type { ApiErrorResponse } from '../../packages/shared-types/saas.ts';
import type { Logger } from '../lib/logger.ts';

export class HttpError extends Error {
  readonly status: number;
  readonly code: StandardApiErrorCode | string;
  readonly details?: unknown;

  constructor(
    status: number,
    code: StandardApiErrorCode | string,
    message: string,
    details?: unknown
  ) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(
    new HttpError(
      404,
      'ROUTE_NOT_FOUND',
      `Endpoint não encontrado: ${req.method} ${req.originalUrl}`
    )
  );
}

interface BodyParserLikeError extends Error {
  status?: number;
  type?: string;
}

interface DatabaseLikeError extends Error {
  code?: string;
}

const DB_UNAVAILABLE_CODES = new Set([
  '28P01', // invalid_password
  '28000', // invalid_authorization_specification
  '08000',
  '08001',
  '08003',
  '08004',
  '08006',
  '08007',
  '57P01', // admin_shutdown
  '57P02', // crash_shutdown
  '57P03', // cannot_connect_now
  '53300', // too_many_connections
  'ECONNREFUSED',
  'ENOTFOUND',
  'ETIMEDOUT',
  'EHOSTUNREACH',
  'ECONNRESET',
  'EAI_AGAIN',
]);

export function isDatabaseConnectivityOrAuthError(err: unknown): {
  matched: boolean;
  code?: string;
  isAuthError: boolean;
} {
  if (!err || typeof err !== 'object') {
    return { matched: false, isAuthError: false };
  }
  const dbErr = err as DatabaseLikeError;
  const code = typeof dbErr.code === 'string' ? dbErr.code : undefined;
  const msg = typeof dbErr.message === 'string' ? dbErr.message : '';

  const isAuthError =
    code === '28P01' ||
    code === '28000' ||
    /password authentication failed/i.test(msg);

  if (isAuthError) {
    return { matched: true, code: code ?? '28P01', isAuthError: true };
  }

  if (
    (code && DB_UNAVAILABLE_CODES.has(code)) ||
    /timeout exceeded when trying to connect|PostgreSQL não configurado|Tenant or user not found/i.test(
      msg
    )
  ) {
    return { matched: true, code, isAuthError: false };
  }

  return { matched: false, isAuthError: false };
}

export function createErrorHandlerMiddleware(options: {
  environment: AppEnvironment;
  logger: Logger;
}) {
  return function errorHandlerMiddleware(
    err: unknown,
    req: Request,
    res: Response,
    _next: NextFunction
  ): void {
    const requestId = req.context?.requestId;

    if (err instanceof HttpError) {
      const body: ApiErrorResponse = {
        ok: false,
        error: {
          code: err.code,
          message: err.message,
          ...(err.details !== undefined ? { details: err.details } : {}),
        },
        requestId,
      };
      res.status(err.status).json(body);
      return;
    }

    const parserErr = err as BodyParserLikeError | undefined;
    if (parserErr?.type === 'entity.too.large' || parserErr?.status === 413) {
      const body: ApiErrorResponse = {
        ok: false,
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'O corpo da requisição excedeu o limite máximo permitido.',
        },
        requestId,
      };
      res.status(413).json(body);
      return;
    }

    if (parserErr?.type === 'entity.parse.failed' || (err instanceof SyntaxError && parserErr?.status === 400)) {
      const body: ApiErrorResponse = {
        ok: false,
        error: {
          code: 'INVALID_JSON',
          message: 'JSON inválido no corpo da requisição.',
        },
        requestId,
      };
      res.status(400).json(body);
      return;
    }

    const dbIssue = isDatabaseConnectivityOrAuthError(err);
    if (dbIssue.matched) {
      options.logger.warn('Database connectivity or authentication unavailable', {
        requestId,
        method: req.method,
        path: req.originalUrl,
        dbCode: dbIssue.code,
        reason: dbIssue.isAuthError
          ? 'PostgreSQL authentication failed (check DATABASE_URL credentials)'
          : 'PostgreSQL connection unavailable',
      });

      const body: ApiErrorResponse = {
        ok: false,
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: dbIssue.isAuthError
            ? 'Falha na autenticação com o banco de dados. Verifique as credenciais em DATABASE_URL.'
            : 'Serviço de banco de dados temporariamente indisponível. Tente novamente em instantes.',
        },
        requestId,
      };
      res.status(503).json(body);
      return;
    }

    const pgErr = err as { code?: string; constraint?: string; message?: string } | undefined;
    if (pgErr?.code === '42P01' || pgErr?.code === '42703') {
      options.logger.error('Database schema mismatch or pending migration', {
        requestId,
        method: req.method,
        path: req.originalUrl,
        dbCode: pgErr.code,
        errorMessage: pgErr.message,
      });
      res.status(503).json({
        ok: false,
        error: {
          code: 'SCHEMA_MIGRATION_REQUIRED',
          message:
            'A estrutura do banco de dados está desatualizada. Execute as migrations pendentes (npm run db:migrate).',
        },
        requestId,
      } satisfies ApiErrorResponse);
      return;
    }

    if (pgErr?.code === '42501') {
      options.logger.warn('Database RLS/permission denied', {
        requestId,
        method: req.method,
        path: req.originalUrl,
        dbCode: pgErr.code,
        errorMessage: pgErr.message,
      });
      res.status(403).json({
        ok: false,
        error: {
          code: 'FORBIDDEN_DATABASE_POLICY',
          message: 'Permissão insuficiente para gravar esta alteração no banco de dados.',
        },
        requestId,
      } satisfies ApiErrorResponse);
      return;
    }

    if (pgErr?.code === '23514') {
      options.logger.error('Database check constraint violation', {
        requestId,
        method: req.method,
        path: req.originalUrl,
        dbCode: pgErr.code,
        constraint: pgErr.constraint,
        errorMessage: pgErr.message,
      });
      res.status(400).json({
        ok: false,
        error: {
          code: 'CONSTRAINT_VIOLATION',
          message:
            'Os dados enviados não atendem às restrições atuais do banco. Verifique se as migrations mais recentes foram aplicadas.',
        },
        requestId,
      } satisfies ApiErrorResponse);
      return;
    }

    options.logger.error('Unhandled server error', {
      requestId,
      method: req.method,
      path: req.originalUrl,
      errorName: err instanceof Error ? err.name : 'UnknownError',
      errorMessage: err instanceof Error ? err.message : String(err),
      ...(options.environment === 'development' && err instanceof Error
        ? { stack: err.stack }
        : {}),
    });

    const body: ApiErrorResponse = {
      ok: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Erro interno inesperado no servidor.',
      },
      requestId,
    };
    res.status(500).json(body);
  };
}
