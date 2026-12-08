import { NestFactory } from "@nestjs/core";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { AppModule } from "#server/app.module";
import { createOpenApiDocument } from "#server/core/openapi/openapi";
import { OPENAPI_SPECIFICATION_PATH } from "#server/core/openapi/openapi.constants";

/**
 * Writes the OpenAPI document for the application's routes. Preview mode reads the routes without
 * creating providers, so this does not open the database or need a configured data directory.
 *
 * @param {string} [outputPath] - File to write the document to.
 * @returns {Promise<void>} Resolves after the document is written.
 */
export async function writeOpenApiDocument(outputPath: string = OPENAPI_SPECIFICATION_PATH): Promise<void> {
  const app = await NestFactory.create(AppModule, { preview: true, logger: false });

  try {
    mkdirSync(dirname(outputPath), { recursive: true });
    writeFileSync(outputPath, JSON.stringify(createOpenApiDocument(app), null, 2));
  } finally {
    await app.close();
  }

  console.log(`Wrote the OpenAPI document to ${outputPath}.`);
}
