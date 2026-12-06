import { drizzle } from "drizzle-orm/node-sqlite";
import { migrate } from "drizzle-orm/node-sqlite/migrator";
import { mkdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { getDatabasePath } from "#server/core/configuration/configuration";
import { MIGRATIONS_DIRECTORY, SQLITE_OPTIONS } from "#server/core/database/database.constants";
import { DatabaseMigrationError } from "#server/core/database/database.errors";
import type { NyteDatabase } from "#server/core/database/database.types";

/**
 * Applies pending Drizzle migrations under a SQLite lock held until the migration connection closes.
 *
 * @param {string} dataDirectory - Absolute path to the configured data directory.
 * @param {string} [migrationsDirectory] - Directory containing Drizzle migration folders.
 * @returns {void}
 * @throws {DatabaseMigrationError} If the SQLite file or migration history cannot be initialized.
 */
export function migrateDatabase(dataDirectory: string, migrationsDirectory: string = MIGRATIONS_DIRECTORY): void {
  const path = getDatabasePath(dataDirectory);

  try {
    mkdirSync(dataDirectory, { recursive: true });
    using client = new DatabaseSync(path, SQLITE_OPTIONS);
    client.exec("PRAGMA locking_mode = EXCLUSIVE; BEGIN EXCLUSIVE; COMMIT");
    migrate(drizzle({ client }), { migrationsFolder: migrationsDirectory });
  } catch (error) {
    throw new DatabaseMigrationError(path, error);
  }
}

/**
 * Opens the shared Drizzle connection after applying pending migrations.
 *
 * @param {string} dataDirectory - Absolute path to the configured data directory.
 * @param {string} [migrationsDirectory] - Directory containing Drizzle migration folders.
 * @returns {NyteDatabase} A migrated Drizzle client that its caller must close.
 * @throws {DatabaseMigrationError} If startup migrations cannot be applied.
 */
export function openDatabase(dataDirectory: string, migrationsDirectory: string = MIGRATIONS_DIRECTORY): NyteDatabase {
  migrateDatabase(dataDirectory, migrationsDirectory);
  return drizzle({ connection: { path: getDatabasePath(dataDirectory), ...SQLITE_OPTIONS } });
}
