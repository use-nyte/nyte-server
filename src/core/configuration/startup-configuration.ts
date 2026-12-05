import { isIP } from "node:net";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

export const HOST_ENVIRONMENT_VARIABLE = "HOST";
export const PORT_ENVIRONMENT_VARIABLE = "PORT";
const DATA_DIRECTORY_ENVIRONMENT_VARIABLE = "NYTE_DATA_DIR";

const DEFAULT_HOST = "127.0.0.1";
const DEFAULT_PORT = 52470;
const DEFAULT_DATA_DIRECTORY_NAME = ".nyte";
const MIN_PORT = 1;
const MAX_PORT = 65535;

const HOSTNAME_LABEL_SEPARATOR = ".";
const HOSTNAME_LABEL_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i;
const TRAILING_HOSTNAME_DOT_PATTERN = /\.$/;
const MAX_HOSTNAME_LENGTH = 253;
const MAX_HOSTNAME_LABEL_LENGTH = 63;
const NUL_CHARACTER = "\0";

const INVALID_HOST_MESSAGE = `${HOST_ENVIRONMENT_VARIABLE} must be a hostname or an IP address`;
const INVALID_PORT_MESSAGE = `${PORT_ENVIRONMENT_VARIABLE} must be an integer between ${MIN_PORT} and ${MAX_PORT}`;
const INVALID_DATA_DIRECTORY_MESSAGE = `${DATA_DIRECTORY_ENVIRONMENT_VARIABLE} must be a non-empty directory path without null characters`;

/**
 * Startup settings exposed through Nest's `ConfigService` after environment validation.
 *
 * @property {string} HOST - Hostname or IP address to bind the HTTP listener to. Defaults to the IPv4 loopback address.
 * @property {number} PORT - TCP port for the HTTP listener, converted from the environment to an integer from 1 through 65535.
 * @property {string} NYTE_DATA_DIR - Absolute directory for server-owned files. Relative overrides resolve from the working directory.
 */
export interface StartupEnvironment {
  readonly [HOST_ENVIRONMENT_VARIABLE]: string;
  readonly [PORT_ENVIRONMENT_VARIABLE]: number;
  readonly [DATA_DIRECTORY_ENVIRONMENT_VARIABLE]: string;
}

/**
 * Reports a startup setting that failed validation.
 */
export class StartupConfigurationError extends Error {
  /**
   * Creates an error with the invalid setting and its diagnostic message.
   *
   * @param {keyof StartupEnvironment} setting - Environment variable that failed validation.
   * @param {string} message - Description of the constraint the value must meet.
   */
  constructor(
    public readonly setting: keyof StartupEnvironment,
    message: string
  ) {
    super(message);

    this.name = StartupConfigurationError.name;
    this.setting = setting;
    this.message = message;
  }
}

/**
 * Checks a hostname against DNS syntax and length limits.
 *
 * @param {string} host - Hostname to check.
 * @returns {boolean} Whether the hostname and its labels meet the syntax and length limits.
 */
function isHostname(host: string): boolean {
  const name = host.replace(TRAILING_HOSTNAME_DOT_PATTERN, "");

  return (
    name.length <= MAX_HOSTNAME_LENGTH &&
    name
      .split(HOSTNAME_LABEL_SEPARATOR)
      .every(
        (label: string): boolean => label.length <= MAX_HOSTNAME_LABEL_LENGTH && HOSTNAME_LABEL_PATTERN.test(label)
      )
  );
}

/**
 * Applies startup defaults and validates the server's environment settings.
 *
 * @param {NodeJS.ProcessEnv} environment - Environment variables supplying the available configuration for the server.
 * @returns {StartupEnvironment} Validated settings.
 * @throws {StartupConfigurationError} If a startup setting is invalid.
 */
export function validateStartupEnvironment(environment: NodeJS.ProcessEnv): StartupEnvironment {
  const host = environment[HOST_ENVIRONMENT_VARIABLE] ?? DEFAULT_HOST;
  const port = Number(environment[PORT_ENVIRONMENT_VARIABLE] ?? DEFAULT_PORT);
  const dataDirectory =
    environment[DATA_DIRECTORY_ENVIRONMENT_VARIABLE] ?? join(homedir(), DEFAULT_DATA_DIRECTORY_NAME);

  if (!isIP(host) && !isHostname(host)) {
    throw new StartupConfigurationError(HOST_ENVIRONMENT_VARIABLE, INVALID_HOST_MESSAGE);
  }

  if (!Number.isInteger(port) || port < MIN_PORT || port > MAX_PORT) {
    throw new StartupConfigurationError(PORT_ENVIRONMENT_VARIABLE, INVALID_PORT_MESSAGE);
  }

  if (!dataDirectory.trim() || dataDirectory.includes(NUL_CHARACTER)) {
    throw new StartupConfigurationError(DATA_DIRECTORY_ENVIRONMENT_VARIABLE, INVALID_DATA_DIRECTORY_MESSAGE);
  }

  return {
    [HOST_ENVIRONMENT_VARIABLE]: host,
    [PORT_ENVIRONMENT_VARIABLE]: port,
    [DATA_DIRECTORY_ENVIRONMENT_VARIABLE]: resolve(dataDirectory)
  };
}
