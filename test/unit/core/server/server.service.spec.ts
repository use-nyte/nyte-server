import { readServerVersion } from "#server/core/server/server";
import { ServerService } from "#server/core/server/server.service";

vi.mock("#server/core/server/server", (): { readServerVersion: ReturnType<typeof vi.fn> } => ({
  readServerVersion: vi.fn()
}));

describe("ServerService", (): void => {
  afterEach((): void => {
    vi.mocked(readServerVersion).mockReset();
  });

  it("describes the server with its version and capabilities", (): void => {
    const VERSION = "1.2.3";
    vi.mocked(readServerVersion).mockReturnValue(VERSION);

    const { capabilities, ...identity } = new ServerService().getInfo();

    expect(identity).toEqual({ name: "nyte-server", version: VERSION });
    expect(capabilities.toSorted()).toEqual(["health.live", "server.capabilities"]);
  });

  it("reads the version once", (): void => {
    vi.mocked(readServerVersion).mockReturnValue("1.2.3");
    const service = new ServerService();

    service.getInfo();
    service.getInfo();

    expect(readServerVersion).toHaveBeenCalledTimes(1);
  });

  it("fails to start when the version cannot be read", (): void => {
    const READ_ERROR = new Error("unreadable manifest");
    vi.mocked(readServerVersion).mockImplementation((): string => {
      throw READ_ERROR;
    });

    expect((): ServerService => new ServerService()).toThrow(READ_ERROR);
  });
});
