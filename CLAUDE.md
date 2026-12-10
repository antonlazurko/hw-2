# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

`mediateka-api`: a REST API (no frontend) for a per-user list of books, movies, series and games. Node.js 24, Express 5, Prisma 7 with SQLite (via `better-sqlite3` driver adapter), Zod 4, pino. Learning project; all data is fictional.

## Commands

```sh
npm run setup         # create .env from .env.example (if missing), npm install, prisma generate
npm run db:reset      # wipe dev.db, apply migrations, run prisma/seed.ts (demo@example.com / password123)
npm run dev           # node --watch --env-file=.env src/server.ts (port from PORT, default 3000)
npm run lint          # ESLint with type-checked typescript-eslint rules
npm run typecheck     # tsc (noEmit)
npm run format        # prettier --write .   (format:check to verify)
```

Tests: Vitest + supertest are configured but there is no `test` script and no test files yet. Run with `npx vitest run` (single file: `npx vitest run path/to/file.test.ts`, single test: add `-t "name"`). `vitest.global-setup.ts` deletes `test.db` and runs `prisma migrate deploy` against it before the run; `DATABASE_URL` is overridden to `file:./test.db` and files run serially (`fileParallelism: false`) because they share that DB. Tests should import `app` from `src/app.ts` (not `server.ts`, which calls `listen`).

After changing `prisma/schema.prisma`, create a migration with `npx prisma migrate dev --name <name>` (regenerates the client too). The Prisma client is generated into `generated/prisma/` (gitignored) and imported from there, e.g. `../../generated/prisma/client.ts` and `.../enums.ts` — not from `@prisma/client`.

## TypeScript / module conventions

- No build step: Node runs `.ts` files directly (type stripping). `tsconfig` has `erasableSyntaxOnly` and `verbatimModuleSyntax`, so no enums, namespaces or parameter properties, and type-only imports must use `import type`.
- ESM (`"type": "module"`); relative imports always include the `.ts` extension.
- Prettier: double quotes, semicolons, trailing commas, 80 cols.

## Architecture

`src/app.ts` builds the Express app (pino-http → `express.json()` → `cookie-parser` → routers → `notFound` → `errorHandler`); `src/server.ts` only listens. `src/config/env.ts` validates `process.env` with Zod at import time and exits on failure — import `env` from there rather than reading `process.env`.

Each feature (`src/auth`, `src/media`) is split into `*.router.ts` → `*.controller.ts` → `*.service.ts`, with Zod schemas in `*.schema.ts`:

- **Validation** (`middleware/validate.ts`): parsed `body` replaces `req.body`, but parsed `query` and `params` go to `res.locals.query` / `res.locals.params` (Express 5's `req.query` is read-only). Controllers read them from `res.locals`, typed via `Response<unknown, Locals>`.
- **Errors**: Express 5 forwards rejected promises, so handlers/middleware just `throw`. Throw `http-errors` (`createError(404, ...)`) for HTTP errors or a `ZodError` for field-level validation errors; `middleware/error-handler.ts` turns `ZodError` into `400 { message, errors: { field: [msgs] } }` (body-level problems keyed `body`) and hides messages of non-exposed errors.
- **Auth**: opaque random token in an httpOnly `session` cookie; only its SHA-256 hash is stored in the `Session` table (7-day TTL, expired sessions deleted on lookup). `authenticate` middleware puts the user in `res.locals.user`; get it with `getAuthUser(res)`. Login compares against a dummy bcrypt hash for unknown emails to keep timing constant.
- **Ownership scoping**: every media query filters by `userId` as well as `id` (`findFirst`/`deleteMany` with `{ id, userId }`), so other users' items return 404, never 403.
- **Completion rule** (`media/completion-rule.ts`, pure function used by both create and update): `rating` is allowed only when status is `completed` (otherwise a `ZodError` on `rating`); leaving `completed` clears `rating` and `completedAt`; entering `completed` sets `completedAt` to now; staying `completed` keeps the original `completedAt`.
- Responses use an explicit Prisma `select` (`mediaSelect`) so `userId` is never returned. List endpoint returns `{ items, page, perPage, totalItems, totalPages }`, ordered by `createdAt desc, id desc`.

## Claude Code settings

`.claude/settings.json` denies reading `.env` files (except `.env.example`) and asks before `git push`.
