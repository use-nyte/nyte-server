import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { eq } from "drizzle-orm";
import type { NyteDatabase } from "#server/core/database/database.types";
import { settings } from "#server/core/settings/settings.schema";
import type { StoredSetting } from "#server/core/settings/settings.types";

/**
 * Stores serialized setting values in SQLite.
 */
@Injectable()
export class SettingsRepository {
  /**
   * Creates a repository backed by the shared database connection.
   *
   * @param {NyteDatabase} db - Shared Drizzle client.
   */
  constructor(@InjectDrizzle() private readonly db: NyteDatabase) {}

  /**
   * Reads the serialized value stored for a setting.
   *
   * @param {string} key - Setting key.
   * @returns {StoredSetting} The serialized value if one is stored, or a result marking it as not found.
   */
  public find(key: string): StoredSetting {
    const row = this.db.select({ value: settings.value }).from(settings).where(eq(settings.key, key)).get();

    return row ? { found: true, value: row.value } : { found: false };
  }

  /**
   * Stores a serialized value, replacing any value already stored for the setting.
   *
   * @param {string} key - Setting key.
   * @param {string} value - Serialized value.
   * @returns {void}
   */
  public upsert(key: string, value: string): void {
    this.db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } }).run();
  }

  /**
   * Removes the stored value for a setting. Does nothing if the setting has no stored value.
   *
   * @param {string} key - Setting key.
   * @returns {void}
   */
  public delete(key: string): void {
    this.db.delete(settings).where(eq(settings.key, key)).run();
  }
}
