import { ConfigService } from "@nestjs/config";
import { Test } from "@nestjs/testing";
import { resolve } from "node:path";
import {
  HOST_ENVIRONMENT_VARIABLE,
  PORT_ENVIRONMENT_VARIABLE,
  type StartupEnvironment
} from "#server/core/configuration/startup-configuration";

describe("AppModule configuration", (): void => {
  afterEach((): void => {
    vi.unstubAllEnvs();
  });

  it("provides the validated startup settings through ConfigService", async (): Promise<void> => {
    const DATA_DIRECTORY_ENVIRONMENT_VARIABLE = "NYTE_DATA_DIR";
    const OVERRIDE_HOST = "127.0.0.2";
    const OVERRIDE_PORT = 8080;
    const RELATIVE_DATA_DIRECTORY = "../nyte data";

    vi.stubEnv(HOST_ENVIRONMENT_VARIABLE, OVERRIDE_HOST);
    vi.stubEnv(PORT_ENVIRONMENT_VARIABLE, String(OVERRIDE_PORT));
    vi.stubEnv(DATA_DIRECTORY_ENVIRONMENT_VARIABLE, RELATIVE_DATA_DIRECTORY);
    const { AppModule } = await import("#server/app.module");
    const testingModule = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    try {
      const config = testingModule.get<ConfigService<StartupEnvironment>>(ConfigService);
      expect(config.getOrThrow(HOST_ENVIRONMENT_VARIABLE, { infer: true })).toBe(OVERRIDE_HOST);
      expect(config.getOrThrow(PORT_ENVIRONMENT_VARIABLE, { infer: true })).toBe(OVERRIDE_PORT);
      expect(config.getOrThrow(DATA_DIRECTORY_ENVIRONMENT_VARIABLE, { infer: true })).toBe(
        resolve(RELATIVE_DATA_DIRECTORY)
      );
    } finally {
      await testingModule.close();
    }
  });
});
