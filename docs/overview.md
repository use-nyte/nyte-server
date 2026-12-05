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
For a standalone server container, set `NYTE_DATA_DIR` to the absolute path of
a persistent volume mount.

To supply settings from a file, let Node.js load it before startup with
`node --env-file=.env dist/main.js`.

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

Stryker type-checks each mutation before running Vitest. The console's `# errors`
column counts mutations that cause compile-time or runtime errors. Stryker
excludes those mutations from the mutation score. The HTML report at
`.generated/mutation/index.html` shows each mutation's status and diagnostic.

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
