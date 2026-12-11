import { Logger } from "@nestjs/common";
import type { StartupEnvironment } from "#server/core/configuration/configuration.interfaces";
import type { PublishedEvent, ServerEvents } from "#server/core/events/events.interfaces";
import { EventsService } from "#server/core/events/events.service";
import type { EventHandler } from "#server/core/events/events.types";

interface TestEvents {
  readonly "item.added": { readonly title: string };
  readonly "item.removed": { readonly itemId: number };
}

const ADDED = "item.added";
const REMOVED = "item.removed";
const PAYLOAD = { title: "Example item" };
const UUID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

describe("EventsService", (): void => {
  const logError = vi.spyOn(Logger.prototype, "error");
  let events: EventsService<TestEvents>;

  beforeEach((): void => {
    logError.mockReset().mockImplementation((): void => {});
    events = new EventsService<TestEvents>();
  });

  afterEach((): void => {
    vi.useRealTimers();
  });

  afterAll((): void => {
    vi.restoreAllMocks();
  });

  it("delivers the same event with its metadata to every subscriber of that event", async (): Promise<void> => {
    const PUBLISHED_AT = "2026-01-02T03:04:05.678Z";
    vi.useFakeTimers({ now: new Date(PUBLISHED_AT), toFake: ["Date"] });
    const first = vi.fn<EventHandler<TestEvents, typeof ADDED>>();
    const second = vi.fn<EventHandler<TestEvents, typeof ADDED>>();
    const other = vi.fn<EventHandler<TestEvents, typeof REMOVED>>();
    events.subscribe(ADDED, first);
    events.subscribe(ADDED, second);
    events.subscribe(REMOVED, other);

    await events.publish(ADDED, PAYLOAD);

    expect(first).toHaveBeenCalledExactlyOnceWith({
      id: expect.stringMatching(UUID_PATTERN),
      name: ADDED,
      timestamp: PUBLISHED_AT,
      payload: PAYLOAD
    });
    expect(second).toHaveBeenCalledTimes(1);
    expect(second.mock.calls[0][0]).toBe(first.mock.calls[0][0]);
    expect(first).toHaveBeenCalledBefore(second);
    expect(other).not.toHaveBeenCalled();
    expect(logError).not.toHaveBeenCalled();
  });

  it("gives each published event its own ID", async (): Promise<void> => {
    const ids = new Set<string>();
    events.subscribe(ADDED, (event): void => {
      ids.add(event.id);
    });

    await events.publish(ADDED, PAYLOAD);
    await events.publish(ADDED, PAYLOAD);

    expect(ids.size).toBe(2);
  });

  it("resolves when an event has no subscribers", async (): Promise<void> => {
    await expect(events.publish(ADDED, PAYLOAD)).resolves.toBeUndefined();
  });

  it("runs asynchronous handlers concurrently and waits for all of them", async (): Promise<void> => {
    let finishSlowHandler = (): void => {};
    const slowHandler = new Promise<void>((resolve): void => {
      finishSlowHandler = resolve;
    });
    const fast = vi.fn<EventHandler<TestEvents, typeof ADDED>>();
    const settled = vi.fn<() => void>();
    events.subscribe(ADDED, (): Promise<void> => slowHandler);
    events.subscribe(ADDED, fast);

    const publication = events.publish(ADDED, PAYLOAD).then(settled);
    expect(fast).toHaveBeenCalledTimes(1);
    await new Promise<void>((resolve): void => {
      setImmediate(resolve);
    });
    expect(settled).not.toHaveBeenCalled();

    finishSlowHandler();
    await publication;
    expect(settled).toHaveBeenCalledTimes(1);
  });

  it("ends only the matching subscription, even when unsubscribed twice", async (): Promise<void> => {
    const handler = vi.fn<EventHandler<TestEvents, typeof ADDED>>();
    const unsubscribe = events.subscribe(ADDED, handler);
    events.subscribe(ADDED, handler);

    await events.publish(ADDED, PAYLOAD);
    expect(handler).toHaveBeenCalledTimes(2);

    handler.mockClear();
    unsubscribe();
    unsubscribe();
    await events.publish(ADDED, PAYLOAD);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("applies subscription changes made by a handler from the next event", async (): Promise<void> => {
    const removed = vi.fn<EventHandler<TestEvents, typeof ADDED>>();
    const added = vi.fn<EventHandler<TestEvents, typeof ADDED>>();
    const unsubscribeFirst = events.subscribe(ADDED, (): void => {
      unsubscribeFirst();
      unsubscribeRemoved();
      events.subscribe(ADDED, added);
    });
    const unsubscribeRemoved = events.subscribe(ADDED, removed);

    await events.publish(ADDED, PAYLOAD);
    expect(removed).toHaveBeenCalledTimes(1);
    expect(added).not.toHaveBeenCalled();

    await events.publish(ADDED, PAYLOAD);
    expect(removed).toHaveBeenCalledTimes(1);
    expect(added).toHaveBeenCalledTimes(1);
  });

  it.each<[string, EventHandler<TestEvents, typeof ADDED>]>([
    [
      "throws",
      (): void => {
        throw new Error("Handler failure");
      }
    ],
    ["rejects", (): Promise<void> => Promise.reject(new Error("Handler failure"))]
  ])("logs a handler that %s and still runs the others", async (_description, failing): Promise<void> => {
    const healthy = vi.fn<EventHandler<TestEvents, typeof ADDED>>();
    events.subscribe(ADDED, failing);
    events.subscribe(ADDED, healthy);

    await expect(events.publish(ADDED, PAYLOAD)).resolves.toBeUndefined();

    expect(healthy).toHaveBeenCalledTimes(1);
    expect(logError).toHaveBeenCalledExactlyOnceWith(
      `A handler for the item.added event failed (event ID: ${healthy.mock.calls[0][0].id})`,
      expect.stringContaining("Error: Handler failure")
    );
  });

  it("ties each event name to its payload type", (): void => {
    const serverEvents = new EventsService();

    expectTypeOf(serverEvents.publish<"configuration.validated">)
      .parameter(1)
      .toEqualTypeOf<StartupEnvironment>();
    expectTypeOf(serverEvents.publish<"server.starting">)
      .parameter(1)
      .toEqualTypeOf<{ readonly host: string; readonly port: number }>();
    expectTypeOf(serverEvents.publish<"server.started">)
      .parameter(1)
      .toEqualTypeOf<{ readonly host: string; readonly port: number }>();
    expectTypeOf(serverEvents.publish<"server.stopping">)
      .parameter(1)
      .toEqualTypeOf<{ readonly signal?: string }>();
    expectTypeOf(serverEvents.publish<"server.stopped">)
      .parameter(1)
      .toEqualTypeOf<{ readonly signal?: string }>();
    expectTypeOf<"unknown.event">().not.toExtend<Parameters<typeof serverEvents.publish>[0]>();
    expectTypeOf<Parameters<EventHandler<ServerEvents, "server.started">>[0]>().toEqualTypeOf<
      PublishedEvent<"server.started", ServerEvents["server.started"]>
    >();
    expectTypeOf<{ itemId: number }>().not.toExtend<Parameters<typeof events.publish<typeof ADDED>>[1]>();
  });
});
