import { migrate } from "drizzle-orm/node-sqlite/migrator";
import { mkdtempDisposable } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { migrateDatabase } from "#server/core/database/database";

vi.mock("drizzle-orm/node-sqlite/migrator", (): { migrate: ReturnType<typeof vi.fn> } => ({ migrate: vi.fn() }));

describe("migrateDatabase", (): void => {
  it("holds a write lock throughout the migrator call and releases it afterward", async (): Promise<void> => {
    const DATA_DIRECTORY_PREFIX = "nyte-migration-lock-";
    const DATABASE_FILENAME = "nyte.db";
    const LOCK_MESSAGE = "database is locked";
    await using directory = await mkdtempDisposable(join(tmpdir(), DATA_DIRECTORY_PREFIX));
    const databasePath = join(directory.path, DATABASE_FILENAME);
    vi.mocked(migrate).mockImplementation((): void => {
      using contender = new DatabaseSync(databasePath);
      expect((): void => contender.exec("BEGIN IMMEDIATE")).toThrow(LOCK_MESSAGE);
    });

    try {
      migrateDatabase(directory.path);

      expect(migrate).toHaveBeenCalledTimes(1);
      using contender = new DatabaseSync(databasePath);
      contender.exec("BEGIN IMMEDIATE; ROLLBACK");
    } finally {
      vi.mocked(migrate).mockReset();
    }
  });
});
