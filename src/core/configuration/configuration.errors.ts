import type { StartupEnvironment } from "#server/core/configuration/configuration.interfaces";

/**
 * Reports a startup setting that failed validation.
 */
export class StartupConfigurationError extends Error {
  public readonly setting: keyof StartupEnvironment;

  /**
   * Creates an error with the invalid setting and its diagnostic message.
   *
   * @param {keyof StartupEnvironment} setting - Environment variable that failed validation.
   * @param {string} message - Description of the constraint the value must meet.
   */
  constructor(setting: keyof StartupEnvironment, message: string) {
    super(message);

    this.name = StartupConfigurationError.name;
    this.setting = setting;
    this.message = message;
  }
}
