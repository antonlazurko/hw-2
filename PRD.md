# PRD: mediateka-api

## Product

A REST API where one person keeps a personal list of books, movies, series and games: what they plan to read, watch or play, what they are on now, and what they have finished, with a rating.

**Users.** Each account belongs to one person who keeps their own list. Users never see each other's items. There are no roles, admins or shared lists. _(Confirmed by the product owner.)_

## Features

- **Accounts:**
  - Register with email and password; registering also logs you in.
  - Log in, log out, and see the current user.
  - Sessions use a cookie.
- **Media items:** create, view, edit and delete your own items. Each item has these fields:
  - title;
  - type: book, movie, series or game;
  - status: planned, in progress or completed;
  - rating;
  - completion date.
- **List:** your items, newest first or by rating, with pagination and optional status and type filters.

## Business rules

### Confirmed by the product owner

1. A rating is a whole number from 1 to 5.
   _Code:_ [src/media/media.schema.ts:9](src/media/media.schema.ts#L9), [src/media/media.schema.ts:17](src/media/media.schema.ts#L17), [src/media/media.schema.ts:25](src/media/media.schema.ts#L25)
2. Only completed items can have a rating.
   _Code:_ [src/media/completion-rule.ts:22-32](src/media/completion-rule.ts#L22-L32)
3. Each user sees and changes only their own items.
   _Code:_ [src/media/media.router.ts:14](src/media/media.router.ts#L14), [src/media/media.service.ts:62](src/media/media.service.ts#L62), [src/media/media.service.ts:84](src/media/media.service.ts#L84), [src/media/media.service.ts:120](src/media/media.service.ts#L120), [src/media/media.service.ts:137](src/media/media.service.ts#L137)

#### List

19. The list can be filtered by one type at a time (`book`, `movie`, `series` or `game`), together with the status filter.
    _Code:_ [src/media/media.schema.ts:4](src/media/media.schema.ts#L4), [src/media/media.schema.ts:34-35](src/media/media.schema.ts#L34-L35), [src/media/media.service.ts:62](src/media/media.service.ts#L62)
20. The list is ordered by `sort`: `newest` (the default), `rating_desc` or `rating_asc`.
    _Code:_ [src/media/media.schema.ts:11](src/media/media.schema.ts#L11), [src/media/media.schema.ts:36](src/media/media.schema.ts#L36), [src/media/media.service.ts:36-40](src/media/media.service.ts#L36-L40), [src/media/media.service.ts:67](src/media/media.service.ts#L67)
21. When the list is sorted by rating, items without a rating come after every rated item in both directions. Items with the same rating, and items without one, are newest first.
    _Code:_ [src/media/media.service.ts:30-40](src/media/media.service.ts#L30-L40)

### Current behaviour (from the code, not yet confirmed)

#### Items

4. A new item is `planned` unless another status is given.
   _Code:_ [src/media/media.schema.ts:16](src/media/media.schema.ts#L16), [src/media/completion-rule.ts:20](src/media/completion-rule.ts#L20)
5. Changing an item to `completed` sets the completion date to the server's current time.
   _Code:_ [src/media/completion-rule.ts:43](src/media/completion-rule.ts#L43), [src/media/media.service.ts:97-98](src/media/media.service.ts#L97-L98), [src/media/media.service.ts:117](src/media/media.service.ts#L117)
6. An item that stays `completed` keeps its completion date. Its rating can be changed.
   _Code:_ [src/media/completion-rule.ts:35-41](src/media/completion-rule.ts#L35-L41)
7. Changing an item from `completed` to any other status clears both its rating and its completion date.
   _Code:_ [src/media/completion-rule.ts:22-32](src/media/completion-rule.ts#L22-L32)
8. Any status can change to any other status.
   _Code:_ [src/media/completion-rule.ts:15-44](src/media/completion-rule.ts#L15-L44) (no transition check), [src/media/media.schema.ts:24](src/media/media.schema.ts#L24)
9. A title is trimmed and must be 1–100 characters long. Titles do not have to be unique.
   _Code:_ [src/media/media.schema.ts:7](src/media/media.schema.ts#L7), [prisma/schema.prisma:44](prisma/schema.prisma#L44) (no unique constraint)

#### Ownership

10. Another user's item looks the same as one that does not exist (404).
    _Code:_ [src/media/media.service.ts:83-89](src/media/media.service.ts#L83-L89), [src/media/media.service.ts:119-130](src/media/media.service.ts#L119-L130), [src/media/media.service.ts:136-141](src/media/media.service.ts#L136-L141)

#### List

11. A page holds 20 items by default and at most 100.
    _Code:_ [src/media/media.schema.ts:38](src/media/media.schema.ts#L38)
12. A page past the end returns an empty list.
    _Code:_ [src/media/media.schema.ts:37](src/media/media.schema.ts#L37) (no upper bound), [src/media/media.service.ts:68-69](src/media/media.service.ts#L68-L69)
13. Unknown fields in a request body are rejected; unknown query parameters are ignored.
    _Code:_ body [src/media/media.schema.ts:13](src/media/media.schema.ts#L13), [src/media/media.schema.ts:21](src/media/media.schema.ts#L21), [src/auth/auth.schema.ts:5](src/auth/auth.schema.ts#L5), [src/auth/auth.schema.ts:10](src/auth/auth.schema.ts#L10), [src/middleware/error-handler.ts:13-23](src/middleware/error-handler.ts#L13-L23), query [src/media/media.schema.ts:33](src/media/media.schema.ts#L33)

#### Accounts and sessions

14. Emails are case-insensitive: they are stored lowercased and are unique.
    _Code:_ [src/auth/auth.schema.ts:3](src/auth/auth.schema.ts#L3), [prisma/schema.prisma:26](prisma/schema.prisma#L26), [src/auth/auth.service.ts:47-53](src/auth/auth.service.ts#L47-L53)
15. A password has at least 8 characters.
    _Code:_ [src/auth/auth.schema.ts:7](src/auth/auth.schema.ts#L7)
16. A failed login gives the same answer whether the email exists or not.
    _Code:_ [src/auth/auth.service.ts:11-14](src/auth/auth.service.ts#L11-L14), [src/auth/auth.service.ts:59-68](src/auth/auth.service.ts#L59-L68)
17. A session lasts 7 days from login and is not extended.
    _Code:_ [src/auth/auth.service.ts:9](src/auth/auth.service.ts#L9), [src/auth/auth.service.ts:32](src/auth/auth.service.ts#L32), [src/auth/auth.service.ts:91-94](src/auth/auth.service.ts#L91-L94) (expiry check, no extension), [src/middleware/authenticate.ts:27](src/middleware/authenticate.ts#L27)
18. A user can have any number of sessions. Logout ends only the current one.
    _Code:_ [src/auth/auth.service.ts:26-36](src/auth/auth.service.ts#L26-L36) (new session per login), [src/auth/auth.service.ts:73-75](src/auth/auth.service.ts#L73-L75), [src/auth/auth.controller.ts:29-36](src/auth/auth.controller.ts#L29-L36)

## Open questions

The product owner has not answered these yet. Until they do, keep the current behaviour and ask before changing it.

### Rating and completion

1. Can an item be completed without a rating?
2. Can the rating be removed from a completed item while it stays completed?
3. Can the client set the completion date, for example to record something finished in the past?
4. Should some status changes be blocked? Should leaving `completed` keep the rating and completion date instead of clearing them?
5. Are more statuses needed, such as dropped or on hold?

### Items

6. Should duplicate titles be blocked, and if so, per type?
7. Can an item's type be changed after it is created?
8. Is 1–100 characters the right limit for a title?

### List

9. Does the list need search by title, or sort orders other than newest and rating?
10. Should unknown query parameters be rejected the way unknown body fields are? Should a page past the end be an error?

### Accounts

11. Are password change, password reset, "log out everywhere" or account deletion needed?

### Roadmap

12. What is the next feature to build?
