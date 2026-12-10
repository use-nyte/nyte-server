import { ConsoleLogger, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "#server/app.module";
import { BOOTSTRAP_LOG_CONTEXT, LOG_PREFIX } from "#server/bootstrap.constants";
import {
  HOST_ENVIRONMENT_VARIABLE,
  PORT_ENVIRONMENT_VARIABLE
} from "#server/core/configuration/configuration.constants";
import type { StartupEnvironment } from "#server/core/configuration/configuration.interfaces";
import { SERVER_NAME_SETTING } from "#server/core/settings/settings.constants";
import { SettingsService } from "#server/core/settings/settings.service";

/**
 * Starts Nyte with its validated listener settings.
 *
 * @param {(app: NestExpressApplication) => void} [configureApp] - Optional synchronous setup callback that
 * receives the `NestExpressApplication` before it listens.
 * @returns {Promise<void>} A promise that resolves after the HTTP server starts listening.
 */
export async function bootstrap(configureApp?: (app: NestExpressApplication) => void): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new ConsoleLogger({
      prefix: LOG_PREFIX,
      timestamp: true
    })
  });

  const config = app.get<ConfigService<StartupEnvironment>>(ConfigService);

  const host = config.getOrThrow<StartupEnvironment[typeof HOST_ENVIRONMENT_VARIABLE]>(HOST_ENVIRONMENT_VARIABLE);
  const port = config.getOrThrow<StartupEnvironment[typeof PORT_ENVIRONMENT_VARIABLE]>(PORT_ENVIRONMENT_VARIABLE);

  try {
    configureApp?.(app);
    app.enableShutdownHooks();

    const serverName = app.get(SettingsService).get(SERVER_NAME_SETTING);
    await app.listen(port, host);
    new Logger(BOOTSTRAP_LOG_CONTEXT).log(`${serverName} listening on ${host}:${port}`);
  } catch (error) {
    await app.close();
    throw error;
  }
}
