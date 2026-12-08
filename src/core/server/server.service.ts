import { Injectable } from "@nestjs/common";
import { readServerVersion } from "#server/core/server/server";
import { SERVER_CAPABILITIES, SERVER_IDENTIFIER } from "#server/core/server/server.constants";
import type { ServerInfoResponse } from "#server/core/server/server.dto";

/**
 * Supplies the server's identity and capabilities. The version is read once, so an unreadable
 * package manifest stops the server during startup.
 */
@Injectable()
export class ServerService {
  private readonly version = readServerVersion();

  /**
   * Describes the running server.
   *
   * @returns {ServerInfoResponse} The server's name, version, and capabilities.
   */
  public getInfo(): ServerInfoResponse {
    return { name: SERVER_IDENTIFIER, version: this.version, capabilities: SERVER_CAPABILITIES };
  }
}
