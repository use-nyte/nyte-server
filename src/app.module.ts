import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { validateStartupEnvironment } from "#server/core/configuration/configuration";
import { DatabaseModule } from "#server/core/database/database.module";
import { HealthModule } from "#server/core/health/health.module";
import { SettingsModule } from "#server/core/settings/settings.module";

/**
 * Composes the server's startup configuration, shared database, persistent settings, and health endpoints.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      ignoreEnvFile: true,
      skipProcessEnv: true,
      validate: validateStartupEnvironment
    }),
    DatabaseModule.forRoot(),
    SettingsModule,
    HealthModule
  ]
})
export class AppModule {}
