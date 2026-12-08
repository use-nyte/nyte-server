import { NestApplication } from "@nestjs/core";
import { existsSync } from "node:fs";
import { mkdtempDisposable, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { OPENAPI_SPECIFICATION_PATH } from "#server/core/openapi/openapi.constants";

const OUTPUT_PREFIX = "nyte-openapi-cli-";
const COMMITTED_SPECIFICATION = "docs/openapi/v1.json";

describe("OpenAPI CLI", (): void => {
  afterEach((): void => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("writes the committed specification to the given path without opening a database", async (): Promise<void> => {
    await using directory = await mkdtempDisposable(join(tmpdir(), OUTPUT_PREFIX));
    const dataDirectory = join(directory.path, "data");
    const outputPath = join(directory.path, "nested", "directories", "openapi.json");
    const originalArguments = process.argv;
    const log = vi.spyOn(console, "log").mockImplementation((): void => {});
    const close = vi.spyOn(NestApplication.prototype, "close");

    try {
      process.argv = [...originalArguments.slice(0, 2), outputPath];
      vi.stubEnv("NYTE_DATA_DIR", dataDirectory);

      await import("#server/core/openapi/openapi.cli");

      expect(JSON.parse(await readFile(outputPath, "utf8"))).toEqual(
        JSON.parse(await readFile(COMMITTED_SPECIFICATION, "utf8"))
      );
      expect(log).toHaveBeenCalledExactlyOnceWith(`Wrote the OpenAPI document to ${outputPath}.`);
      expect(close).toHaveBeenCalledOnce();
      expect(existsSync(dataDirectory)).toBe(false);
    } finally {
      process.argv = originalArguments;
    }
  });

  it("closes the application and reports nothing written when the file cannot be written", async (): Promise<void> => {
    await using directory = await mkdtempDisposable(join(tmpdir(), OUTPUT_PREFIX));
    const blockingFile = join(directory.path, "file");
    await writeFile(blockingFile, "");
    const log = vi.spyOn(console, "log").mockImplementation((): void => {});
    const close = vi.spyOn(NestApplication.prototype, "close");
    vi.stubEnv("NYTE_DATA_DIR", join(directory.path, "data"));

    const { writeOpenApiDocument } = await import("#server/core/openapi/openapi.commands");

    await expect(writeOpenApiDocument(join(blockingFile, "openapi.json"))).rejects.toThrow();
    expect(close).toHaveBeenCalledOnce();
    expect(log).not.toHaveBeenCalled();
  });

  it("defaults to the committed specification's location", (): void => {
    expect(OPENAPI_SPECIFICATION_PATH).toBe(resolve(COMMITTED_SPECIFICATION));
  });
});
