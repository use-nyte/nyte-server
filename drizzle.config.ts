import { defineConfig } from "drizzle-kit";
import { getDatabasePath, validateStartupEnvironment } from "#server/core/configuration/configuration";

const { NYTE_DATA_DIR: dataDirectory } = validateStartupEnvironment(process.env);

export default defineConfig({
  dialect: "sqlite",
  schema: "./src/**/*.schema.ts",
  out: "./src/core/database/migrations",
  dbCredentials: { url: getDatabasePath(dataDirectory) }
});
