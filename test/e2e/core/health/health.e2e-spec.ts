import { HttpStatus, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { mkdtemp, rm } from "node:fs/promises";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { DATA_DIRECTORY_ENVIRONMENT_VARIABLE } from "#server/core/configuration/configuration.constants";

const HEALTH_TEST_DIRECTORY_PREFIX = "nyte-health-";

describe("Health HTTP endpoints", (): void => {
  let app: INestApplication<Server>;
  let dataDirectory: string;

  beforeAll(async (): Promise<void> => {
    dataDirectory = await mkdtemp(join(tmpdir(), HEALTH_TEST_DIRECTORY_PREFIX));
    vi.stubEnv(DATA_DIRECTORY_ENVIRONMENT_VARIABLE, dataDirectory);
    const { AppModule } = await import("#server/app.module");
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleFixture.createNestApplication();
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

  it("GET /health/live returns OK", async (): Promise<void> => {
    const LIVENESS_PATH = "/health/live";
    const EXPECTED_LIVENESS = { status: "ok" };

    await request(app.getHttpServer()).get(LIVENESS_PATH).expect(HttpStatus.OK).expect(EXPECTED_LIVENESS);
  });

  it("GET / returns 404", async (): Promise<void> => {
    const ROOT_PATH = "/";

    await request(app.getHttpServer()).get(ROOT_PATH).expect(HttpStatus.NOT_FOUND);
  });
});
