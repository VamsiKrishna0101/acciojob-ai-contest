import request from "supertest";
import { expect, it } from "vitest";
import { createApp } from "../src/app.js";

const app = createApp();

it("is healthy only with a database", async () => {
  if (process.env.TEST_DATABASE_URL) await request(app).get("/health").expect(200, { status: "ok" });
  else await request(app).get("/health").expect(503, { status: "no database" });
});

it("returns JSON errors without internal details", async () => {
  const missing = await request(app).get("/nope").expect(404);
  expect(missing.body.error.code).toBe("NOT_FOUND");
  const malformed = await request(app)
    .post("/health")
    .set("Content-Type", "application/json")
    .send("{oops")
    .expect(400);
  expect(malformed.body.error.code).toBe("BAD_REQUEST");
});
