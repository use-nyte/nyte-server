import { Injectable, Logger } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { inspect } from "node:util";
import type { PublishedEvent, ServerEvents } from "#server/core/events/events.interfaces";
import type { EventHandler, EventName, Unsubscribe } from "#server/core/events/events.types";

/**
 * Delivers events between server modules within the current process.
 */
@Injectable()
export class EventsService<Events extends object = ServerEvents> {
  private readonly logger = new Logger(EventsService.name);
  private readonly subscriptions = new Map<string, Map<symbol, unknown>>();

  /**
   * Registers a handler for an event. Each call creates an independent subscription, even for the same handler.
   *
   * @param {Name} name - Event to subscribe to.
   * @param {EventHandler<Events, Name>} handler - Function called each time the event is published.
   * @returns {Unsubscribe} A function that ends this subscription.
   */
  public subscribe<Name extends EventName<Events>>(name: Name, handler: EventHandler<Events, Name>): Unsubscribe {
    const id = Symbol(name);
    const handlers = this.subscriptions.get(name) ?? new Map<symbol, unknown>();

    this.subscriptions.set(name, handlers.set(id, handler));

    return (): void => {
      handlers.delete(id);
    };
  }

  /**
   * Publishes an event to the handlers subscribed at the time of the call. Handlers start in subscription order and
   * run concurrently. Handler failures are logged and do not reject the returned promise.
   *
   * @param {Name} name - Event to publish.
   * @param {Events[Name]} payload - Data to deliver with the event.
   * @returns {Promise<void>} A promise that resolves after every handler has finished.
   */
  public async publish<Name extends EventName<Events>>(name: Name, payload: Events[Name]): Promise<void> {
    const event: PublishedEvent<Name, Events[Name]> = {
      id: randomUUID(),
      name,
      timestamp: new Date().toISOString(),
      payload
    };
    // subscribe() only stores handlers under the event name that matches their type.
    const handlers = [...(this.subscriptions.get(name)?.values() ?? [])] as EventHandler<Events, Name>[];

    await Promise.all(handlers.map((handler): Promise<void> => this.deliver(event, handler)));
  }

  /**
   * Runs one handler and logs its failure so that other handlers and the publisher are unaffected.
   *
   * @param {PublishedEvent<Name, Events[Name]>} event - Event to deliver.
   * @param {EventHandler<Events, Name>} handler - Handler to run.
   * @returns {Promise<void>} A promise that resolves when the handler succeeds or fails.
   */
  private async deliver<Name extends EventName<Events>>(
    event: PublishedEvent<Name, Events[Name]>,
    handler: EventHandler<Events, Name>
  ): Promise<void> {
    try {
      await handler(event);
    } catch (error) {
      this.logger.error(`A handler for the ${event.name} event failed (event ID: ${event.id})`, inspect(error));
    }
  }
}
