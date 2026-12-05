import type { DatabaseHealthData, HealthCheckData } from '@shared';
import { API_ENDPOINTS } from '../../config/api';
import { apiClient } from '../api/httpClient';

export const healthService = {
  async check(signal?: AbortSignal): Promise<HealthCheckData> {
    return apiClient.get<HealthCheckData>(API_ENDPOINTS.HEALTH, { signal });
  },

  async checkDatabase(signal?: AbortSignal): Promise<DatabaseHealthData> {
    return apiClient.get<DatabaseHealthData>(API_ENDPOINTS.HEALTH_DB, { signal });
  },
};
