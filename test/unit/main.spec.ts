import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { AppModule } from "#server/app.module";
import { EventsService } from "#server/core/events/events.service";

describe("server bootstrap", (): void => {
  it("uses the configured listener and enables shutdown hooks before logging startup", async (): Promise<void> => {
    const HOST = "127.0.0.2";
    const PORT = 8080;
    const LOGGER_OPTIONS = { prefix: "Nyte", timestamp: true };
    const LOG_CONTEXT = "Bootstrap";
    const LISTENING_MESSAGE = `Nyte Server listening on ${HOST}:${PORT}`;

    const testingModule = await Test.createTestingModule({
      providers: [EventsService, { provide: ConfigService, useValue: new ConfigService({ HOST, PORT }) }]
    }).compile();

    const app = testingModule.createNestApplication();
    const create = vi.spyOn(NestFactory, "create").mockResolvedValue(app);
    const shutdownHooks = vi.spyOn(app, "enableShutdownHooks").mockReturnValue(app);
    vi.spyOn(app, "init").mockResolvedValue(app);
    const listen = vi.spyOn(app, "listen").mockResolvedValue(undefined);
    const log = vi.spyOn(Logger.prototype, "log").mockImplementation((): void => {});

    try {
      await import("#server/main");

      expect(create).toHaveBeenCalledExactlyOnceWith(AppModule, {
        logger: expect.objectContaining({ options: expect.objectContaining(LOGGER_OPTIONS) })
      });
      expect(shutdownHooks).toHaveBeenCalledExactlyOnceWith();
      expect(shutdownHooks).toHaveBeenCalledBefore(listen);
      expect(listen).toHaveBeenCalledExactlyOnceWith(PORT, HOST);
      expect(listen).toHaveBeenCalledBefore(log);
      expect(log).toHaveBeenCalledExactlyOnceWith(LISTENING_MESSAGE);
      expect(log.mock.contexts).toEqual([expect.objectContaining({ context: LOG_CONTEXT })]);
    } finally {
      vi.restoreAllMocks();
      await app.close();
    }
  });
});
