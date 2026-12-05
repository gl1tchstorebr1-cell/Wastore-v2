export type AppEnvironment = 'development' | 'test' | 'production';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';

export type PersistenceMode = 'local' | 'supabase';

export type ServiceConnectionStatus = 'connected' | 'not_configured' | 'error';

export type StandardApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_JSON'
  | 'PAYLOAD_TOO_LARGE'
  | 'CORS_ORIGIN_NOT_ALLOWED'
  | 'ROUTE_NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERNAL_SERVER_ERROR'
  | 'NETWORK_ERROR'
  | 'REQUEST_TIMEOUT'
  | 'HTTP_ERROR';

export interface HealthCheckDetails {
  envValidated: boolean;
  supabaseConfigured: boolean;
  postgresConfigured: boolean;
}

export interface HealthCheckData {
  status: 'ok';
  service: 'zapstore-api';
  version: string;
  environment: AppEnvironment;
  persistenceMode: PersistenceMode;
  uptimeSeconds: number;
  timestamp: string;
  checks: HealthCheckDetails;
}

export interface ServiceProbeResult {
  status: ServiceConnectionStatus;
  latencyMs?: number;
  message: string;
  details?: Record<string, unknown>;
}

export interface MigrationSummary {
  totalDiscovered: number;
  appliedCount: number;
  pendingCount: number;
  pendingVersions: string[];
}

export interface DatabaseHealthData {
  status: 'ok' | 'degraded' | 'not_configured';
  environment: AppEnvironment;
  timestamp: string;
  postgres: ServiceProbeResult;
  supabaseAuth: ServiceProbeResult;
  supabaseStorage: ServiceProbeResult;
  migrations: MigrationSummary;
}
