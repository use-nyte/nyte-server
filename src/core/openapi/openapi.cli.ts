import { writeOpenApiDocument } from "#server/core/openapi/openapi.commands";

const [outputPath] = process.argv.slice(2);

await writeOpenApiDocument(outputPath);
