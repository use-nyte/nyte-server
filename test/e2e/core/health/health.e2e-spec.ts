import { HttpStatus, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Server } from "node:http";
import request from "supertest";
import { AppModule } from "#server/app.module";

describe("Health HTTP endpoints", (): void => {
  let app: INestApplication<Server>;

  beforeAll(async (): Promise<void> => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async (): Promise<void> => {
    await app?.close();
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
