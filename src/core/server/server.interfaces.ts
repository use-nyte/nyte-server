/**
 * The part of the package manifest read at startup. `readServerVersion` checks the value at runtime.
 *
 * @property {string} [version] - Version maintained by the release process.
 */
export interface PackageManifest {
  version?: string;
}
