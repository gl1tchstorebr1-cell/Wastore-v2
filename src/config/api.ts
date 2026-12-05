import { webEnv } from './env';

export const API_ENDPOINTS = {
  HEALTH: '/health',
  HEALTH_DB: '/health/db',
} as const;

export const apiConfig = {
  baseUrl: webEnv.apiBaseUrl,
  timeoutMs: webEnv.apiTimeoutMs,
  defaultHeaders: {
    Accept: 'application/json',
  },
} as const;
