---
title: Nyte Server
sidebar_position: 1
slug: /
---

# Nyte Server

Nyte Server is the self-hosted backend for Nyte, built with
Node.js, TypeScript, and NestJS.

[View source on GitHub](https://github.com/use-nyte/nyte-server).

## Install and run

Use the Node.js version pinned in `.nvmrc` and the pnpm version in `package.json`.
Sign in to GitHub Packages with your GitHub username and a classic personal
access token with `read:packages` access to install Nyte’s shared tooling.

```bash
pnpm login --registry=https://npm.pkg.github.com --scope=@use-nyte
pnpm install --frozen-lockfile
pnpm dev
```

To run the production build locally, use `pnpm build` followed by `pnpm start`.

The server listens on `127.0.0.1:52470` by default.

Nyte Server reads these environment variables at startup.

| Variable        | Default     | Description                                 |
| --------------- | ----------- | ------------------------------------------- |
| `HOST`          | `127.0.0.1` | Hostname or IP address to listen on         |
| `PORT`          | `52470`     | HTTP listening port, from 1 to 65535        |
| `NYTE_DATA_DIR` | `~/.nyte`   | Directory for persistent server-owned files |

For container deployments, set `HOST=0.0.0.0`.

The default data directory is under the home directory of the account running
the server. Relative `NYTE_DATA_DIR` values resolve from the working directory.
For a standalone or combined server container, set `NYTE_DATA_DIR` to the
absolute path of a persistent volume mount writable by the server account.

To supply settings from a file, let Node.js load it before startup with
`node --env-file=.env dist/main.js`.

## SQLite database

The server creates the configured data directory and opens `nyte.db` inside it.
It applies pending Drizzle migrations before listening for HTTP requests and
records them in `__drizzle_migrations`. `@nestjs/drizzle` closes the shared
connection during shutdown.

| Command            | Purpose                                                     |
| ------------------ | ----------------------------------------------------------- |
| `pnpm db:generate` | Generate SQL and a schema snapshot from module schema files |
| `pnpm db:migrate`  | Apply pending migrations using the same runner as startup   |
| `pnpm db:studio`   | Inspect the development database in Drizzle Studio          |
| `pnpm db:check`    | Check the generated migration history for conflicts         |
| `pnpm db:seed`     | Apply migrations and run registered development fixtures    |

Set `NYTE_DATA_DIR` to your development data directory before migrating,
seeding, or opening Studio. Run these commands from the source checkout after
installing dependencies. Commit the generated migration folders, including the
SQL and snapshots. Module-owned fixture functions are registered in
`database.cli.ts`. The seed command reports how many fixtures it ran.

Keep schema files alongside the module that owns them, for example
`users.schema.ts` next to `users.module.ts`, `users.service.ts`, and
`users.repository.ts`. Drizzle Kit discovers `*.schema.ts` recursively under
`src/`.

- Create a repository when a module needs persistent storage. Inject the shared
  client with `@InjectDrizzle()` and type it as `NyteDatabase`.
- Keep Drizzle queries and persistence logic in repositories. Services call
  their repositories and own business logic.
- Keep repositories private to their modules. Other modules call exported
  services or other explicit module APIs.
- Define each repository around its module's operations. Avoid a generic
  base repository.

## Server events

Server modules can communicate through events instead of depending on each
other. Events are delivered within the running process and are not stored, so a
subscriber receives only events published after it subscribes.

| Event                     | Payload       | Published                                                    |
| ------------------------- | ------------- | ------------------------------------------------------------ |
| `configuration.validated` | `{}`          | After modules initialize, confirming valid startup settings  |
| `server.starting`         | `{}`          | Before the HTTP listener opens                               |
| `server.started`          | `{}`          | Once the server accepts HTTP requests                        |
| `server.stopping`         | `{ signal? }` | During shutdown, before the HTTP listener and database close |
| `server.stopped`          | `{ signal? }` | During shutdown, after the HTTP listener closes              |

`signal` is the process signal that triggered the shutdown, if there was one.

### Publish and subscribe

Import `EventsModule` in your module and inject `EventsService`. Subscribe in
`onModuleInit` to receive every startup event:

```ts
import { Inject, Injectable, type OnModuleInit } from "@nestjs/common";
import { SERVER_STOPPING_EVENT } from "#server/core/events/events.constants";
import { type EventsService, EventsService as EventsServiceToken } from "#server/core/events/events.service";

@Injectable()
export class PlaybackService implements OnModuleInit {
  constructor(@Inject(EventsServiceToken) private readonly events: EventsService) {}

  public onModuleInit(): void {
    this.events.subscribe(SERVER_STOPPING_EVENT, async (event): Promise<void> => {
      await this.saveProgress(event.timestamp);
    });
  }

  private async saveProgress(savedAt: string): Promise<void> {
    // Save through the module's repository.
  }
}
```

Each event has a unique `id`, its `name`, an ISO 8601 `timestamp`, and a
`payload`. All subscribers receive the same object, so do not modify it.

`subscribe` returns a function that ends the subscription. Call it when the
subscriber is no longer needed. Subscriptions that last as long as the server do
not need cleanup.

`publish` takes an event name and its payload. Handlers start in subscription
order and run concurrently:

- Use `await events.publish(...)` to wait for every handler to finish.
- Use `void events.publish(...)` to continue without waiting.

If a handler throws or rejects, the server logs the error with the event name
and ID. Other handlers still run, and `publish` does not reject. Return or await
asynchronous work in a handler so that its errors are caught and publishers can
wait for it.

### Startup and shutdown handlers

- The server waits for the handlers of every lifecycle event except
  `server.started`. There is no timeout, so a handler that never finishes blocks
  startup or shutdown.
- Use `server.stopping` for final database writes. The database stays open until
  its handlers finish. Do not use the database in `server.stopped` handlers.
- HTTP requests can still arrive while `server.stopping` handlers run.
- Nest calls `onModuleDestroy` before `server.stopping` is published. A module
  that unsubscribes there does not receive the shutdown events.
- A crash or forced termination skips the shutdown events, so do not rely on them
  to save critical data.
- If startup fails after the application is created, the shutdown events can be
  published without `server.started`.
- Invalid startup settings stop the server before any event is published.

### Add an event

1. Add a constant for the event name to `events.constants.ts`.
2. Map the name to its payload type in `ServerEvents` in `events.interfaces.ts`.
   Use `EmptyPayload` if the event carries no data.
3. Publish the event from the module that owns the change it describes.

TypeScript then checks the name and payload wherever the event is published or
handled. Include only the data subscribers need, and leave out secrets.

## Development checks

Run `pnpm test` for both suites. Mirror the `src/` directories under `test/unit/`
and `test/e2e/`. For example, tests for `src/core/health/` go in
`test/unit/core/health/` or `test/e2e/core/health/`. Use `*.spec.ts` for unit
specs and `*.e2e-spec.ts` for end-to-end specs. The HTTP suite uses Nest’s
testing module and Supertest.

| Command              | Purpose                                      |
| -------------------- | -------------------------------------------- |
| `pnpm test:unit`     | Run the unit suite                           |
| `pnpm test:e2e`      | Run the HTTP suite                           |
| `pnpm test:watch`    | Rerun tests as files change                  |
| `pnpm test:cov`      | Generate coverage in `.generated/coverage/`  |
| `pnpm test:mutation` | Check which source mutations the tests catch |
| `pnpm typecheck`     | Check application and test types             |
| `pnpm lint`          | Check ESLint rules                           |
| `pnpm format`        | Check Prettier formatting                    |

Stryker tests code evaluated during startup and type-checks each mutation before
running Vitest. The console's `# errors` column counts mutations that cause
compile-time or runtime errors. Stryker excludes those mutations from the
mutation score. The HTML and JSON reports in `.generated/mutation/` show each
mutation's status and diagnostic.

Keep custom errors, interfaces, type aliases, and constants in the owning
module's `{module}.errors.ts`, `{module}.interfaces.ts`, `{module}.types.ts`,
and `{module}.constants.ts` files, respectively.

Use the `#server/` alias without a file extension for local TypeScript imports.
For example, `#server/app.module` resolves to `src/app.module.ts` in TypeScript
and Vitest and to `dist/app.module.js` when Node.js runs the build.

`AppModule` registers `ConfigModule.forRoot()` from `@nestjs/config` with a
startup validator. Feature modules can import `ConfigModule` and inject
`ConfigService<StartupEnvironment>` to access validated settings by their
environment variable names.

The standalone server and the combined Nyte image share the bootstrap in
`src/bootstrap.ts`. The combined launcher supplies an Express setup callback
to serve the browser build on the same origin.

## Health checks

The server exposes a liveness endpoint:

```http
GET /health/live
```

Successful response:

```json
{
  "status": "ok"
}
```

This endpoint verifies that the HTTP application is responding.
It does not verify database, storage, or plugin readiness.

A separate readiness endpoint will be introduced when those
dependencies are implemented.
