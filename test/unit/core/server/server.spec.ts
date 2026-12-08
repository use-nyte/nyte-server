import { mkdtempDisposable, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readServerVersion } from "#server/core/server/server";
import { ServerVersionError } from "#server/core/server/server.errors";
import type { PackageManifest } from "#server/core/server/server.interfaces";

const MANIFEST_DIRECTORY_PREFIX = "nyte-manifest-";
const MANIFEST_FILENAME = "package.json";

describe("readServerVersion", (): void => {
  it("reads the version from the given manifest", async (): Promise<void> => {
    const VERSION = "1.2.3";
    await using directory = await mkdtempDisposable(join(tmpdir(), MANIFEST_DIRECTORY_PREFIX));
    const manifestPath = join(directory.path, MANIFEST_FILENAME);
    await writeFile(manifestPath, JSON.stringify({ version: VERSION }));

    expect(readServerVersion(manifestPath)).toBe(VERSION);
  });

  it("defaults to the repository's package manifest", async (): Promise<void> => {
    const manifest = await readFile(MANIFEST_FILENAME, "utf8");
    const { version } = JSON.parse(manifest) as PackageManifest;

    expect(readServerVersion()).toBe(version);
  });

  it("reports a missing manifest with its path and cause", async (): Promise<void> => {
    await using directory = await mkdtempDisposable(join(tmpdir(), MANIFEST_DIRECTORY_PREFIX));
    const manifestPath = join(directory.path, MANIFEST_FILENAME);
    const read = (): string => readServerVersion(manifestPath);

    expect(read).toThrow(ServerVersionError);
    expect(read).toThrow(
      expect.objectContaining({
        name: "ServerVersionError",
        manifestPath,
        message: `Could not read the Nyte Server version from ${manifestPath}`,
        cause: expect.objectContaining({ code: "ENOENT" })
      })
    );
  });

  it.each([
    ["malformed JSON", "{"],
    ["a null manifest", "null"]
  ])("rejects %s", async (_description: string, contents: string): Promise<void> => {
    await using directory = await mkdtempDisposable(join(tmpdir(), MANIFEST_DIRECTORY_PREFIX));
    const manifestPath = join(directory.path, MANIFEST_FILENAME);
    await writeFile(manifestPath, contents);

    expect((): string => readServerVersion(manifestPath)).toThrow(ServerVersionError);
  });

  it.each([
    ["no version", {}],
    ["a non-string version", { version: 1 }],
    ["an empty version", { version: "" }]
  ])("rejects a manifest with %s", async (_description: string, manifest: object): Promise<void> => {
    await using directory = await mkdtempDisposable(join(tmpdir(), MANIFEST_DIRECTORY_PREFIX));
    const manifestPath = join(directory.path, MANIFEST_FILENAME);
    await writeFile(manifestPath, JSON.stringify(manifest));
    const read = (): string => readServerVersion(manifestPath);

    expect(read).toThrow(ServerVersionError);
    expect(read).toThrow(
      expect.objectContaining({
        cause: expect.objectContaining({ message: "The package manifest has no version" })
      })
    );
  });
});
