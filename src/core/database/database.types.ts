import type { drizzle } from "drizzle-orm/node-sqlite";

/** The SQLite Drizzle client injected into Nyte repositories. */
export type NyteDatabase = ReturnType<typeof drizzle>;

/** Populates a migrated SQLite database with development fixtures. */
export type DatabaseSeed = (db: NyteDatabase) => void;
