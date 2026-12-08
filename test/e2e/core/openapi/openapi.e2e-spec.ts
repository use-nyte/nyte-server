import { HttpStatus, type INestApplication } from "@nestjs/common";
import type { OpenAPIObject } from "@nestjs/swagger";
import { Test } from "@nestjs/testing";
import { Ajv } from "ajv";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { DATA_DIRECTORY_ENVIRONMENT_VARIABLE } from "#server/core/configuration/configuration.constants";
import { configureOpenApi } from "#server/core/openapi/openapi";

const OPENAPI_TEST_DIRECTORY_PREFIX = "nyte-openapi-";
const SPECIFICATION_PATH = "docs/openapi/v1.json";
const SPECIFICATION_ID = "openapi";

describe("OpenAPI HTTP endpoints", (): void => {
  let app: INestApplication<Server>;
  let dataDirectory: string;
  let specification: OpenAPIObject;
  let validator: Ajv;

  beforeAll(async (): Promise<void> => {
    dataDirectory = await mkdtemp(join(tmpdir(), OPENAPI_TEST_DIRECTORY_PREFIX));
    vi.stubEnv(DATA_DIRECTORY_ENVIRONMENT_VARIABLE, dataDirectory);
    const { AppModule } = await import("#server/app.module");
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleFixture.createNestApplication();
    configureOpenApi(app);
    await app.init();

    specification = JSON.parse(await readFile(SPECIFICATION_PATH, "utf8")) as OpenAPIObject;
    validator = new Ajv({ strict: false }).addSchema(specification, SPECIFICATION_ID);
  });

  afterAll(async (): Promise<void> => {
    try {
      await app?.close();
    } finally {
      vi.unstubAllEnvs();
      if (dataDirectory) await rm(dataDirectory, { recursive: true, force: true });
    }
  });

  /**
   * Checks a value against a schema in the committed OpenAPI specification.
   *
   * @param {string} schemaName - Name of the schema under `components.schemas`.
   * @param {object} value - Value to validate.
   * @returns {boolean} Whether the value satisfies the schema.
   */
  function matchesSchema(schemaName: string, value: object): boolean {
    return validator.validate({ $ref: `${SPECIFICATION_ID}#/components/schemas/${schemaName}` }, value);
  }

  it("GET /api/v1/openapi.json serves the committed specification", async (): Promise<void> => {
    const DOCUMENT_PATH = "/api/v1/openapi.json";

    const { body } = await request(app.getHttpServer()).get(DOCUMENT_PATH).expect(HttpStatus.OK);

    expect(body, "The committed specification is out of date. Run pnpm openapi:generate.").toEqual(specification);
  });

  it.each([
    ["/api/v1/server", "ServerInfoResponse"],
    ["/health/live", "LivenessResponse"]
  ])("GET %s matches the %s schema", async (path: string, schemaName: string): Promise<void> => {
    const { body } = await request(app.getHttpServer()).get(path).expect(HttpStatus.OK);

    expect(matchesSchema(schemaName, body), validator.errorsText()).toBe(true);
  });

  it.each([
    ["ServerInfoResponse", "a missing version", { name: "nyte-server", capabilities: [] }],
    ["ServerInfoResponse", "non-string capabilities", { name: "nyte-server", version: "1.2.3", capabilities: [1] }],
    ["LivenessResponse", "an unexpected status", { status: "unavailable" }]
  ])("the %s schema rejects %s", (schemaName: string, _description: string, value: object): void => {
    expect(matchesSchema(schemaName, value)).toBe(false);
  });

  it("GET /api/docs serves the Swagger UI", async (): Promise<void> => {
    const UI_PATH = "/api/docs";
    const UI_INITIALIZER_PATH = "/api/docs/swagger-ui-init.js";

    await request(app.getHttpServer()).get(UI_PATH).expect(HttpStatus.OK).expect("Content-Type", /html/);
    await request(app.getHttpServer()).get(UI_INITIALIZER_PATH).expect(HttpStatus.OK);
  });

  it.each(["/api/docs-json", "/api/docs-yaml"])(
    "does not serve the default %s document",
    async (path: string): Promise<void> => {
      await request(app.getHttpServer()).get(path).expect(HttpStatus.NOT_FOUND);
    }
  );
});
