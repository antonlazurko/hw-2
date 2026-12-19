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
- **List:** your items, newest first, with pagination and an optional status filter.

## Business rules

### Confirmed by the product owner

1. A rating is a whole number from 1 to 5.
2. Only completed items can have a rating.
3. Each user sees and changes only their own items.

### Current behaviour (from the code, not yet confirmed)

#### Items

4. A new item is `planned` unless another status is given.
5. Changing an item to `completed` sets the completion date to the server's current time.
6. An item that stays `completed` keeps its completion date. Its rating can be changed.
7. Changing an item from `completed` to any other status clears both its rating and its completion date.
8. Any status can change to any other status.
9. A title is trimmed and must be 1–100 characters long. Titles do not have to be unique.

#### Ownership

10. Another user's item looks the same as one that does not exist (404).

#### List

11. A page holds 20 items by default and at most 100.
12. A page past the end returns an empty list.
13. Unknown fields in a request body are rejected; unknown query parameters are ignored.

#### Accounts and sessions

14. Emails are case-insensitive: they are stored lowercased and are unique.
15. A password has at least 8 characters.
16. A failed login gives the same answer whether the email exists or not.
17. A session lasts 7 days from login and is not extended.
18. A user can have any number of sessions. Logout ends only the current one.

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

9. Does the list need filtering by type, search by title, or other sort orders?
10. Should unknown query parameters be rejected the way unknown body fields are? Should a page past the end be an error?

### Accounts

11. Are password change, password reset, "log out everywhere" or account deletion needed?

### Roadmap

12. What is the next feature to build?
