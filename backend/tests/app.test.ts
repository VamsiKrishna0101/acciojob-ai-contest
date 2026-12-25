import request from "supertest";
import { expect, it } from "vitest";
import { createApp } from "../src/app.js";

const app = createApp();

it("answers the health check", async () => {
  await request(app).get("/health").expect(200, { status: "ok" });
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
