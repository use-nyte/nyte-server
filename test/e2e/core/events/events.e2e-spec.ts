import { ConsoleLogger, Inject, Injectable, Logger, Module, type OnModuleInit } from "@nestjs/common";
import { getDrizzleToken } from "@nestjs/drizzle";
import { Test } from "@nestjs/testing";
import { once } from "node:events";
import { mkdtempDisposable } from "node:fs/promises";
import { createServer, type AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  DATA_DIRECTORY_ENVIRONMENT_VARIABLE,
  HOST_ENVIRONMENT_VARIABLE,
  PORT_ENVIRONMENT_VARIABLE
} from "#server/core/configuration/configuration.constants";
import type { NyteDatabase } from "#server/core/database/database.types";
import { EventsModule } from "#server/core/events/events.module";
import { type EventsService, EventsService as EventsServiceToken } from "#server/core/events/events.service";
import type { Unsubscribe } from "#server/core/events/events.types";

const HOST = "127.0.0.1";

/** Publishes an event without knowing which modules subscribe to it. */
@Injectable()
class PublisherService {
  /**
   * Creates the fixture publisher.
   *
   * @param {EventsService} events - Shared event service.
   */
  constructor(@Inject(EventsServiceToken) private readonly events: EventsService) {}

  /**
   * Publishes a server stopping event for a signal.
   *
   * @param {string} signal - Signal to include in the payload.
   * @returns {Promise<void>} A promise that resolves after every handler has finished.
   */
  public publish(signal: string): Promise<void> {
    return this.events.publish("server.stopping", { signal });
  }
}

/** Records events without knowing which module publishes them. */
@Injectable()
class SubscriberService implements OnModuleInit {
  public readonly signals: (string | undefined)[] = [];
  public unsubscribe: Unsubscribe = (): void => {};

  /**
   * Creates the fixture subscriber.
   *
   * @param {EventsService} events - Shared event service.
   */
  constructor(@Inject(EventsServiceToken) private readonly events: EventsService) {}

  /**
   * Subscribes a failing handler followed by an asynchronous handler that records each signal.
   *
   * @returns {void}
   */
  public onModuleInit(): void {
    this.events.subscribe("server.stopping", (): void => {
      throw new Error("Handler failure");
    });
    this.unsubscribe = this.events.subscribe("server.stopping", async ({ payload }): Promise<void> => {
      await Promise.resolve();
      this.signals.push(payload.signal);
    });
  }
}

@Module({ imports: [EventsModule], providers: [PublisherService] })
class PublisherModule {}

@Module({ imports: [EventsModule], providers: [SubscriberService] })
class SubscriberModule {}

/**
 * Finds a TCP port that is free on the loopback interface.
 *
 * @returns {Promise<number>} The free port.
 */
async function findFreePort(): Promise<number> {
  const server = createServer().listen(0, HOST);
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  server.close();
  await once(server, "close");
  return port;
}

describe("Server events", (): void => {
  afterEach((): void => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("connects independent modules, isolates failures, and stops after unsubscribing", async (): Promise<void> => {
    const FIRST_SIGNAL = "SIGINT";
    const SECOND_SIGNAL = "SIGTERM";
    const logError = vi.spyOn(Logger.prototype, "error").mockImplementation((): void => {});
    const testingModule = await Test.createTestingModule({ imports: [PublisherModule, SubscriberModule] }).compile();
    await testingModule.init();

    try {
      const publisher = testingModule.get(PublisherService, { strict: false });
      const subscriber = testingModule.get(SubscriberService, { strict: false });

      await publisher.publish(FIRST_SIGNAL);
      expect(subscriber.signals).toEqual([FIRST_SIGNAL]);
      expect(logError).toHaveBeenCalledTimes(1);

      subscriber.unsubscribe();
      await publisher.publish(SECOND_SIGNAL);
      expect(subscriber.signals).toEqual([FIRST_SIGNAL]);
    } finally {
      await testingModule.close();
    }
  });

  it("publishes lifecycle events in order as the server starts and stops", async (): Promise<void> => {
    const DATA_DIRECTORY_PREFIX = "nyte-events-";
    const SIGNAL = "SIGTERM";
    await using dataDirectory = await mkdtempDisposable(join(tmpdir(), DATA_DIRECTORY_PREFIX));
    const port = await findFreePort();
    vi.stubEnv(HOST_ENVIRONMENT_VARIABLE, HOST);
    vi.stubEnv(PORT_ENVIRONMENT_VARIABLE, String(port));
    vi.stubEnv(DATA_DIRECTORY_ENVIRONMENT_VARIABLE, dataDirectory.path);
    vi.spyOn(ConsoleLogger.prototype, "log").mockImplementation((): void => {});
    const { bootstrap } = await import("#server/bootstrap");

    const published: { name: string; payload: unknown; listening: boolean }[] = [];
    let databaseOpenWhileStopping = false;
    let close: ((signal?: string) => Promise<void>) | undefined;

    try {
      await bootstrap((application): void => {
        // Nest passes the signal to its shutdown hooks, although the public type of close() omits it.
        close = application.close.bind(application);
        const events = application.get<EventsService>(EventsServiceToken);
        const database = application.get<NyteDatabase>(getDrizzleToken(), { strict: false });
        const record = ({ name, payload }: { name: string; payload: unknown }): void => {
          published.push({ name, payload, listening: application.getHttpServer().listening });
        };

        events.subscribe("configuration.validated", record);
        events.subscribe("server.starting", record);
        events.subscribe("server.started", record);
        events.subscribe("server.stopping", record);
        events.subscribe("server.stopping", (): void => {
          databaseOpenWhileStopping = database.$client.isOpen;
        });
        events.subscribe("server.stopped", record);
      });
    } finally {
      await close?.(SIGNAL);
    }

    expect(published).toEqual([
      { name: "configuration.validated", payload: {}, listening: false },
      { name: "server.starting", payload: {}, listening: false },
      { name: "server.started", payload: {}, listening: true },
      { name: "server.stopping", payload: { signal: SIGNAL }, listening: true },
      { name: "server.stopped", payload: { signal: SIGNAL }, listening: false }
    ]);
    expect(databaseOpenWhileStopping).toBe(true);
  });
});
