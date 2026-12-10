import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import { SettingsService } from "#server/core/settings/settings.service";

describe("bootstrap application setup", (): void => {
  it("configures the Express application before opening the listener", async (): Promise<void> => {
    const LISTENER_SETTINGS = { HOST: "127.0.0.1", PORT: 52470 };
    const testingModule = await Test.createTestingModule({
      providers: [
        { provide: ConfigService, useValue: new ConfigService(LISTENER_SETTINGS) },
        { provide: SettingsService, useValue: { get: (): string => "Nyte Server" } }
      ]
    }).compile();

    const app = testingModule.createNestApplication<NestExpressApplication>({ logger: false });
    const configureApp = vi.fn<(application: NestExpressApplication) => void>();
    vi.spyOn(NestFactory, "create").mockResolvedValue(app);
    const listen = vi.spyOn(app, "listen").mockResolvedValue(app.getHttpServer());

    try {
      const { bootstrap } = await import("#server/bootstrap");
      await bootstrap(configureApp);

      expect(configureApp).toHaveBeenCalledExactlyOnceWith(app);
      expect(configureApp).toHaveBeenCalledBefore(listen);
    } finally {
      vi.restoreAllMocks();
      await app.close();
    }
  });

  it("closes the application and propagates a listener failure", async (): Promise<void> => {
    const LISTENER_SETTINGS = { HOST: "127.0.0.1", PORT: 52470 };
    const LISTENER_ERROR = new Error("Could not bind the listener");
    const testingModule = await Test.createTestingModule({
      providers: [
        { provide: ConfigService, useValue: new ConfigService(LISTENER_SETTINGS) },
        { provide: SettingsService, useValue: { get: (): string => "Nyte Server" } }
      ]
    }).compile();
    const app = testingModule.createNestApplication<NestExpressApplication>({ logger: false });
    vi.spyOn(NestFactory, "create").mockResolvedValue(app);
    vi.spyOn(app, "listen").mockRejectedValue(LISTENER_ERROR);
    const close = vi.spyOn(app, "close");

    try {
      const { bootstrap } = await import("#server/bootstrap");

      await expect(bootstrap()).rejects.toBe(LISTENER_ERROR);
      expect(close).toHaveBeenCalledExactlyOnceWith();
    } finally {
      vi.restoreAllMocks();
      await app.close();
    }
  });

  it("closes the application without listening when the server name cannot be read", async (): Promise<void> => {
    const LISTENER_SETTINGS = { HOST: "127.0.0.1", PORT: 52470 };
    const SETTINGS_ERROR = new Error("Could not read the settings table");
    const testingModule = await Test.createTestingModule({
      providers: [
        { provide: ConfigService, useValue: new ConfigService(LISTENER_SETTINGS) },
        {
          provide: SettingsService,
          useValue: {
            get: (): never => {
              throw SETTINGS_ERROR;
            }
          }
        }
      ]
    }).compile();
    const app = testingModule.createNestApplication<NestExpressApplication>({ logger: false });
    vi.spyOn(NestFactory, "create").mockResolvedValue(app);
    const listen = vi.spyOn(app, "listen").mockResolvedValue(app.getHttpServer());
    const close = vi.spyOn(app, "close");

    try {
      const { bootstrap } = await import("#server/bootstrap");

      await expect(bootstrap()).rejects.toBe(SETTINGS_ERROR);
      expect(listen).not.toHaveBeenCalled();
      expect(close).toHaveBeenCalledExactlyOnceWith();
    } finally {
      vi.restoreAllMocks();
      await app.close();
    }
  });
});
