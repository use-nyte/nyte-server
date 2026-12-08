import { ApiProperty } from "@nestjs/swagger";

/**
 * Successful response body for `GET /health/live`.
 */
export class LivenessResponse {
  /** Fixed status returned when the liveness endpoint responds successfully. */
  @ApiProperty({
    enum: ["ok"],
    description: "Fixed status returned when the liveness endpoint responds successfully."
  })
  public readonly status!: "ok";
}
