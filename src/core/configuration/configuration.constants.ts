export const HOST_ENVIRONMENT_VARIABLE = "HOST";
export const PORT_ENVIRONMENT_VARIABLE = "PORT";
export const DATA_DIRECTORY_ENVIRONMENT_VARIABLE = "NYTE_DATA_DIR";
export const DATABASE_FILENAME = "nyte.db";

export const DEFAULT_HOST = "127.0.0.1";
export const DEFAULT_PORT = 52470;
export const DEFAULT_DATA_DIRECTORY_NAME = ".nyte";
export const MIN_PORT = 1;
export const MAX_PORT = 65535;

export const HOSTNAME_LABEL_SEPARATOR = ".";
export const HOSTNAME_LABEL_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i;
export const TRAILING_HOSTNAME_DOT_PATTERN = /\.$/;
export const MAX_HOSTNAME_LENGTH = 253;
export const MAX_HOSTNAME_LABEL_LENGTH = 63;
export const NUL_CHARACTER = "\0";

export const INVALID_HOST_MESSAGE = `${HOST_ENVIRONMENT_VARIABLE} must be a hostname or an IP address`;
export const INVALID_PORT_MESSAGE = `${PORT_ENVIRONMENT_VARIABLE} must be an integer between ${MIN_PORT} and ${MAX_PORT}`;
export const INVALID_DATA_DIRECTORY_MESSAGE = `${DATA_DIRECTORY_ENVIRONMENT_VARIABLE} must be a non-empty directory path without null characters`;
