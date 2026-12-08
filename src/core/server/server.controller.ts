import { Controller, Get, Inject } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ServerInfoResponse } from "#server/core/server/server.dto";
import { type ServerService, ServerService as ServerServiceToken } from "#server/core/server/server.service";

/**
 * Serves the versioned endpoint clients use to identify the server and discover its capabilities.
 */
@ApiTags("Server")
@Controller("api/v1/server")
export class ServerController {
  /**
   * Creates the controller for the server information endpoint.
   *
   * @param {ServerService} serverService - Service that supplies the server information.
   */
  constructor(@Inject(ServerServiceToken) private readonly serverService: ServerService) {}

  /**
   * Handles a request for the server's identity and capabilities.
   *
   * @returns {ServerInfoResponse} The information supplied by the server service.
   */
  @ApiOperation({ summary: "Identify the server and list its capabilities" })
  @ApiOkResponse({ type: ServerInfoResponse, description: "The server's identity and capabilities." })
  @Get()
  public getInfo(): ServerInfoResponse {
    return this.serverService.getInfo();
  }
}
