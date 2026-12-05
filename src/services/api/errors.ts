import type { StandardApiErrorCode } from '@shared';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: StandardApiErrorCode | string;
  readonly details?: unknown;
  readonly requestId?: string;

  constructor(params: {
    status: number;
    code: StandardApiErrorCode | string;
    message: string;
    details?: unknown;
    requestId?: string;
  }) {
    super(params.message);
    this.name = 'ApiClientError';
    this.status = params.status;
    this.code = params.code;
    this.details = params.details;
    this.requestId = params.requestId;
  }
}

export interface NormalizedAppError {
  code: string;
  message: string;
  status?: number;
  requestId?: string;
  details?: unknown;
}

const FRIENDLY_ERROR_MESSAGES: Record<string, string> = {
  NETWORK_ERROR: 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
  REQUEST_TIMEOUT: 'A requisição demorou mais que o esperado. Tente novamente em instantes.',
  PAYLOAD_TOO_LARGE: 'Os dados enviados excederam o tamanho máximo permitido.',
  CORS_ORIGIN_NOT_ALLOWED: 'Origem bloqueada pela política de segurança da API.',
  ROUTE_NOT_FOUND: 'Recurso não encontrado na API.',
  UNAUTHORIZED: 'Sessão expirada ou acesso não autenticado.',
  FORBIDDEN: 'Você não tem permissão para realizar esta ação.',
  INTERNAL_SERVER_ERROR: 'Ocorreu um erro interno no servidor. Tente novamente.',
};

export function normalizeAppError(error: unknown): NormalizedAppError {
  if (error instanceof ApiClientError) {
    return {
      code: error.code,
      message: error.message || FRIENDLY_ERROR_MESSAGES[error.code] || 'Erro ao comunicar com o servidor.',
      status: error.status,
      requestId: error.requestId,
      details: error.details,
    };
  }

  if (error instanceof Error) {
    if (error.name === 'AbortError') {
      return {
        code: 'REQUEST_TIMEOUT',
        message: FRIENDLY_ERROR_MESSAGES.REQUEST_TIMEOUT,
      };
    }

    return {
      code: 'NETWORK_ERROR',
      message: error.message || FRIENDLY_ERROR_MESSAGES.NETWORK_ERROR,
    };
  }

  return {
    code: 'INTERNAL_SERVER_ERROR',
    message: 'Erro inesperado na aplicação.',
  };
}
