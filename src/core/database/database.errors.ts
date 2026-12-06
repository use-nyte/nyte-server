/** Reports a database CLI command that cannot run. */
export class DatabaseCommandError extends Error {
  /**
   * Creates an error describing why the database command was rejected.
   *
   * @param {string} message - Reason the command could not run.
   */
  constructor(message: string) {
    super(message);

    this.name = DatabaseCommandError.name;
  }
}

/** Reports a failure while opening the SQLite file or applying migrations. */
export class DatabaseMigrationError extends Error {
  public readonly databasePath: string;

  /**
   * Creates an error with the affected database path and the underlying failure.
   *
   * @param {string} databasePath - Absolute path to the SQLite file.
   * @param {unknown} cause - Error that interrupted migration.
   */
  constructor(databasePath: string, cause: unknown) {
    super(`Could not migrate the Nyte database at ${databasePath}`, { cause });

    this.name = DatabaseMigrationError.name;
    this.databasePath = databasePath;
  }
}
