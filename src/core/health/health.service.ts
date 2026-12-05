import { Injectable } from "@nestjs/common";

/**
 * Successful response body for `GET /health/live`.
 *
 * @property {"ok"} status - Fixed status returned when the liveness endpoint responds successfully.
 */
export interface LivenessResponse {
  status: "ok";
}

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
