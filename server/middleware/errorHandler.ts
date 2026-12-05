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
