import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import { AppModule } from "#server/app.module";

describe("bootstrap application setup", (): void => {
  it("configures the Express application before opening the listener", async (): Promise<void> => {
    const testingModule = await Test.createTestingModule({
      imports: [AppModule]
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
});
