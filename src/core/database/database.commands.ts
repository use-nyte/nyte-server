import { validateStartupEnvironment } from "#server/core/configuration/configuration";
import { migrateDatabase, openDatabase } from "#server/core/database/database";
import {
  INVALID_COMMAND_MESSAGE,
  MIGRATE_COMMAND,
  PRODUCTION_ENVIRONMENT,
  PRODUCTION_SEED_MESSAGE,
  SEED_COMMAND
} from "#server/core/database/database.constants";
import { DatabaseCommandError } from "#server/core/database/database.errors";
import type { DatabaseSeed } from "#server/core/database/database.types";

/**
 * Runs database migrations or populates the migrated database with development fixtures.
 *
 * @param {string | undefined} command - Database command from the CLI argument list.
 * @param {NodeJS.ProcessEnv} environment - Startup settings and the seeding environment.
 * @param {readonly DatabaseSeed[]} seeds - Module-owned fixtures in execution order.
 * @returns {void}
 * @throws {DatabaseCommandError} If the command is unknown or seeding is requested in production.
 */
export function runDatabaseCommand(
  command: string | undefined,
  environment: NodeJS.ProcessEnv,
  seeds: readonly DatabaseSeed[]
): void {
  const { NYTE_DATA_DIR: dataDirectory } = validateStartupEnvironment(environment);

  if (command === MIGRATE_COMMAND) {
    migrateDatabase(dataDirectory);
    console.log(`Applied all pending migrations in ${dataDirectory}.`);
    return;
  }

  if (command !== SEED_COMMAND) {
    throw new DatabaseCommandError(INVALID_COMMAND_MESSAGE);
  }

  if (environment.NODE_ENV === PRODUCTION_ENVIRONMENT) {
    throw new DatabaseCommandError(PRODUCTION_SEED_MESSAGE);
  }

  const db = openDatabase(dataDirectory);
  try {
    for (const seed of seeds) seed(db);

    console.log(`Ran ${seeds.length} development seed functions in ${dataDirectory}.`);
  } finally {
    db.$client.close();
  }
}
