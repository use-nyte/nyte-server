import { Inject, Injectable, Logger } from "@nestjs/common";
import { SETTING_DEFINITIONS } from "#server/core/settings/settings.constants";
import { InvalidSettingValueError } from "#server/core/settings/settings.errors";
import {
  type SettingsRepository,
  SettingsRepository as SettingsRepositoryToken
} from "#server/core/settings/settings.repository";
import type { SettingDefinitions, SettingKey, SettingValues } from "#server/core/settings/settings.types";

/**
 * Reads, updates, and resets the server's persistent settings.
 */
@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);
  private readonly definitions: SettingDefinitions = SETTING_DEFINITIONS;

  /**
   * Creates a service backed by the settings repository.
   *
   * @param {SettingsRepository} repository - Storage for serialized setting values.
   */
  constructor(@Inject(SettingsRepositoryToken) private readonly repository: SettingsRepository) {}

  /**
   * Reads a setting. Logs a warning and uses the default if the stored value is corrupt or no longer valid.
   *
   * @param {Key} key - Setting to read.
   * @returns {SettingValues[Key]} The stored value, or the default if no valid value is stored.
   */
  public get<Key extends SettingKey>(key: Key): SettingValues[Key] {
    const { schema, defaultValue } = this.definitions[key];
    const stored = this.repository.find(key);

    if (!stored.found) return defaultValue;

    try {
      return schema.parse(JSON.parse(stored.value));
    } catch {
      this.logger.warn(`The stored value for the ${key} setting is invalid. Using the default value instead.`);
      return defaultValue;
    }
  }

  /**
   * Validates and stores a new value for a setting.
   *
   * @param {Key} key - Setting to update.
   * @param {SettingValues[Key]} value - New value.
   * @returns {void}
   * @throws {InvalidSettingValueError} If the value does not match the setting's schema.
   */
  public set<Key extends SettingKey>(key: Key, value: SettingValues[Key]): void {
    const result = this.definitions[key].schema.safeParse(value);

    if (!result.success) throw new InvalidSettingValueError(key, result.error);

    this.repository.upsert(key, JSON.stringify(result.data));
  }

  /**
   * Restores a setting to its default by removing its stored value.
   *
   * @param {SettingKey} key - Setting to reset.
   * @returns {void}
   */
  public reset(key: SettingKey): void {
    this.repository.delete(key);
  }
}
