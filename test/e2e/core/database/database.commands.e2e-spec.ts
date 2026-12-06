import { sqliteTable, text } from "drizzle-orm/sqlite-core";
import { mkdtempDisposable, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { runDatabaseCommand } from "#server/core/database/database.commands";
import { DatabaseCommandError } from "#server/core/database/database.errors";
import type { DatabaseSeed, NyteDatabase } from "#server/core/database/database.types";

const DATA_DIRECTORY_PREFIX = "nyte-database-commands-";

describe("database commands", (): void => {
  afterEach((): void => {
    vi.restoreAllMocks();
  });

  it("runs development fixtures in order after migrating and closes the connection", async (): Promise<void> => {
    const DATABASE_FILENAME = "nyte.db";
    const SEED_COMMAND = "seed";
    const FIXTURE_NAME = "Development fixture";
    const fixtures = sqliteTable("test_seed_fixtures", { name: text().primaryKey() });
    await using directory = await mkdtempDisposable(join(tmpdir(), DATA_DIRECTORY_PREFIX));
    const databasePath = join(directory.path, DATABASE_FILENAME);
    {
      using client = new DatabaseSync(databasePath);
      client.exec("CREATE TABLE test_seed_fixtures (name TEXT PRIMARY KEY)");
    }

    const writeFixture = vi.fn((db: NyteDatabase): void => {
      expect(db.$client.prepare("SELECT name FROM __drizzle_migrations").all()).toBeInstanceOf(Array);
      db.insert(fixtures).values({ name: FIXTURE_NAME }).run();
    });
    const readFixture = vi.fn((db: NyteDatabase): void => {
      expect(db.select().from(fixtures).all()).toEqual([{ name: FIXTURE_NAME }]);
    });
    const log = vi.spyOn(console, "log").mockImplementation((): void => {});

    runDatabaseCommand(SEED_COMMAND, { NYTE_DATA_DIR: directory.path }, [writeFixture, readFixture]);

    expect(writeFixture).toHaveBeenCalledTimes(1);
    expect(readFixture).toHaveBeenCalledTimes(1);
    expect(writeFixture).toHaveBeenCalledBefore(readFixture);
    expect(writeFixture.mock.lastCall?.[0].$client.isOpen).toBe(false);
    expect(log).toHaveBeenCalledExactlyOnceWith(`Ran 2 development seed functions in ${directory.path}.`);
    using client = new DatabaseSync(databasePath, { readOnly: true });
    expect(client.prepare("SELECT name FROM test_seed_fixtures").all()).toEqual([{ name: FIXTURE_NAME }]);
  });

  it("closes the connection when a seed fails and skips later fixtures", async (): Promise<void> => {
    const SEED_COMMAND = "seed";
    const SEED_FAILURE = new Error("The fixture could not be created");
    await using directory = await mkdtempDisposable(join(tmpdir(), DATA_DIRECTORY_PREFIX));
    const failedSeed = vi.fn<DatabaseSeed>((): void => {
      throw SEED_FAILURE;
    });
    const laterSeed = vi.fn<DatabaseSeed>();

    expect((): void =>
      runDatabaseCommand(SEED_COMMAND, { NYTE_DATA_DIR: directory.path }, [failedSeed, laterSeed])
    ).toThrow(SEED_FAILURE);

    expect(failedSeed.mock.lastCall?.[0].$client.isOpen).toBe(false);
    expect(laterSeed).not.toHaveBeenCalled();
  });

  it.each([
    ["seed", "production", "Database seeding is available only outside production."],
    ["wrong-command", "development", "Expected the migrate or seed database command."],
    [undefined, "development", "Expected the migrate or seed database command."]
  ])(
    "rejects %s in %s before creating a database",
    async (command: string | undefined, mode: string, message: string): Promise<void> => {
      const DATA_DIRECTORY_NAME = "data";
      await using directory = await mkdtempDisposable(join(tmpdir(), DATA_DIRECTORY_PREFIX));
      const dataDirectory = join(directory.path, DATA_DIRECTORY_NAME);
      const seed = vi.fn<DatabaseSeed>();

      expect((): void => runDatabaseCommand(command, { NYTE_DATA_DIR: dataDirectory, NODE_ENV: mode }, [seed])).toThrow(
        expect.objectContaining({ constructor: DatabaseCommandError, name: "DatabaseCommandError", message })
      );

      expect(seed).not.toHaveBeenCalled();
      await expect(stat(dataDirectory)).rejects.toMatchObject({ code: "ENOENT" });
    }
  );
});
