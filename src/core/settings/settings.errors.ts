import type { SettingKey } from "#server/core/settings/settings.types";

/** Reports a setting value that was rejected before being stored. */
export class InvalidSettingValueError extends Error {
  public readonly key: SettingKey;

  /**
   * Creates an error with the affected setting and the validation failure.
   *
   * @param {SettingKey} key - Setting whose new value was rejected.
   * @param {unknown} cause - Validation error describing why the value was rejected.
   */
  constructor(key: SettingKey, cause: unknown) {
    super(`Invalid value for the ${key} setting`, { cause });

    this.name = InvalidSettingValueError.name;
    this.key = key;
  }
}
