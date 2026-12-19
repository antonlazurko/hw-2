import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });

  describe("sorted by rating", () => {
    // Created in this order: A, B, C, D, E, F.
    beforeEach(async () => {
      const items = [
        { title: "A", status: "completed", rating: 5 },
        { title: "B", status: "completed", rating: 3 },
        { title: "C", status: "planned" },
        { title: "D", status: "completed", rating: 5 },
        { title: "E", status: "completed", rating: 1 },
        { title: "F", status: "in_progress" },
      ];
      for (const item of items) {
        await agent.post("/media").send({ ...item, type: "book" });
      }
    });

    const titles = (res: { body: unknown }) =>
      (res.body as { items: { title: string }[] }).items.map(
        (item) => item.title,
      );

    it("lists the highest rating first, unrated last, ties newest first", async () => {
      const res = await agent.get("/media?sort=rating_desc");

      expect(res.status).toBe(200);
      expect(titles(res)).toEqual(["D", "A", "B", "E", "F", "C"]);
    });

    it("lists the lowest rating first, unrated still last", async () => {
      const res = await agent.get("/media?sort=rating_asc");

      expect(titles(res)).toEqual(["E", "B", "D", "A", "F", "C"]);
    });

    it("gives the default order for sort=newest", async () => {
      const res = await agent.get("/media?sort=newest");

      expect(titles(res)).toEqual(["F", "E", "D", "C", "B", "A"]);
    });

    it("combines with the status filter and pages, keeping the totals", async () => {
      const res = await agent.get(
        "/media?status=completed&sort=rating_asc&page=2&perPage=3",
      );

      expect(titles(res)).toEqual(["A"]);
      expect(res.body).toMatchObject({
        page: 2,
        perPage: 3,
        totalItems: 4,
        totalPages: 2,
      });
    });

    it("rejects an unknown sort value", async () => {
      const res = await agent.get("/media?sort=title");

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.sort");
    });
  });

  describe("filtered by type", () => {
    // Created in this order: A, B, C, D.
    beforeEach(async () => {
      const items = [
        { title: "A", type: "book", status: "completed", rating: 2 },
        { title: "B", type: "movie", status: "completed", rating: 4 },
        { title: "C", type: "book", status: "planned" },
        { title: "D", type: "book", status: "completed", rating: 5 },
      ];
      for (const item of items) {
        await agent.post("/media").send(item);
      }
    });

    it("lists only items of the given type", async () => {
      const res = await agent.get("/media?type=book");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        items: [{ title: "D" }, { title: "C" }, { title: "A" }],
        totalItems: 3,
      });
    });

    it("combines with status, sort and pages, counting only matches", async () => {
      const res = await agent.get(
        "/media?type=book&status=completed&sort=rating_desc&page=2&perPage=1",
      );

      expect(res.body).toMatchObject({
        items: [{ title: "A" }],
        page: 2,
        perPage: 1,
        totalItems: 2,
        totalPages: 2,
      });
    });

    it("returns an empty list for a type with no items", async () => {
      const res = await agent.get("/media?type=game");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ items: [], totalItems: 0 });
    });

    it.each(["type=podcast", "type=Book", "type=", "type=book&type=book"])(
      "rejects %s",
      async (query) => {
        const res = await agent.get(`/media?${query}`);

        expect(res.status).toBe(400);
        expect(res.body).toHaveProperty("errors.type");
      },
    );
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("filters by type within the user's own items", async () => {
    await agent.post("/media").send({ title: "Celeste", type: "game" });

    const res = await agent.get("/media?type=game");

    expect(res.body).toMatchObject({
      items: [{ title: "Celeste" }],
      totalItems: 1,
    });
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
