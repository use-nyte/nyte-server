import type { INestApplication } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { getDrizzleToken } from "@nestjs/drizzle";
import { Test } from "@nestjs/testing";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { mkdir, mkdtempDisposable, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { DATA_DIRECTORY_ENVIRONMENT_VARIABLE } from "#server/core/configuration/configuration.constants";
import { DatabaseMigrationError } from "#server/core/database/database.errors";
import { DatabaseModule } from "#server/core/database/database.module";
import type { NyteDatabase } from "#server/core/database/database.types";

const DATABASE_TEST_DIRECTORY_PREFIX = "nyte-database-";

/**
 * Creates a server application with an isolated database and fixture migrations.
 *
 * @param {string} dataDirectory - Directory for the test database.
 * @param {string} migrationsDirectory - Directory holding migrations to apply.
 * @returns {Promise<INestApplication>} The application before initialization.
 */
async function createApplication(dataDirectory: string, migrationsDirectory: string): Promise<INestApplication> {
  const moduleFixture = await Test.createTestingModule({
    imports: [ConfigModule, DatabaseModule.forRoot(migrationsDirectory)]
  })
    .overrideProvider(ConfigService)
    .useValue(new ConfigService({ [DATA_DIRECTORY_ENVIRONMENT_VARIABLE]: dataDirectory }))
    .compile();

  return moduleFixture.createNestApplication({ logger: false });
}

/**
 * Writes a SQL fixture in the same layout as a Drizzle Kit migration.
 *
 * @param {string} directory - Migration folder for this SQL file.
 * @param {string} sql - Migration statements.
 * @returns {Promise<void>} Resolves when the migration is ready to apply.
 */
async function writeMigration(directory: string, sql: string): Promise<void> {
  const MIGRATION_FILENAME = "migration.sql";

  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, MIGRATION_FILENAME), sql);
}

describe("SQLite startup lifecycle", (): void => {
  it("opens a fresh database, preserves data on restart, and applies only pending migrations", async (): Promise<void> => {
    const DATABASE_FILENAME = "nyte.db";
    const DATA_DIRECTORY_NAME = "nyte data";
    const MIGRATIONS_DIRECTORY_NAME = "migrations";
    const ITEM_NAME = "Example item";
    const INITIAL_MIGRATION = "20261205000000_create_items";
    const SECOND_MIGRATION = "20261205000001_add_item_rating";
    const initialItems = sqliteTable("items", { name: text().notNull() });
    const updatedItems = sqliteTable("items", { name: text().notNull(), rating: integer() });

    await using tempDirectory = await mkdtempDisposable(join(tmpdir(), DATABASE_TEST_DIRECTORY_PREFIX));
    const dataDirectory = join(tempDirectory.path, DATA_DIRECTORY_NAME);
    const migrationsDirectory = join(tempDirectory.path, MIGRATIONS_DIRECTORY_NAME);
    await writeMigration(join(migrationsDirectory, INITIAL_MIGRATION), "CREATE TABLE items (name TEXT NOT NULL)");
    const app = await createApplication(dataDirectory, migrationsDirectory);
    const db = app.get<NyteDatabase>(getDrizzleToken());

    try {
      await app.init();
      expect(db.$client.location()).toBe(join(dataDirectory, DATABASE_FILENAME));
      expect(db.$client.prepare("PRAGMA busy_timeout").get()).toEqual({ timeout: 5_000 });
      db.insert(initialItems).values({ name: ITEM_NAME }).run();
    } finally {
      await app.close();
    }

    expect(db.$client.isOpen).toBe(false);

    await writeMigration(join(migrationsDirectory, SECOND_MIGRATION), "ALTER TABLE items ADD COLUMN rating INTEGER");
    const restartedApp = await createApplication(dataDirectory, migrationsDirectory);
    try {
      await restartedApp.init();
      const restartedDatabase = restartedApp.get<NyteDatabase>(getDrizzleToken());
      expect(restartedDatabase.select().from(updatedItems).all()).toEqual([{ name: ITEM_NAME, rating: null }]);
      expect(restartedDatabase.$client.prepare("SELECT name FROM __drizzle_migrations ORDER BY id").all()).toEqual([
        { name: INITIAL_MIGRATION },
        { name: SECOND_MIGRATION }
      ]);
    } finally {
      await restartedApp.close();
    }
  });

  it("rolls back schema changes and migration records when startup fails", async (): Promise<void> => {
    const DATABASE_FILENAME = "nyte.db";
    const MIGRATIONS_DIRECTORY_NAME = "migrations";
    const INITIAL_MIGRATION = "20261205000000_create_items";
    const INVALID_MIGRATION = "20261205000001_invalid_statement";

    await using dataDirectory = await mkdtempDisposable(join(tmpdir(), DATABASE_TEST_DIRECTORY_PREFIX));
    const migrationsDirectory = join(dataDirectory.path, MIGRATIONS_DIRECTORY_NAME);
    const databasePath = join(dataDirectory.path, DATABASE_FILENAME);
    await writeMigration(join(migrationsDirectory, INITIAL_MIGRATION), "CREATE TABLE items (name TEXT NOT NULL)");
    await writeMigration(join(migrationsDirectory, INVALID_MIGRATION), "INSERT INTO missing_table VALUES (1)");

    const startup = createApplication(dataDirectory.path, migrationsDirectory);
    await expect(startup).rejects.toBeInstanceOf(DatabaseMigrationError);
    await expect(startup).rejects.toMatchObject({
      databasePath,
      cause: expect.any(Error),
      message: `Could not migrate the Nyte database at ${databasePath}`
    });

    using database = new DatabaseSync(databasePath, { readOnly: true });
    expect(database.prepare("SELECT name FROM sqlite_schema WHERE type = 'table'").all()).toEqual([
      { name: "__drizzle_migrations" }
    ]);
    expect(database.prepare("SELECT name FROM __drizzle_migrations").all()).toEqual([]);
  });
});
