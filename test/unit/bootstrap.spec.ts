import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import { EventsService } from "#server/core/events/events.service";

describe("bootstrap application setup", (): void => {
  it("configures the Express application before initializing it and opening the listener", async (): Promise<void> => {
    const LISTENER_SETTINGS = { HOST: "127.0.0.1", PORT: 52470 };
    const testingModule = await Test.createTestingModule({
      providers: [EventsService, { provide: ConfigService, useValue: new ConfigService(LISTENER_SETTINGS) }]
    }).compile();

    const app = testingModule.createNestApplication<NestExpressApplication>({ logger: false });
    const configureApp = vi.fn<(application: NestExpressApplication) => void>();
    vi.spyOn(NestFactory, "create").mockResolvedValue(app);
    const init = vi.spyOn(app, "init");
    const listen = vi.spyOn(app, "listen").mockResolvedValue(app.getHttpServer());

    try {
      const { bootstrap } = await import("#server/bootstrap");
      await bootstrap(configureApp);

      expect(configureApp).toHaveBeenCalledExactlyOnceWith(app);
      expect(configureApp).toHaveBeenCalledBefore(init);
      expect(init).toHaveBeenCalledBefore(listen);
    } finally {
      vi.restoreAllMocks();
      await app.close();
    }
  });

  it("does not wait for server.started handlers", async (): Promise<void> => {
    const LISTENER_SETTINGS = { HOST: "127.0.0.1", PORT: 52470 };
    const testingModule = await Test.createTestingModule({
      providers: [EventsService, { provide: ConfigService, useValue: new ConfigService(LISTENER_SETTINGS) }]
    }).compile();
    const app = testingModule.createNestApplication<NestExpressApplication>({ logger: false });
    const handler = vi.fn<() => Promise<void>>((): Promise<void> => new Promise((): void => {}));
    app.get<EventsService>(EventsService).subscribe("server.started", handler);
    vi.spyOn(NestFactory, "create").mockResolvedValue(app);
    vi.spyOn(app, "listen").mockResolvedValue(app.getHttpServer());

    try {
      const { bootstrap } = await import("#server/bootstrap");
      await bootstrap();

      expect(handler).toHaveBeenCalledTimes(1);
    } finally {
      vi.restoreAllMocks();
      await app.close();
    }
  });

  it("closes the application and propagates a listener failure without reporting a started server", async (): Promise<void> => {
    const LISTENER_SETTINGS = { HOST: "127.0.0.1", PORT: 52470 };
    const LISTENER_ERROR = new Error("Could not bind the listener");
    const testingModule = await Test.createTestingModule({
      providers: [EventsService, { provide: ConfigService, useValue: new ConfigService(LISTENER_SETTINGS) }]
    }).compile();
    const app = testingModule.createNestApplication<NestExpressApplication>({ logger: false });
    vi.spyOn(NestFactory, "create").mockResolvedValue(app);
    vi.spyOn(app, "listen").mockRejectedValue(LISTENER_ERROR);
    const close = vi.spyOn(app, "close");
    const publish = vi.spyOn(app.get(EventsService), "publish");

    try {
      const { bootstrap } = await import("#server/bootstrap");

      await expect(bootstrap()).rejects.toBe(LISTENER_ERROR);
      expect(close).toHaveBeenCalledExactlyOnceWith();
      expect(publish.mock.calls.map(([name]): string => name)).toEqual(["configuration.validated", "server.starting"]);
    } finally {
      vi.restoreAllMocks();
      await app.close();
    }
  });
});
