import { runDatabaseCommand } from "#server/core/database/database.commands";
import type { DatabaseSeed } from "#server/core/database/database.types";

const seeds: readonly DatabaseSeed[] = [];
const [command] = process.argv.slice(2);

runDatabaseCommand(command, process.env, seeds);
