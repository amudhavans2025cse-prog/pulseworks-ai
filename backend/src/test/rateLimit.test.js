import express from "express";
import request from "supertest";
import { describe, expect, test } from "@jest/globals";
import aiRateLimiter from "../middlewares/rateLimit.js";

describe("AI rate limit middleware", () => {
  test("returns 429 after the authenticated user exceeds the request limit", async () => {
    const app = express();
    app.use((req, _res, next) => {
      req.user = { userId: "rate-limited-user" };
      next();
    });
    app.get("/limited", aiRateLimiter, (_req, res) => res.sendStatus(200));

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(app).get("/limited");
      expect(response.status).toBe(200);
    }

    const response = await request(app).get("/limited");

    expect(response.status).toBe(429);
    expect(response.body).toEqual({
      message: "Too many requests, please try again later",
    });
  });
});
