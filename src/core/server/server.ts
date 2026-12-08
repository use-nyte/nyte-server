import { readFileSync } from "node:fs";
import { MISSING_VERSION_MESSAGE, PACKAGE_MANIFEST_PATH } from "#server/core/server/server.constants";
import { ServerVersionError } from "#server/core/server/server.errors";
import type { PackageManifest } from "#server/core/server/server.interfaces";

/**
 * Reads the running server's version from its package manifest.
 *
 * @param {string} [manifestPath] - Absolute path to the package manifest.
 * @returns {string} The version recorded in the manifest.
 * @throws {ServerVersionError} If the manifest cannot be read or has no version.
 */
export function readServerVersion(manifestPath: string = PACKAGE_MANIFEST_PATH): string {
  try {
    const { version } = JSON.parse(readFileSync(manifestPath, "utf8")) as PackageManifest;

    if (typeof version !== "string" || version === "") {
      throw new TypeError(MISSING_VERSION_MESSAGE);
    }

    return version;
  } catch (error) {
    throw new ServerVersionError(manifestPath, { cause: error });
  }
}
