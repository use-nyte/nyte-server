/** Reports a package manifest that cannot supply the running server's version. */
export class ServerVersionError extends Error {
  public readonly manifestPath: string;

  /**
   * Creates an error with the affected manifest path and the underlying failure.
   *
   * @param {string} manifestPath - Absolute path to the package manifest.
   * @param {ErrorOptions} options - Options carrying the error that interrupted reading the version as its cause.
   */
  constructor(manifestPath: string, options: ErrorOptions) {
    super(`Could not read the Nyte Server version from ${manifestPath}`, options);

    this.name = ServerVersionError.name;
    this.manifestPath = manifestPath;
  }
}
