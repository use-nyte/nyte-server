import { HealthService } from "#server/core/health/health.service";

describe("HealthService", (): void => {
  it("reports an OK liveness status", (): void => {
    const EXPECTED_LIVENESS = { status: "ok" };
    const service = new HealthService();

    expect(service.getLiveness()).toEqual(EXPECTED_LIVENESS);
  });
});
