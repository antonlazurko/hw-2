import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import express, { Router } from "express";

const PAGE_PATH = join(import.meta.dirname, "index.html");
const OPENAPI_PATH = join(import.meta.dirname, "../../docs/openapi.yaml");
// The Swagger UI files ship in the package, so the page needs no CDN.
const SWAGGER_UI_DIR = dirname(
  fileURLToPath(import.meta.resolve("swagger-ui-dist/package.json")),
);

export const docsRouter = Router();

docsRouter.get("/", (_req, res) => {
  res.sendFile(PAGE_PATH);
});

docsRouter.get("/openapi.yaml", (_req, res) => {
  res.sendFile(OPENAPI_PATH);
});

docsRouter.use("/assets", express.static(SWAGGER_UI_DIR, { index: false }));
