import express from "express";
import request from "supertest";
import { describe, expect, test } from "@jest/globals";
import userRouter from "../../src/routes/users.js";

const app = express();
app.use(express.json());
app.use("/api/users", userRouter);

describe("Users API endpoints (/api/users)", () => {
  test("GET /api/users returns the initial list of users", async () => {
    const response = await request(app).get("/api/users");

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBeGreaterThanOrEqual(2);
    expect(response.body[0]).toMatchObject({
      id: 1,
      username: "Bala",
      email: "bala@gmail.com",
    });
  });

  test("GET /api/users/:id returns a user when found and 404 when missing", async () => {
    const foundResponse = await request(app).get("/api/users/1");
    expect(foundResponse.status).toBe(200);
    expect(foundResponse.body.username).toBe("Bala");

    const missingResponse = await request(app).get("/api/users/9999");
    expect(missingResponse.status).toBe(404);
    expect(missingResponse.body).toEqual({ message: "User not found" });
  });

  test("POST /api/users validates required fields and creates a user", async () => {
    const invalidResponse = await request(app).post("/api/users").send({
      username: "Sam",
    });
    expect(invalidResponse.status).toBe(400);
    expect(invalidResponse.body).toEqual({
      message: "Username, email, and phone number are required",
    });

    const createResponse = await request(app).post("/api/users").send({
      username: "Sam",
      email: "sam@example.com",
      phonenumber: "9876543210",
    });
    expect(createResponse.status).toBe(201);
    expect(createResponse.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 3,
          username: "Sam",
          email: "sam@example.com",
          phonenumber: "9876543210",
        }),
      ])
    );
  });

  test("PUT /api/users/:id updates an existing user and returns 404 for unknown user", async () => {
    const missingResponse = await request(app)
      .put("/api/users/9999")
      .send({ username: "Ghost" });
    expect(missingResponse.status).toBe(404);
    expect(missingResponse.body).toEqual({ message: "User not found" });

    const updateResponse = await request(app)
      .put("/api/users/3")
      .send({ username: "Samuel" });
    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body).toEqual({
      message: "User updated successfully",
      Updateduser: expect.objectContaining({
        id: 3,
        username: "Samuel",
        email: "sam@example.com",
      }),
    });
  });

  test("DELETE /api/users/:id deletes a user and returns 404 if already removed", async () => {
    const deleteResponse = await request(app).delete("/api/users/3");
    expect(deleteResponse.status).toBe(200);
    expect(deleteResponse.body.message).toBe("User deleted successfully");
    expect(deleteResponse.body.users.some((u) => u.id === 3)).toBe(false);

    const missingResponse = await request(app).delete("/api/users/3");
    expect(missingResponse.status).toBe(404);
    expect(missingResponse.body).toEqual({ message: "User not found" });
  });
});
