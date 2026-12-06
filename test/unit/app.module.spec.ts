import { ConfigService } from "@nestjs/config";
import { Test } from "@nestjs/testing";
import { mkdtempDisposable } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import type { StartupEnvironment } from "#server/core/configuration/configuration.interfaces";
import {
  DATA_DIRECTORY_ENVIRONMENT_VARIABLE,
  HOST_ENVIRONMENT_VARIABLE,
  PORT_ENVIRONMENT_VARIABLE
} from "#server/core/configuration/configuration.constants";

describe("AppModule configuration", (): void => {
  afterEach((): void => {
    vi.unstubAllEnvs();
  });

  it("provides the validated startup settings through ConfigService", async (): Promise<void> => {
    const DATA_DIRECTORY_PREFIX = "nyte-config-";
    const OVERRIDE_HOST = "127.0.0.2";
    const OVERRIDE_PORT = 8080;
    await using dataDirectory = await mkdtempDisposable(join(tmpdir(), DATA_DIRECTORY_PREFIX));

    vi.stubEnv(HOST_ENVIRONMENT_VARIABLE, OVERRIDE_HOST);
    vi.stubEnv(PORT_ENVIRONMENT_VARIABLE, String(OVERRIDE_PORT));
    vi.stubEnv(DATA_DIRECTORY_ENVIRONMENT_VARIABLE, relative(process.cwd(), dataDirectory.path));
    const { AppModule } = await import("#server/app.module");
    const testingModule = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    try {
      const config = testingModule.get<ConfigService<StartupEnvironment>>(ConfigService);
      expect(config.getOrThrow(HOST_ENVIRONMENT_VARIABLE, { infer: true })).toBe(OVERRIDE_HOST);
      expect(config.getOrThrow(PORT_ENVIRONMENT_VARIABLE, { infer: true })).toBe(OVERRIDE_PORT);
      expect(config.getOrThrow(DATA_DIRECTORY_ENVIRONMENT_VARIABLE, { infer: true })).toBe(dataDirectory.path);
    } finally {
      await testingModule.close();
    }
  });
});
