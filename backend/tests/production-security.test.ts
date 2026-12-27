
import {
  describe,
  expect,
  it,
} from "vitest";

import request from "supertest";

import app from "../src/app";

describe("Production security", () => {
  it("returns security headers", async () => {
    const response = await request(app)
      .get("/api/health");

    expect(response.status).toBe(200);

    expect(
      response.headers["x-content-type-options"]
    ).toBe("nosniff");

    expect(
      response.headers["x-frame-options"]
    ).toBeDefined();

    expect(
      response.headers["content-security-policy"]
    ).toBeDefined();
  });

  it("does not expose Express signature", async () => {
    const response = await request(app)
      .get("/api/health");

    expect(
      response.headers["x-powered-by"]
    ).toBeUndefined();
  });

  it("rejects simulator access without JWT", async () => {
    const response = await request(app)
      .post("/api/matches/demo/simulate");

    expect(response.status).toBe(401);
  });

  it("rejects invalid JWT", async () => {
    const response = await request(app)
      .post("/api/matches/demo/simulate")
      .set(
        "Authorization",
        "Bearer invalid-token"
      );

    expect(response.status).toBe(401);
  });

  it("rejects malformed authorization scheme", async () => {
    const response = await request(app)
      .post("/api/matches/demo/simulate")
      .set(
        "Authorization",
        "Basic invalid-token"
      );

    expect(response.status).toBe(401);
  });

  it("rejects oversized JSON requests", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "test@example.com",
        password: "x".repeat(20000),
      });

    expect(response.status).toBe(413);
  });

  it("rejects malformed JSON", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .set(
        "Content-Type",
        "application/json"
      )
      .send('{"email":');

    expect(response.status).toBe(400);
  });

  it("rejects invalid email format", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "invalid-email",
        password: "TestPassword123!",
      });

    expect(response.status).toBe(400);
  });

  it("rejects SQL injection-like login input", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "' OR 1=1 --",
        password: "TestPassword123!",
      });

    expect(
      [400, 401]
    ).toContain(response.status);

    expect(response.body.token)
      .toBeUndefined();
  });

  it("protects chat submission", async () => {
    const response = await request(app)
      .post("/api/matches/demo/chat")
      .send({
        text: "Unauthorized message",
      });

    expect(response.status).toBe(401);
  });

  it("protects personal predictions", async () => {
    const response = await request(app)
      .get("/api/matches/demo/predictions/me");

    expect(response.status).toBe(401);
  });

  it("does not expose VAPID private key", async () => {
    const response = await request(app)
      .get("/api/push/public-key");

    expect(response.status).toBe(200);

    expect(response.body.privateKey)
      .toBeUndefined();

    expect(response.body.VAPID_PRIVATE_KEY)
      .toBeUndefined();
  });

  it("returns safe unknown-route errors", async () => {
    const response = await request(app)
      .get("/api/nonexistent-route");

    expect(response.status).toBe(404);

    expect(response.body.stack)
      .toBeUndefined();
  });
});
