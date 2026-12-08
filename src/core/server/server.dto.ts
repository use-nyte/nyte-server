/**
 * Successful response body for `GET /api/v1/server`.
 */
export class ServerInfoResponse {
  /** Stable identifier for this server application. */
  public readonly name!: string;

  /** Version of the running server. */
  public readonly version!: string;

  /** Features this server supports. Clients should ignore values they do not recognize. */
  public readonly capabilities!: readonly string[];
}
