import { homedir } from "node:os";
import { resolve } from "node:path";
import { StartupConfigurationError } from "#server/core/configuration/configuration.errors";
import type { StartupEnvironment } from "#server/core/configuration/configuration.interfaces";
import { validateStartupEnvironment } from "#server/core/configuration/configuration";

describe("validateStartupEnvironment", (): void => {
  it("defaults to the loopback bind and a data directory under the user's home", (): void => {
    const EXPECTED_DEFAULT_CONFIGURATION = {
      HOST: "127.0.0.1",
      PORT: 52470,
      NYTE_DATA_DIR: resolve(homedir(), ".nyte")
    };

    expect(validateStartupEnvironment({})).toEqual(EXPECTED_DEFAULT_CONFIGURATION);
  });

  it("uses environment overrides and returns an absolute data path", (): void => {
    const OVERRIDE_HOST = "0.0.0.0";
    const OVERRIDE_PORT = 8080;
    const RELATIVE_DATA_DIRECTORY = "../nyte data";

    const configuration = validateStartupEnvironment({
      HOST: OVERRIDE_HOST,
      PORT: String(OVERRIDE_PORT),
      NYTE_DATA_DIR: RELATIVE_DATA_DIRECTORY
    });

    expect(configuration).toEqual({
      HOST: OVERRIDE_HOST,
      PORT: OVERRIDE_PORT,
      NYTE_DATA_DIR: resolve(RELATIVE_DATA_DIRECTORY)
    });
  });

  describe("HOST", (): void => {
    const LONGEST_VALID_HOSTNAME_LABEL = "a".repeat(63);
    const FINAL_LABEL_AT_HOSTNAME_LIMIT = "b".repeat(61);
    const HOSTNAME_LABEL_SEPARATOR = ".";
    const HOSTNAME_AT_LENGTH_LIMIT = [
      LONGEST_VALID_HOSTNAME_LABEL,
      LONGEST_VALID_HOSTNAME_LABEL,
      LONGEST_VALID_HOSTNAME_LABEL,
      FINAL_LABEL_AT_HOSTNAME_LIMIT
    ].join(HOSTNAME_LABEL_SEPARATOR);
    const VALID_HOSTS = [
      "::1",
      "a",
      "localhost",
      "nyte-server.lan.",
      LONGEST_VALID_HOSTNAME_LABEL,
      HOSTNAME_AT_LENGTH_LIMIT
    ];

    it.each(VALID_HOSTS)("accepts %s", (host: string): void => {
      expect(validateStartupEnvironment({ HOST: host }).HOST).toBe(host);
    });

    const OVERSIZED_HOSTNAME_LABEL = `${LONGEST_VALID_HOSTNAME_LABEL}a`;
    const OVERSIZED_HOSTNAME = `${HOSTNAME_AT_LENGTH_LIMIT}b`;
    const INVALID_HOSTS = [
      "",
      " ",
      "http://localhost",
      "localhost:52470",
      "-nyte",
      "nyte-",
      "nyte_server",
      "nyte..lan",
      OVERSIZED_HOSTNAME_LABEL,
      OVERSIZED_HOSTNAME
    ];

    it.each(INVALID_HOSTS)("rejects %j", (host: string): void => {
      const ERROR_NAME = "StartupConfigurationError";
      const MESSAGE_PREFIX = "HOST must be";
      const EXPECTED_ERROR = {
        constructor: StartupConfigurationError,
        name: ERROR_NAME,
        setting: "HOST",
        message: expect.stringContaining(MESSAGE_PREFIX),
        stack: expect.stringContaining(`${ERROR_NAME}: ${MESSAGE_PREFIX}`)
      };

      expect((): StartupEnvironment => validateStartupEnvironment({ HOST: host })).toThrow(
        expect.objectContaining(EXPECTED_ERROR)
      );
    });
  });

  describe("PORT", (): void => {
    const PORT_BOUNDARIES = [1, 65535];

    it.each(PORT_BOUNDARIES)("accepts the boundary %d", (port: number): void => {
      expect(validateStartupEnvironment({ PORT: String(port) }).PORT).toBe(port);
    });

    const INVALID_PORTS = ["", "0", "-1", "1.5", "65536", "invalid"];

    it.each(INVALID_PORTS)("rejects %j", (port: string): void => {
      const ERROR_NAME = "StartupConfigurationError";
      const MESSAGE_PREFIX = "PORT must be";
      const EXPECTED_ERROR = {
        constructor: StartupConfigurationError,
        name: ERROR_NAME,
        setting: "PORT",
        message: expect.stringContaining(MESSAGE_PREFIX),
        stack: expect.stringContaining(`${ERROR_NAME}: ${MESSAGE_PREFIX}`)
      };

      expect((): StartupEnvironment => validateStartupEnvironment({ PORT: port })).toThrow(
        expect.objectContaining(EXPECTED_ERROR)
      );
    });
  });

  describe("NYTE_DATA_DIR", (): void => {
    it("keeps an absolute data directory override", (): void => {
      const ABSOLUTE_DATA_DIRECTORY = resolve(homedir(), "nyte data");

      expect(validateStartupEnvironment({ NYTE_DATA_DIR: ABSOLUTE_DATA_DIRECTORY }).NYTE_DATA_DIR).toBe(
        ABSOLUTE_DATA_DIRECTORY
      );
    });

    const INVALID_DATA_DIRECTORIES = ["", " ", "nyte\0data"];

    it.each(INVALID_DATA_DIRECTORIES)("rejects %j", (dataDirectory: string): void => {
      const ERROR_NAME = "StartupConfigurationError";
      const MESSAGE_PREFIX = "NYTE_DATA_DIR must be";
      const EXPECTED_ERROR = {
        constructor: StartupConfigurationError,
        name: ERROR_NAME,
        setting: "NYTE_DATA_DIR",
        message: expect.stringContaining(MESSAGE_PREFIX),
        stack: expect.stringContaining(`${ERROR_NAME}: ${MESSAGE_PREFIX}`)
      };

      expect((): StartupEnvironment => validateStartupEnvironment({ NYTE_DATA_DIR: dataDirectory })).toThrow(
        expect.objectContaining(EXPECTED_ERROR)
      );
    });
  });
});
