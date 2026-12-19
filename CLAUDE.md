# mediateka-api

REST API for a personal media list (books, movies, series, games). Express 5, Prisma 7 on SQLite, Zod 4, TypeScript run directly by Node 24 with no build step.

## Language

Talk to the user in Ukrainian. Write everything in the repo in English: code, comments, specs, docs, file names and commit messages.

## Docs

- `PRD.md`: what the product is for, its business rules, and the open product questions. Read it before you change behaviour: statuses, ratings, completion dates, validation limits, listing, or accounts. If a task touches an open question, ask the user instead of picking an answer.
- `ROADMAP.md`: planned tasks in priority order. Read it when you pick the next task or plan new work.
- `specs/`: one spec per feature, named after the feature. Read the feature's spec before you plan or change it.
- `docs/openapi.yaml`: the API description served at `/docs`. When you change an endpoint, its inputs, its responses or its status codes, update it in the same commit.

## Reuse before you write

Each feature in `src/<feature>/` is split into router → controller → service, with a `*.schema.ts` file beside them. Put new code in that shape and reuse these pieces:

- **Request validation:** `validate({ body, query, params })` in `src/middleware/validate.ts`.
  - The parsed body replaces `req.body`.
  - Parsed query and params go to `res.locals.query` and `res.locals.params`. Type them with `Response<unknown, { query: ... }>` (see `src/media/media.controller.ts`).
- **Current user:** add the `authenticate` middleware to the router, then call `getAuthUser(res)`.
- **Session cookie:** `readSessionToken`, `setSessionCookie` and `clearSessionCookie` in `src/middleware/authenticate.ts`.
- **Storing tokens:** `hashToken` in `src/helpers/hash-token.ts`. Only the SHA-256 hash goes to the DB.
- **Errors:**
  - Throw `createError(status, message)` from `http-errors`. Express 5 forwards both sync and async throws.
  - A field-level 400 is a thrown `ZodError` with a `path`.
  - `errorHandler` turns errors into `{ message, errors: { field: [...] } }`.
- **Status, rating and completedAt:** go through `applyCompletionRule` in `src/media/completion-rule.ts` for both create and update.
- **Media responses:** use `mediaSelect` in `src/media/media.service.ts`, which leaves out `userId`.
- **Schemas** in `src/media/media.schema.ts`:
  - `mediaTypeSchema`, `mediaStatusSchema` and `ratingSchema`;
  - the private `titleSchema`;
  - `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema` and `mediaIdParamsSchema`.
- **Auth schemas** in `src/auth/auth.schema.ts`: `registerSchema` and `loginSchema`, built on a lowercased email.
- **Enums:** build them from Prisma's (`z.enum(MediaStatus)` from `generated/prisma/enums.ts`) so the schema follows `prisma/schema.prisma`.
- **Env vars:** add them to `envSchema` in `src/config/env.ts` and read them from `env`.

## Checks

Run all four after every change. Each one only reads files and passes on a clean checkout:

```sh
npm run typecheck
npm run lint
npm run format:check
npm run lint:openapi
```

## Git

Work and commit directly on `main`, with no feature branches.

## Gotchas

- **Imports:**
  - Relative imports end in `.ts`.
  - Code is limited to erasable TypeScript: no `enum`, `namespace` or constructor parameter properties. Node strips the types at runtime.
- **Prisma client:** it is generated into `generated/prisma/`, which is gitignored. Import it from `generated/prisma/client.ts`. After you edit `prisma/schema.prisma`, regenerate it with `npx prisma generate`.
- **Ownership:** scope every media query by `userId` (`where: { id, userId }`). Another user's item answers 404, the same as a missing one.
- **Schema strictness:**
  - Body schemas are `z.strictObject`, so unknown keys get a 400.
  - Query schemas are `z.object`, so unknown params are ignored.
  - Keep that split unless `PRD.md` says otherwise.
- **`npm run db:reset`:** it wipes `dev.db` and reseeds it. The demo login is `demo@example.com` / `password123`.
- **`cookies.txt`:** written by the README curl examples, and it holds a live session. Leave it out of commits.
