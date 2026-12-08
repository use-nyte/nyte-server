import { ApiProperty } from "@nestjs/swagger";

/**
 * Successful response body for `GET /api/v1/server`.
 */
export class ServerInfoResponse {
  /** Stable identifier for this server application. */
  @ApiProperty({ type: String, description: "Stable identifier for this server application.", example: "nyte-server" })
  public readonly name!: string;

  /** Version of the running server. */
  @ApiProperty({ type: String, description: "Version of the running server.", example: "1.2.3" })
  public readonly version!: string;

  /** Features this server supports, in no particular order. Clients should ignore values they do not recognize. */
  @ApiProperty({
    type: [String],
    description:
      "Features this server supports, in no particular order. Clients should ignore values they do not recognize.",
    example: ["server.capabilities", "health.live"]
  })
  public readonly capabilities!: readonly string[];
}
