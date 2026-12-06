import { fileURLToPath } from "node:url";

export const MIGRATIONS_DIRECTORY = fileURLToPath(new URL("./migrations", import.meta.url));
export const SQLITE_OPTIONS = { timeout: 5_000 };

export const MIGRATE_COMMAND = "migrate";
export const SEED_COMMAND = "seed";
export const PRODUCTION_ENVIRONMENT = "production";
export const PRODUCTION_SEED_MESSAGE = "Database seeding is available only outside production.";
export const INVALID_COMMAND_MESSAGE = `Expected the ${MIGRATE_COMMAND} or ${SEED_COMMAND} database command.`;
