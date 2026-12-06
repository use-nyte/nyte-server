import { Module } from "@nestjs/common";
import { HealthController } from "#server/core/health/health.controller";
import { HealthService } from "#server/core/health/health.service";

/**
 * Exposes `GET /health/live` so callers can check whether the server responds to HTTP requests.
 */
@Module({
  controllers: [HealthController],
  providers: [HealthService]
})
export class HealthModule {}
