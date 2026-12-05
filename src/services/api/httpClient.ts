import type { ApiResponse } from '@shared';
import { apiConfig } from '../../config/api';
import { ApiClientError } from './errors';

export { ApiClientError, normalizeAppError, type NormalizedAppError } from './errors';

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  storeSlug?: string;
  accessToken?: string;
  timeoutMs?: number;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { body, storeSlug, accessToken, timeoutMs, headers, signal, ...rest } = options;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${apiConfig.baseUrl.replace(/\/$/, '')}${normalizedPath}`;

  const requestHeaders = new Headers(apiConfig.defaultHeaders);
  if (headers) {
    new Headers(headers).forEach((value, key) => {
      requestHeaders.set(key, value);
    });
  }
  if (body !== undefined && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json');
  }
  if (storeSlug) {
    requestHeaders.set('X-Store-Slug', storeSlug);
  }
  if (accessToken) {
    requestHeaders.set('Authorization', `Bearer ${accessToken}`);
  }

  const controller = new AbortController();
  const effectiveTimeout = timeoutMs ?? apiConfig.timeoutMs;
  const timeoutId = globalThis.setTimeout(() => controller.abort(), effectiveTimeout);

  const forwardAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener('abort', forwardAbort, { once: true });
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiClientError({
        status: 408,
        code: 'REQUEST_TIMEOUT',
        message: 'Tempo limite da requisição excedido.',
      });
    }
    throw new ApiClientError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Falha de rede ao conectar à API.',
    });
  } finally {
    globalThis.clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', forwardAbort);
    }
  }

  const responseRequestId = response.headers.get('x-request-id') || undefined;
  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || (payload && payload.ok === false)) {
    const errCode = payload && payload.ok === false ? payload.error.code : 'HTTP_ERROR';
    const errMsg =
      payload && payload.ok === false
        ? payload.error.message
        : `Erro na requisição (${response.status})`;
    const details = payload && payload.ok === false ? payload.error.details : undefined;
    const requestId = (payload && payload.requestId) || responseRequestId;
    throw new ApiClientError({
      status: response.status,
      code: errCode,
      message: errMsg,
      details,
      requestId,
    });
  }

  if (payload && payload.ok === true) {
    return payload.data;
  }

  return payload as unknown as T;
}

export const apiClient = {
  get: <T>(path: string, options?: Omit<ApiRequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: Omit<ApiRequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, options?: Omit<ApiRequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, options?: Omit<ApiRequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options?: Omit<ApiRequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'DELETE' }),
};
