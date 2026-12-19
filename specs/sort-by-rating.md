# Spec: sort the media list by rating

ROADMAP task: "sort the media list by rating". Behaviour comes from `PRD.md` and the product owner's answers of 2026-12-19. Anything they have not decided is under "Open questions": ask before you pick an answer.

## Goal

A user can see their list ordered by rating, highest or lowest first, so the best or the weakest things they have finished come to the top. Clients that do not ask for it see the list exactly as before.

## Done when

### Default order

- `GET /media` without a sort request lists items newest first, as it does now. Its responses do not change.

### Sorting by rating

- The client can ask `GET /media` to order the list by rating, in either direction: highest first or lowest first.
- Items without a rating stay in the list and always come after every rated item, in both directions.
- Items with the same rating are ordered newest first, in both directions. So are the items without a rating.
- The order is total: paging through the whole list returns every item exactly once.

### Combining with the rest of the list

- Sorting by rating works together with the `status` filter, `page` and `perPage`. They behave as they do now; only the order of items changes.
- `totalItems` and `totalPages` are the same as for the same request without sorting.
- The response has the same shape as now: `items`, `page`, `perPage`, `totalItems`, `totalPages`. Each item has the same fields.

### Invalid input

- A `sort` value other than `newest`, `rating_desc` or `rating_asc` answers 400 under `errors.sort`, like an invalid `status` or `page` today.
- Unknown query parameters are still ignored (PRD rule 13).

### Docs

- The description at `/docs` lists the new sort option on `GET /media`: its accepted values, the default order, where items without a rating go, how ties are ordered, and the 400 for an unknown value.

## Edge cases

- A list where no item has a rating, for example filtered to `planned`, comes back newest first in both directions.
- An empty list answers 200 with empty `items`.
- A page past the end answers 200 with empty `items` (PRD rule 12).
- An item that leaves `completed` loses its rating (PRD rule 7), so it moves to the group without a rating.
- A `completed` item with no rating sits with the items without a rating.
- A request with an invalid sort value and no valid session answers 401, as every `/media` request does now.

## Out of scope

- Sorting by any other field: title, completion date, or creation date oldest first.
- Sorting by several fields chosen by the client.
- Filtering by type: a separate ROADMAP task.
- Any change to the shape of the list response or of an item.
- Any change to the rating rules, including PRD open questions 1 and 2 (completing without a rating, removing a rating from a completed item).

## Decisions

Settled by the product owner on 2026-12-19, closing the spec's earlier open questions:

- The client asks for the order with one query parameter, `sort`:
  - `newest` (the default) lists newest first;
  - `rating_desc` lists the highest rating first;
  - `rating_asc` lists the lowest rating first.
- `sort=newest` can be sent explicitly and gives the default order.
- There is no separate direction parameter, so a direction cannot be missing or sent alone.
- Any other `sort` value answers 400 under `errors.sort`, case included: `RATING_DESC` is a 400.

## Open questions

None.
