import { sqliteTable, text } from "drizzle-orm/sqlite-core";

/** Persisted setting overrides. A missing row means the setting uses its default value. */
export const settings = sqliteTable("settings", {
  key: text().primaryKey(),
  value: text().notNull()
});
