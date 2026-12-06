/**
 * Successful response body for `GET /health/live`.
 *
 * @property {"ok"} status - Fixed status returned when the liveness endpoint responds successfully.
 */
export interface LivenessResponse {
  status: "ok";
}
