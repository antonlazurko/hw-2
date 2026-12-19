# Spec: API documentation

ROADMAP task: "API documentation". Behaviour comes from `PRD.md` and the product owner's answers of 2026-12-19. Anything they have not decided is listed under [Open questions](#open-questions); ask before you pick an answer.

## Goal

A client of the API can read a complete description of the current API and run any request from the browser, with no curl.

## Done when

### Docs pages

- `GET /docs` serves a Swagger UI page for the API.
- `GET /docs/openapi.yaml` serves the OpenAPI description kept in `docs/openapi.yaml`.
- Both answer without a session, in every environment, `production` included.
- The page loads and works with no internet access: it requests nothing from other hosts.
- The page has the stock Swagger UI look: no custom theme or branding.
- The description does not list `/docs` or `/docs/openapi.yaml`.

### Trying requests from the page

- "Try it out" works for every endpoint.
- Running `POST /auth/login` or `POST /auth/register` from the page logs the browser in: protected endpoints run from the page then succeed. Running `POST /auth/logout` logs it out.
- Protected endpoints (`GET /auth/me` and every `/media` endpoint) carry a security scheme: the `session` cookie.
- The page has no field for typing a token by hand.
- The description's introduction explains the flow: log in with `POST /auth/login` first, then try `/media`.

### Content of the description

- It is in English.
- It describes what the API does now, the PRD rules marked "not yet confirmed" included, with no label saying they are unconfirmed.
- Each endpoint lists exactly these responses:

  | Endpoint              | Session | Success                   | Errors        |
  | --------------------- | ------- | ------------------------- | ------------- |
  | `POST /auth/register` | no      | 201 user, sets the cookie | 400, 409      |
  | `POST /auth/login`    | no      | 200 user, sets the cookie | 400, 401      |
  | `POST /auth/logout`   | no      | 204, clears the cookie    | none          |
  | `GET /auth/me`        | yes     | 200 user                  | 401           |
  | `GET /media`          | yes     | 200 page of items         | 400, 401      |
  | `POST /media`         | yes     | 201 item                  | 400, 401      |
  | `GET /media/{id}`     | yes     | 200 item                  | 400, 401, 404 |
  | `PATCH /media/{id}`   | yes     | 200 item                  | 400, 401, 404 |
  | `DELETE /media/{id}`  | yes     | 204                       | 400, 401, 404 |

- Every input is described with its limits:
  - register: `email`, `password` of at least 8 characters;
  - login: `email`, non-empty `password`;
  - create: `title` (trimmed, 1–100 characters), `type`, `status` (default `planned`), optional `rating` (whole number 1–5);
  - update: the same fields, all optional, at least one required;
  - list query: optional `status`, `page` ≥ 1 (default 1), `perPage` 1–100 (default 20);
  - path `id`: whole number from 1 to 2147483647.
- Every response body is described:
  - user: `id`, `email`;
  - item: `id`, `title`, `type`, `status`, `rating` (1–5 or `null`), `completedAt` (date-time or `null`), `createdAt`, `updatedAt`. The server sets `id`, `completedAt`, `createdAt` and `updatedAt`; they are marked read-only;
  - page: `items`, `page`, `perPage`, `totalItems`, `totalPages`.
- Errors use two shared shapes:
  - error: `{ message }`;
  - validation error (400): `{ message, errors: { <field>: [<message>, ...] } }`. The key `body` holds problems with the body as a whole.
- The contract of an error is its status code and the keys of `errors`. Message texts appear only in examples.
- The business rules sit beside the fields and endpoints they govern: PRD rules 1–18, worded as in the PRD.

### Examples

- The login example uses the demo user `demo@example.com` / `password123`, with one sentence saying this user exists only after `npm run db:reset` and never in production.
- Item examples show a `planned` item with no rating, and a `completed` item with a rating and `completedAt`.

### Keeping the description in sync

- `CLAUDE.md` says: when you change an endpoint, its inputs, its responses or its status codes, update `docs/openapi.yaml` in the same commit.
- A description that is not valid OpenAPI (bad syntax or a broken `$ref`) fails the checks that `CLAUDE.md` says to run after every change.

### README

- `README.md` has an "API documentation" section linking `http://localhost:3000/docs` and `http://localhost:3000/docs/openapi.yaml`.

## Edge cases

Each is described in the docs as the API behaves now.

- `POST /auth/logout` with no cookie, or with an expired one, still answers 204 and clears the cookie.
- A `/media` request without a valid session answers 401, even when its query, path or body is also invalid.
- Another user's item answers 404, the same as an item that does not exist.
- A page past the end of the list answers 200 with empty `items`.
- Unknown query parameters are ignored. Unknown body fields answer 400, one entry per field in `errors`.
- `PATCH` with an empty body answers 400 under the `body` key.
- A `rating` for an item that is not `completed` after the change answers 400 on `rating`, including a `PATCH` that moves an item out of `completed` and sends a rating.
- `rating: null` answers 400: a completed item cannot lose its rating while it stays completed.
- A `PATCH` of an item that stays `completed` keeps its `completedAt`.
- A login with an unknown email and one with a wrong password give the same 401.
- An email in mixed case logs in to the same account and is returned lowercased.
- `/docs` and `/docs/openapi.yaml` answer the same with or without a session.

## Out of scope

- Tests that compare real responses with the description (contract tests). A separate ROADMAP task if needed.
- Planned features (filter by type, sort by rating) and any answer to the PRD's open questions: they enter the description with the code that brings them.
- A custom theme or branding for the page.
- The 500 response and the 404 "Route not found" for unknown paths: not described.

## Open questions

1. A malformed JSON body with `Content-Type: application/json` answers 400 on any endpoint, `POST /auth/logout` and GET requests included. Should the description list this 400 on every endpoint, or only on endpoints that take a body?
2. What version does the description give the API: the `package.json` version (`1.0.0`), or another scheme?
