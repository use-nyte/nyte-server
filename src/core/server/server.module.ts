import { Module } from "@nestjs/common";
import { ServerController } from "#server/core/server/server.controller";
import { ServerService } from "#server/core/server/server.service";

/**
 * Exposes `GET /api/v1/server` so clients can identify the server and discover its capabilities.
 */
@Module({
  controllers: [ServerController],
  providers: [ServerService]
})
export class ServerModule {}
