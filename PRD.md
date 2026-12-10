# PRD: mediateka-api

## Product

A personal media tracker: each signed-in user keeps a private list of books, movies, series and games they plan to consume, are consuming, or have finished, with a rating and a short review. Mediateka is a REST API only; a separate frontend (not in this repo) is its client and is expected to handle UX concerns such as pagination bounds.

Users: individuals tracking their own media. Every item belongs to exactly one user and is invisible to everyone else.

Status of this document: rules marked **Implemented** match the current code; rules marked **Planned** were agreed with the product owner and are not built yet.

## Features

1. **Account and sessions**: register, log in, log out, current user (**Implemented**); log out everywhere, change password, delete account (**Planned**).
2. **Media items**: create, read, update, delete one item (**Implemented**); new fields `creator`, `releaseYear`, `review` (**Planned**).
3. **List**: paginated list filtered by status (**Implemented**); filters by type, title search, release year, and sorting (**Planned**).
4. **Soft delete**: deleted items can be listed and restored (**Planned**; today `DELETE` removes the row).

## Business rules

### Accounts and sessions

- Email is required, valid, lowercased (**Implemented**) and trimmed (**Planned**). One account per email; a taken email returns `409`.
- Password: at least 8 characters (**Implemented**), at most 72 bytes, the bcrypt limit (**Planned**).
- Login with a wrong email or password returns the same `401` for both, in the same time.
- Sessions last 7 days. A user may be signed in on several devices at once; each login adds a session.
- `POST /auth/logout` ends the current session and always returns `204`.
- **Planned** `POST /auth/logout-all` (signed in): deletes all of the user's sessions, including the current one; `204`.
- **Planned** `PATCH /auth/password` with `{ currentPassword, newPassword }`: wrong current password → `401`; the new password follows the registration rules; all other sessions are deleted, the current one stays; `204`.
- **Planned** `DELETE /auth/me` with `{ password }`: wrong password → `401`; deletes the user with all their items (including soft-deleted ones) and sessions permanently, clears the cookie; `204`.

### Media item fields

- `title`: required, trimmed, 1–100 characters.
- `type`: `book | movie | series | game`.
- `status`: `planned | in_progress | completed`, default `planned`.
- **Planned** `creator` (author, director, studio): optional, trimmed, 1–100 characters.
- **Planned** `releaseYear`: required integer from 1000 to the current year.
- **Planned** `review`: optional, trimmed, at most 500 characters, allowed in any status. `null` or an empty string (after trimming) means no review and clears an existing one.
- Responses never include `userId`.

### Status, rating and completion date

- Every status transition is allowed, including skipping `in_progress` (`planned → completed`) and going back (`completed → planned`, `completed → in_progress`, `in_progress → planned`).
- `rating` is an integer 1–5 and may be set or changed only on a `completed` item; sending it otherwise returns `400` on `rating` (**Implemented**).
- **Planned** A `completed` item must have a rating: creating or moving an item into `completed` without a `rating` returns `400`, unless the item already has a rating from an earlier completion, which is then kept: sending a `rating` with that transition returns `400`. Once the item is `completed`, a later `PATCH` may change the rating. `rating: null` is rejected.
- **Planned** Leaving `completed` keeps the rating, and responses keep returning it. (Today leaving `completed` clears the rating.)
- Leaving `completed` clears `completedAt` (**Implemented**).
- Entering `completed` sets `completedAt` to now (**Implemented**). **Planned** The client may send its own `completedAt` with that transition instead:
  - a future date returns `400`;
  - a date before the item's `createdAt` is allowed;
  - `completedAt` sent with any status other than `completed` returns `400`;
  - `completedAt` cannot be changed on an item that is already `completed` (`400`).
- An item that stays `completed` keeps its original `completedAt` (**Implemented**).

### Uniqueness

- **Planned** Per user, `title + type + releaseYear` is unique among non-deleted items; a duplicate on create, update or restore returns `409`. Comparison is exact: case and inner spaces matter (`Dune` and `dune` are different), while leading and trailing spaces are trimmed away before comparing. The same title with another type or year is allowed.

### List

- Only the user's own, non-deleted items. Response `{ items, page, perPage, totalItems, totalPages }`; `page` ≥ 1, `perPage` 1–100, default 20 (**Implemented**).
- A page beyond `totalPages` returns `200` with empty `items` (**Implemented**).
- Unknown query parameters are ignored (**Implemented**).
- Filter by `status` (**Implemented**).
- **Planned** Filter by `type`.
- **Planned** `search`: case-insensitive substring match on title, for Cyrillic as well as Latin.
- **Planned** Release year: `year` (exact), or `yearFrom` / `yearTo` (inclusive, combinable into a range). `year` together with `yearFrom` or `yearTo` returns `400`.
- **Planned** `sort=rating|title|createdAt`, `order=asc|desc`. Default stays newest first (`createdAt desc, id desc`). Items without a rating go last when sorting by rating.

### Ownership and deletion

- Another user's item, or a missing one, returns `404`, never `403` (**Implemented**).
- **Planned** Soft delete: `DELETE /media/:id` sets `deletedAt` and returns `204`. A deleted item behaves as missing (`404`) on `GET`, `PATCH` and `DELETE /media/:id` and is excluded from the list and its counts.
- **Planned** `GET /media/deleted`: the user's deleted items, same pagination, most recently deleted first, with no filters or sorting options.
- **Planned** `POST /media/:id/restore`: restores a deleted item and returns it with `200`; `404` if the item is not deleted or does not exist; `409` if an active duplicate exists.
- There is no endpoint to purge one item permanently; only account deletion removes data for good.

### Demo data

- **Planned** The seed gives every item a `creator` and a `releaseYear`; `dev.db` is rebuilt with `npm run db:reset` after the migration.

## Open questions

1. Overall scope and the order of work: the product owner does not know yet whether more features will follow.
2. Tests: not needed for now; the product owner has not decided when to add them.
