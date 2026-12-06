import { Controller, Get, Inject } from "@nestjs/common";
import type { LivenessResponse } from "#server/core/health/health.interfaces";
import { type HealthService, HealthService as HealthServiceToken } from "#server/core/health/health.service";

/**
 * Serves the HTTP liveness probe used by clients and container health checks.
 */
@Controller("health")
export class HealthController {
  /**
   * Creates the controller for the HTTP liveness endpoint.
   *
   * @param {HealthService} healthService - Service that supplies the liveness response.
   */
  constructor(@Inject(HealthServiceToken) private readonly healthService: HealthService) {}

  /**
   * Handles the HTTP liveness probe.
   *
   * @returns {LivenessResponse} The liveness status supplied by the health service.
   */
  @Get("live")
  public getLiveness(): LivenessResponse {
    return this.healthService.getLiveness();
  }
}
