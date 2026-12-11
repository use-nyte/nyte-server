import { Inject, Module, type BeforeApplicationShutdown, type OnApplicationShutdown } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { validateStartupEnvironment } from "#server/core/configuration/configuration";
import { DatabaseModule } from "#server/core/database/database.module";
import { SERVER_STOPPED_EVENT, SERVER_STOPPING_EVENT } from "#server/core/events/events.constants";
import { EventsModule } from "#server/core/events/events.module";
import { type EventsService, EventsService as EventsServiceToken } from "#server/core/events/events.service";
import { HealthModule } from "#server/core/health/health.module";

/**
 * Composes the server's startup configuration, shared database, event system, and health endpoints. Publishes the
 * server's shutdown events.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      ignoreEnvFile: true,
      skipProcessEnv: true,
      validate: validateStartupEnvironment
    }),
    DatabaseModule.forRoot(),
    EventsModule,
    HealthModule
  ]
})
export class AppModule implements BeforeApplicationShutdown, OnApplicationShutdown {
  /**
   * Creates the root module with the service that delivers its shutdown events.
   *
   * @param {EventsService} events - Shared event service.
   */
  constructor(@Inject(EventsServiceToken) private readonly events: EventsService) {}

  /**
   * Announces the shutdown and waits for handlers to finish before the HTTP listener and database close.
   *
   * @param {string} [signal] - Process signal that triggered the shutdown.
   * @returns {Promise<void>} A promise that resolves after every handler has finished.
   */
  public async beforeApplicationShutdown(signal?: string): Promise<void> {
    await this.events.publish(SERVER_STOPPING_EVENT, { signal });
  }

  /**
   * Announces that the HTTP listener has closed and waits for handlers to finish.
   *
   * @param {string} [signal] - Process signal that triggered the shutdown.
   * @returns {Promise<void>} A promise that resolves after every handler has finished.
   */
  public async onApplicationShutdown(signal?: string): Promise<void> {
    await this.events.publish(SERVER_STOPPED_EVENT, { signal });
  }
}
