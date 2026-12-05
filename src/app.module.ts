import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { validateStartupEnvironment } from "#server/core/configuration/startup-configuration";
import { HealthModule } from "#server/core/health/health.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      ignoreEnvFile: true,
      skipProcessEnv: true,
      validate: validateStartupEnvironment
    }),
    HealthModule
  ]
})
export class AppModule {}
