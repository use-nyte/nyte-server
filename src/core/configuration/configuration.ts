import { isIP } from "node:net";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import {
  DATABASE_FILENAME,
  DATA_DIRECTORY_ENVIRONMENT_VARIABLE,
  DEFAULT_DATA_DIRECTORY_NAME,
  DEFAULT_HOST,
  DEFAULT_PORT,
  HOSTNAME_LABEL_PATTERN,
  HOSTNAME_LABEL_SEPARATOR,
  HOST_ENVIRONMENT_VARIABLE,
  INVALID_DATA_DIRECTORY_MESSAGE,
  INVALID_HOST_MESSAGE,
  INVALID_PORT_MESSAGE,
  MAX_HOSTNAME_LABEL_LENGTH,
  MAX_HOSTNAME_LENGTH,
  MAX_PORT,
  MIN_PORT,
  NUL_CHARACTER,
  PORT_ENVIRONMENT_VARIABLE,
  TRAILING_HOSTNAME_DOT_PATTERN
} from "#server/core/configuration/configuration.constants";
import { StartupConfigurationError } from "#server/core/configuration/configuration.errors";
import type { StartupEnvironment } from "#server/core/configuration/configuration.interfaces";

/**
 * Resolves the SQLite file within the server's persistent data directory.
 *
 * @param {string} dataDirectory - Absolute path to the validated data directory.
 * @returns {string} The database file path.
 */
export function getDatabasePath(dataDirectory: string): string {
  return join(dataDirectory, DATABASE_FILENAME);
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
 * Validates the server's environment settings and applies startup defaults.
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
