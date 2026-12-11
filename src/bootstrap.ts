import { ConsoleLogger, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "#server/app.module";
import { BOOTSTRAP_LOG_CONTEXT, LOG_PREFIX, SERVER_NAME } from "#server/bootstrap.constants";
import {
  HOST_ENVIRONMENT_VARIABLE,
  PORT_ENVIRONMENT_VARIABLE
} from "#server/core/configuration/configuration.constants";
import type { StartupEnvironment } from "#server/core/configuration/configuration.interfaces";
import {
  CONFIGURATION_VALIDATED_EVENT,
  SERVER_STARTED_EVENT,
  SERVER_STARTING_EVENT
} from "#server/core/events/events.constants";
import { EventsService } from "#server/core/events/events.service";

/**
 * Starts Nyte with its validated listener settings and publishes the server's startup events.
 *
 * @param {(app: NestExpressApplication) => void} [configureApp] - Optional synchronous setup callback that
 * receives the `NestExpressApplication` before it initializes and listens.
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
  const events = app.get<EventsService>(EventsService);

  const host = config.getOrThrow<StartupEnvironment[typeof HOST_ENVIRONMENT_VARIABLE]>(HOST_ENVIRONMENT_VARIABLE);
  const port = config.getOrThrow<StartupEnvironment[typeof PORT_ENVIRONMENT_VARIABLE]>(PORT_ENVIRONMENT_VARIABLE);

  try {
    configureApp?.(app);
    app.enableShutdownHooks();
    // Modules subscribe while the application initializes, so startup events must follow it.
    await app.init();
    await events.publish(CONFIGURATION_VALIDATED_EVENT, {});
    await events.publish(SERVER_STARTING_EVENT, {});
    await app.listen(port, host);
  } catch (error) {
    await app.close();
    throw error;
  }

  new Logger(BOOTSTRAP_LOG_CONTEXT).log(`${SERVER_NAME} listening on ${host}:${port}`);
  void events.publish(SERVER_STARTED_EVENT, {});
}
