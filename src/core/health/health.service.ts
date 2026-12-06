import { Injectable } from "@nestjs/common";
import type { LivenessResponse } from "#server/core/health/health.interfaces";

/**
 * Supplies the liveness response returned by the health controller.
 */
@Injectable()
export class HealthService {
  /**
   * Reports application liveness.
   *
   * @returns {LivenessResponse} The fixed OK status indicating that the process can respond.
   */
  public getLiveness(): LivenessResponse {
    return { status: "ok" };
  }
}
