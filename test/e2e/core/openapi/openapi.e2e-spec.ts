import { HttpStatus, type INestApplication } from "@nestjs/common";
import type { OpenAPIObject } from "@nestjs/swagger";
import { Test } from "@nestjs/testing";
import { mkdtemp, rm } from "node:fs/promises";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { DATA_DIRECTORY_ENVIRONMENT_VARIABLE } from "#server/core/configuration/configuration.constants";
import { configureOpenApi } from "#server/core/openapi/openapi";

const OPENAPI_TEST_DIRECTORY_PREFIX = "nyte-openapi-";

describe("OpenAPI HTTP endpoints", (): void => {
  let app: INestApplication<Server>;
  let dataDirectory: string;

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
  });

  afterAll(async (): Promise<void> => {
    try {
      await app?.close();
    } finally {
      vi.unstubAllEnvs();
      if (dataDirectory) await rm(dataDirectory, { recursive: true, force: true });
    }
  });

  it("GET /api/v1/openapi.json describes the API rather than the server release", async (): Promise<void> => {
    const DOCUMENT_PATH = "/api/v1/openapi.json";

    const { body } = await request(app.getHttpServer()).get(DOCUMENT_PATH).expect(HttpStatus.OK);
    const document = body as OpenAPIObject;

    expect(document.info).toMatchObject({
      title: "Nyte Server API",
      description: "HTTP API for Nyte's self-hosted server.",
      version: "1.0.0"
    });
    expect(Object.keys(document.paths).toSorted()).toEqual(["/api/v1/server", "/health/live"]);
    expect(document.paths["/api/v1/server"]?.get?.responses[HttpStatus.OK]).toMatchObject({
      content: { "application/json": { schema: { $ref: "#/components/schemas/ServerInfoResponse" } } }
    });
    expect(document.paths["/health/live"]?.get?.responses[HttpStatus.OK]).toMatchObject({
      content: { "application/json": { schema: { $ref: "#/components/schemas/LivenessResponse" } } }
    });
    expect(document.components?.schemas?.["ServerInfoResponse"]).toMatchObject({
      required: ["name", "version", "capabilities"]
    });
    expect(document.components?.schemas?.["LivenessResponse"]).toMatchObject({
      properties: { status: { type: "string", enum: ["ok"] } },
      required: ["status"]
    });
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
