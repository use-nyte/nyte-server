import { Logger } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { getDrizzleToken } from "@nestjs/drizzle";
import { Test, type TestingModule } from "@nestjs/testing";
import { mkdtempDisposable } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DATA_DIRECTORY_ENVIRONMENT_VARIABLE } from "#server/core/configuration/configuration.constants";
import { DatabaseModule } from "#server/core/database/database.module";
import type { NyteDatabase } from "#server/core/database/database.types";
import { InvalidSettingValueError } from "#server/core/settings/settings.errors";
import { SettingsModule } from "#server/core/settings/settings.module";
import { settings } from "#server/core/settings/settings.schema";
import { SettingsService } from "#server/core/settings/settings.service";

const DATA_DIRECTORY_PREFIX = "nyte-settings-";
const KEY = "server.name";
const DEFAULT_NAME = "Nyte Server";
const CUSTOM_NAME = "Living Room";

/**
 * Runs assertions against a freshly started server, then shuts it down.
 *
 * @param {string} dataDirectory - Directory for the test database, reused to simulate a restart.
 * @param {(service: SettingsService, db: NyteDatabase) => void} run - Assertions to run while the server is up.
 * @returns {Promise<void>} Resolves after the server and its database connection close.
 */
async function withServer(
  dataDirectory: string,
  run: (service: SettingsService, db: NyteDatabase) => void
): Promise<void> {
  const testingModule: TestingModule = await Test.createTestingModule({
    imports: [ConfigModule, DatabaseModule.forRoot(), SettingsModule]
  })
    .overrideProvider(ConfigService)
    .useValue(new ConfigService({ [DATA_DIRECTORY_ENVIRONMENT_VARIABLE]: dataDirectory }))
    .compile();

  try {
    await testingModule.init();
    run(testingModule.get(SettingsService), testingModule.get<NyteDatabase>(getDrizzleToken()));
  } finally {
    await testingModule.close();
  }
}

describe("persistent settings", (): void => {
  afterEach((): void => {
    vi.restoreAllMocks();
  });

  it("keeps updates and resets across restarts", async (): Promise<void> => {
    await using directory = await mkdtempDisposable(join(tmpdir(), DATA_DIRECTORY_PREFIX));

    await withServer(directory.path, (service): void => {
      expect(service.get(KEY)).toBe(DEFAULT_NAME);
      service.set(KEY, CUSTOM_NAME);
      expect(service.get(KEY)).toBe(CUSTOM_NAME);
    });

    await withServer(directory.path, (service): void => {
      expect(service.get(KEY)).toBe(CUSTOM_NAME);
      service.reset(KEY);
      expect(service.get(KEY)).toBe(DEFAULT_NAME);
    });

    await withServer(directory.path, (service, db): void => {
      expect(service.get(KEY)).toBe(DEFAULT_NAME);
      expect(db.select().from(settings).all()).toEqual([]);
    });
  });

  it("keeps the previous value when an update is rejected", async (): Promise<void> => {
    await using directory = await mkdtempDisposable(join(tmpdir(), DATA_DIRECTORY_PREFIX));

    await withServer(directory.path, (service): void => {
      service.set(KEY, CUSTOM_NAME);

      expect((): void => service.set(KEY, "")).toThrow(InvalidSettingValueError);
      expect(service.get(KEY)).toBe(CUSTOM_NAME);
    });
  });

  it("warns and uses the default for a corrupt row without changing it", async (): Promise<void> => {
    const CORRUPT_ROW = { key: KEY, value: "{not json" };
    const warn = vi.spyOn(Logger.prototype, "warn").mockImplementation((): void => {});
    await using directory = await mkdtempDisposable(join(tmpdir(), DATA_DIRECTORY_PREFIX));

    await withServer(directory.path, (service, db): void => {
      db.insert(settings).values(CORRUPT_ROW).run();

      expect(service.get(KEY)).toBe(DEFAULT_NAME);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(db.select().from(settings).all()).toEqual([CORRUPT_ROW]);
    });
  });
});
