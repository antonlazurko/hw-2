import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app.ts";

// Every request here has no session cookie: the docs need no login.
describe("GET /docs", () => {
  it.each(["/docs", "/docs/"])(
    "serves the Swagger UI page at %s",
    async (url) => {
      const res = await request(app).get(url);

      expect(res.status).toBe(200);
      expect(res.headers["content-type"]).toMatch(/text\/html/);
      expect(res.text).toContain('url: "/docs/openapi.yaml"');
    },
  );

  it("hides the Authorize button and its dialog", async () => {
    const res = await request(app).get("/docs");

    expect(res.text).toContain("authorizeBtn: () => () => null");
    expect(res.text).toContain("authorizationPopup: () => () => null");
  });

  it("links only local assets", async () => {
    const res = await request(app).get("/docs");

    expect(res.text).not.toMatch(/https?:\/\//);
  });

  it("serves the Swagger UI assets", async () => {
    const res = await request(app).get("/docs/assets/swagger-ui-bundle.js");

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/javascript/);
  });
});

describe("GET /docs/openapi.yaml", () => {
  it("serves the OpenAPI description", async () => {
    const res = await request(app).get("/docs/openapi.yaml");

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/yaml/);
    expect(res.text).toMatch(/^openapi: 3\.1\.0$/m);
  });
});
