import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { validateStartupEnvironment } from "#server/core/configuration/configuration";
import { DatabaseModule } from "#server/core/database/database.module";
import { HealthModule } from "#server/core/health/health.module";
import { ServerModule } from "#server/core/server/server.module";

/**
 * Composes the server's startup configuration, shared database, health endpoints, and server information endpoint.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      ignoreEnvFile: true,
      skipProcessEnv: true,
      validate: validateStartupEnvironment
    }),
    DatabaseModule.forRoot(),
    HealthModule,
    ServerModule
  ]
})
export class AppModule {}
