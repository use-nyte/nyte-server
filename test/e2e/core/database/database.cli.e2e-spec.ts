import { mkdtempDisposable } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

describe("database CLI", (): void => {
  it("migrates the database using the argument and environment supplied to the process", async (): Promise<void> => {
    const DATA_DIRECTORY_PREFIX = "nyte-database-cli-";
    const DATABASE_FILENAME = "nyte.db";
    const MIGRATE_COMMAND = "migrate";
    await using directory = await mkdtempDisposable(join(tmpdir(), DATA_DIRECTORY_PREFIX));
    const originalArguments = process.argv;
    const log = vi.spyOn(console, "log").mockImplementation((): void => {});

    try {
      process.argv = [...originalArguments.slice(0, 2), MIGRATE_COMMAND];
      vi.stubEnv("NYTE_DATA_DIR", directory.path);

      await import("#server/core/database/database.cli");

      expect(log).toHaveBeenCalledExactlyOnceWith(`Applied all pending migrations in ${directory.path}.`);
      using client = new DatabaseSync(join(directory.path, DATABASE_FILENAME), { readOnly: true });
      expect(client.prepare("SELECT name FROM __drizzle_migrations").all()).toBeInstanceOf(Array);
    } finally {
      process.argv = originalArguments;
      vi.unstubAllEnvs();
      log.mockRestore();
    }
  });
});
