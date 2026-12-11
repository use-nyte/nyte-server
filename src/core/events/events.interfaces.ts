import type { StartupEnvironment } from "#server/core/configuration/configuration.interfaces";
import type {
  CONFIGURATION_VALIDATED_EVENT,
  SERVER_STARTED_EVENT,
  SERVER_STARTING_EVENT,
  SERVER_STOPPED_EVENT,
  SERVER_STOPPING_EVENT
} from "#server/core/events/events.constants";

/**
 * Payload of the events published before and after the HTTP listener opens.
 *
 * @property {string} host - Hostname or IP address configured for the HTTP listener.
 * @property {number} port - TCP port configured for the HTTP listener.
 */
export interface ServerStartupPayload {
  readonly host: string;
  readonly port: number;
}

/**
 * Payload of the events published when the server begins shutting down and after its HTTP listener closes.
 *
 * @property {string} [signal] - Process signal that triggered the shutdown. Absent when the application was closed
 * directly.
 */
export interface ServerShutdownPayload {
  readonly signal?: string;
}

/**
 * Maps the name of every server event to its payload.
 *
 * @property {StartupEnvironment} "configuration.validated" - The validated startup settings.
 * @property {ServerStartupPayload} "server.starting" - The address the server is about to listen on.
 * @property {ServerStartupPayload} "server.started" - The address the server listens on.
 * @property {ServerShutdownPayload} "server.stopping" - The reason the server is shutting down.
 * @property {ServerShutdownPayload} "server.stopped" - The reason the server shut down. The database may already be
 * closed when this event is published.
 */
export interface ServerEvents {
  readonly [CONFIGURATION_VALIDATED_EVENT]: StartupEnvironment;
  readonly [SERVER_STARTING_EVENT]: ServerStartupPayload;
  readonly [SERVER_STARTED_EVENT]: ServerStartupPayload;
  readonly [SERVER_STOPPING_EVENT]: ServerShutdownPayload;
  readonly [SERVER_STOPPED_EVENT]: ServerShutdownPayload;
}

/**
 * An event as delivered to its subscribers. All subscribers receive the same object and must not modify it.
 *
 * @property {string} id - UUID that identifies this occurrence of the event.
 * @property {Name} name - Event name.
 * @property {string} timestamp - Time of publication in ISO 8601 format, in UTC.
 * @property {Payload} payload - Data supplied by the publisher.
 */
export interface PublishedEvent<Name extends string, Payload> {
  readonly id: string;
  readonly name: Name;
  readonly timestamp: string;
  readonly payload: Payload;
}
