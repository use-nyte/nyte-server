import { HttpStatus, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { DATA_DIRECTORY_ENVIRONMENT_VARIABLE } from "#server/core/configuration/configuration.constants";
import type { ServerInfoResponse } from "#server/core/server/server.dto";
import type { PackageManifest } from "#server/core/server/server.interfaces";

const SERVER_TEST_DIRECTORY_PREFIX = "nyte-server-";

describe("Server information HTTP endpoint", (): void => {
  let app: INestApplication<Server>;
  let dataDirectory: string;

  beforeAll(async (): Promise<void> => {
    dataDirectory = await mkdtemp(join(tmpdir(), SERVER_TEST_DIRECTORY_PREFIX));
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

  it("GET /api/v1/server identifies the server and its capabilities", async (): Promise<void> => {
    const SERVER_PATH = "/api/v1/server";
    const MANIFEST_FILENAME = "package.json";
    const { version } = JSON.parse(await readFile(MANIFEST_FILENAME, "utf8")) as PackageManifest;

    const response = await request(app.getHttpServer()).get(SERVER_PATH).expect(HttpStatus.OK);
    const { capabilities, ...identity } = response.body as ServerInfoResponse;

    expect(identity).toEqual({ name: "nyte-server", version });
    expect(capabilities.toSorted()).toEqual(["health.live", "server.capabilities"]);
  });

  it("GET /health/live still returns OK", async (): Promise<void> => {
    const LIVENESS_PATH = "/health/live";
    const EXPECTED_LIVENESS = { status: "ok" };

    await request(app.getHttpServer()).get(LIVENESS_PATH).expect(HttpStatus.OK).expect(EXPECTED_LIVENESS);
  });
});
