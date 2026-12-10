import { mkdtempDisposable } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDatabase } from "#server/core/database/database";
import type { NyteDatabase } from "#server/core/database/database.types";
import { SettingsRepository } from "#server/core/settings/settings.repository";

const DATA_DIRECTORY_PREFIX = "nyte-settings-repository-";
const KEY = "test.key";
const OTHER_KEY = "test.other-key";
const VALUE = '"first"';
const UPDATED_VALUE = '"second"';

describe("SettingsRepository", (): void => {
  let directory: AsyncDisposable & { path: string };
  let db: NyteDatabase;
  let repository: SettingsRepository;

  beforeEach(async (): Promise<void> => {
    directory = await mkdtempDisposable(join(tmpdir(), DATA_DIRECTORY_PREFIX));
    db = openDatabase(directory.path);
    repository = new SettingsRepository(db);
  });

  afterEach(async (): Promise<void> => {
    db.$client.close();
    await directory[Symbol.asyncDispose]();
  });

  it("finds nothing for a key without a stored value", (): void => {
    expect(repository.find(KEY)).toEqual({ found: false });
  });

  it("stores a new value", (): void => {
    repository.upsert(KEY, VALUE);

    expect(repository.find(KEY)).toEqual({ found: true, value: VALUE });
  });

  it("replaces an existing value without affecting other keys", (): void => {
    repository.upsert(KEY, VALUE);
    repository.upsert(OTHER_KEY, VALUE);

    repository.upsert(KEY, UPDATED_VALUE);

    expect(repository.find(KEY)).toEqual({ found: true, value: UPDATED_VALUE });
    expect(repository.find(OTHER_KEY)).toEqual({ found: true, value: VALUE });
  });

  it("deletes only the requested key", (): void => {
    repository.upsert(KEY, VALUE);
    repository.upsert(OTHER_KEY, VALUE);

    repository.delete(KEY);

    expect(repository.find(KEY)).toEqual({ found: false });
    expect(repository.find(OTHER_KEY)).toEqual({ found: true, value: VALUE });
  });

  it("ignores a delete for a key without a stored value", (): void => {
    expect((): void => repository.delete(KEY)).not.toThrow();
  });
});
