import type { PublishedEvent } from "#server/core/events/events.interfaces";

/** The payload of an event that carries no data. */
export type EmptyPayload = Record<string, never>;

/** The name of an event defined in an event map. */
export type EventName<Events extends object> = Extract<keyof Events, string>;

/** Handles a published event, either synchronously or asynchronously. */
export type EventHandler<Events extends object, Name extends EventName<Events>> = (
  event: PublishedEvent<Name, Events[Name]>
) => void | Promise<void>;

/** Ends a subscription. Calling it again has no effect. */
export type Unsubscribe = () => void;
