# Spec: filter the media list by type

ROADMAP task: "filter the media list by type". Behaviour comes from `PRD.md` and the product owner's answers of 2026-12-19. Anything they have not decided goes under "Open questions": ask before you pick an answer.

## Goal

A user can narrow their list to one type of media (only books, only games) so they see what they plan, follow or finished in that medium alone. Clients that do not ask for it see the list exactly as before.

## Done when

### No filter

- `GET /media` without `type` lists items of every type, as it does now. Its responses do not change.

### Filtering by type

- The client can ask `GET /media` for one type at a time with the query parameter `type`: `book`, `movie`, `series` or `game`.
- The list then holds only the user's items of that type, and every one of them.

### Combining with the rest of the list

- The type filter works together with the `status` filter, `sort`, `page` and `perPage`. They behave as they do now; the list holds only items that match both filters.
- `totalItems` and `totalPages` count only the items that match the filters.
- The response has the same shape as now: `items`, `page`, `perPage`, `totalItems`, `totalPages`. Each item has the same fields.

### Invalid input

`type` is validated the way `status` is today. Each of these answers 400 under `errors.type`:

- a value other than `book`, `movie`, `series` or `game`, for example `podcast`;
- a value in another case, for example `Book`;
- an empty value: `type=`;
- `type` sent more than once, even with the same value: `type=book&type=game`, `type=book&type=book`.

Unknown query parameters are still ignored (PRD rule 13).

### Docs

- The description at `/docs` lists the `type` filter on `GET /media`: its accepted values, that it takes one value, and the 400 for an invalid or repeated value.

## Edge cases

- A type the user has no items of answers 200 with empty `items` and `totalItems` 0 (PRD rule 12).
- A page past the end of the filtered list answers 200 with empty `items` (PRD rule 12).
- An item whose type was changed shows up under its new type only.
- Another user's items never appear, whatever the filter (PRD rule 3).

## Out of scope

- Several types in one request.
- Search by title and any other filter.
- Counts of items per type.
- Any change to the shape of the list response or of an item.
- Whether an item's type can be changed after it is created (PRD open question 7). Today it can, and this task keeps that.

## Open questions

None.
