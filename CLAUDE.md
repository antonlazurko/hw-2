# CLAUDE.md

`mediateka-api`: a REST API (no frontend) where each user keeps a list of books, movies, series and games. Node.js 24, Express 5, Prisma 7 on SQLite (`better-sqlite3` adapter), Zod 4, pino. Learning project; all data is fictional.

## Docs

- `PRD.md`: product scope, business rules and open questions. Read it before changing any endpoint, validation rule or the Prisma schema, and whenever the code and a rule seem to disagree. The PRD is the target; parts of it are not implemented yet (each section says which).
- `ROADMAP.md`: planned tasks in priority order. Read it when picking the next task or when asked what is planned.

## Checks

Run all of these before calling a change done:

```sh
npm run lint          # ESLint, type-checked rules
npm run typecheck     # tsc, noEmit
npm run format:check  # Prettier; also checks Markdown and JSON
```

- `format:check` currently fails on `.claude/settings.json` (formatting only). Leave that file alone unless asked; judge your own change by whether it adds new warnings.
- Smoke test: `npm run dev` (reads `.env`, port from `PORT`, default 3000). `GET /nope` must answer `404 {"message":"Route not found"}` and `GET /media` without a cookie `401`. Stop the server you started by its PID.
- There are no tests and no `test` script; tests are out of scope for now. If you add some: import `app` from `src/app.ts` (`server.ts` calls `listen`), and know that `vitest.global-setup.ts` deletes and re-migrates `test.db` on every run.

## Database

- `npm run db:reset` wipes `dev.db`, re-applies migrations and seeds `demo@example.com` / `password123`. `prisma/seed.ts` is not idempotent: it only runs on an empty DB.
- After editing `prisma/schema.prisma`, create a migration with `npx prisma migrate dev --name <name>`; it also regenerates the client.
- Import the Prisma client and enums from `generated/prisma/` (`../../generated/prisma/client.ts`, `.../enums.ts`), never from `@prisma/client`.
- Uniqueness that ignores soft-deleted rows (see `PRD.md`) needs a partial unique index (`... WHERE "deletedAt" IS NULL`) written by hand into the migration SQL; Prisma's `@@unique` cannot express it. Map Prisma `P2002` to `409`, as `src/auth/auth.service.ts` does.

## Reuse before you write

Helpers:

- `validate({ body, query, params })` (`src/middleware/validate.ts`): parsed `body` replaces `req.body`; parsed `query` and `params` land in `res.locals.query` / `res.locals.params`, because Express 5's `req.query` is read-only. Type controllers as `Response<unknown, { query: ... }>` like `src/media/media.controller.ts`.
- `authenticate` + `getAuthUser(res)` (`src/middleware/authenticate.ts`): the only way to get the current user. Session cookie helpers live in the same file: `readSessionToken`, `setSessionCookie`, `clearSessionCookie`.
- `hashToken` (`src/helpers/hash-token.ts`): SHA-256 of a session token; the DB stores only hashes.
- `prisma` (`src/db/prisma.ts`), `logger` (`src/logger.ts`), `env` (`src/config/env.ts`): import `env` instead of reading `process.env`.
- `applyCompletionRule` (`src/media/completion-rule.ts`): the single place for status / `rating` / `completedAt` logic, used by both create and update. Extend it rather than adding status logic to the service.
- `mediaSelect` (`src/media/media.service.ts`): every media query selects through it so `userId` never leaks. It is module-private; export it before reusing it elsewhere.
- `errorHandler` (`src/middleware/error-handler.ts`): throw, never call `next(err)`.
  - `throw createError(status, msg)` (`http-errors`) for HTTP errors.
  - `throw new ZodError([{ code: "custom", path: ["field"], message }])` for a field-level `400 { message, errors: { field: [...] } }`; an empty path files the message under `errors.body`.

Schemas (Zod 4):

- `src/auth/auth.schema.ts`: `registerSchema`, `loginSchema` (strict objects; email lowercased).
- `src/media/media.schema.ts`: `mediaTypeSchema` and `mediaStatusSchema` (built from the Prisma enums), `ratingSchema` (int 1–5), `createMediaSchema`, `updateMediaSchema` (at least one field), `listMediaQuerySchema` (coerced `page`, `perPage` ≤ 100), `mediaIdParamsSchema`.
- `src/config/env.ts`: `DATABASE_URL`, `PORT`, `NODE_ENV`.

Body schemas are `z.strictObject` (unknown keys → 400); query schemas are plain `z.object` (unknown params are ignored, by product decision).

## Pitfalls

- Layering: `*.router.ts` → `*.controller.ts` → `*.service.ts`, schemas in `*.schema.ts`. HTTP concerns (status codes, cookies) stay in controllers; Prisma stays in services.
- Ownership: filter every media query by `userId` as well as `id` (`findFirst` / `update` / `deleteMany` with `{ id, userId }`), so another user's item is a `404`, never a `403`.
- Any `HttpError` with status 400 gets `errors.body` added by the error handler, which assumes it came from `express.json()`. For a field error, throw a `ZodError` instead.
- SQLite `LIKE` / Prisma `contains` is case-insensitive for ASCII only, but `PRD.md` requires case-insensitive search for Cyrillic too: search against a lowercased copy of the title (normalized in JS) instead of relying on `contains`.
- No build step: Node strips types. `tsconfig` sets `erasableSyntaxOnly` and `verbatimModuleSyntax`, so use string unions instead of `enum`, `import type` for types, and a `.ts` extension on every relative import.
- `.env` is unreadable for Claude (`.claude/settings.json` denies it); look at `.env.example` for the variables.
