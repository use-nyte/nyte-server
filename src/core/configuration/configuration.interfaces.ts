import type {
  DATA_DIRECTORY_ENVIRONMENT_VARIABLE,
  HOST_ENVIRONMENT_VARIABLE,
  PORT_ENVIRONMENT_VARIABLE
} from "#server/core/configuration/configuration.constants";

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
