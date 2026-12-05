import type { NextFunction, Request, Response } from 'express';
import type { DatabaseHealthData, HealthCheckData } from '../../../packages/shared-types/env.ts';
import type { ApiSuccessResponse } from '../../../packages/shared-types/saas.ts';
import type { HealthService } from './health.service.ts';

export class HealthController {
  private readonly healthService: HealthService;

  constructor(healthService: HealthService) {
    this.healthService = healthService;
  }

  getHealth = (req: Request, res: Response): void => {
    const data = this.healthService.getStatus();
    const response: ApiSuccessResponse<HealthCheckData> = {
      ok: true,
      data,
      requestId: req.context?.requestId,
    };
    res.status(200).json(response);
  };

  getDatabaseHealth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.healthService.checkDatabaseConnectivity();
      const httpStatus = data.status === 'degraded' ? 503 : 200;
      const response: ApiSuccessResponse<DatabaseHealthData> = {
        ok: true,
        data,
        requestId: req.context?.requestId,
      };
      res.status(httpStatus).json(response);
    } catch (error) {
      next(error);
    }
  };
}
