import express from "express";
import request from "supertest";
import jwt from "jsonwebtoken";
import { expect, test, describe, jest, beforeEach, beforeAll } from "@jest/globals";

const JWT_SECRET = "some-random-long-string";
process.env.JWT_SECRET = JWT_SECRET;

const mockUserModel = {
  create: jest.fn(),
  findOne: jest.fn(),
};

const mockBcrypt = {
  hash: jest.fn(),
  compare: jest.fn(),
};

jest.unstable_mockModule("../../src/models/User.js", () => ({
  default: mockUserModel,
}));

jest.unstable_mockModule("bcrypt", () => ({
  default: mockBcrypt,
}));

const { default: requireAuth } = await import("../../src/middlewares/auth.js");
const { default: authRouter } = await import("../../src/routes/auth.js");

const createTestApp = () => {
  const app = express();
  app.use(express.json());
  app.use("/api/auth", authRouter);
  app.get("/api/protected", requireAuth, (req, res) => {
    res.json({ user: req.user });
  });
  return app;
};

describe("Testing Authentication requirement middleware", () => {
  let req;
  let res;
  let next;

  beforeAll(() => {
    process.env.JWT_SECRET = JWT_SECRET;
  });

  beforeEach(() => {
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    next = jest.fn();
    jest.clearAllMocks();
  });

  test("Auth header is missing", () => {
    req = { headers: {} };
    requireAuth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Login required" });
    expect(next).not.toHaveBeenCalled();
  });

  test("Auth token structure is invalid", () => {
    req = { headers: { authorization: "tokenGoesHere" } };
    requireAuth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Login required" });
    expect(next).not.toHaveBeenCalled();
  });

  test("Auth token is invalid", () => {
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => {});
    req = { headers: { authorization: "Bearer tokenGoesHere" } };
    requireAuth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      message: "Invalid or expired token",
    });
    expect(next).not.toHaveBeenCalled();
    logSpy.mockRestore();
  });

  test("Auth token is valid", () => {
    const token = jwt.sign(
      { userId: "6b0e56bc5ff961dd9d93c24a", role: "member" },
      JWT_SECRET,
      { expiresIn: "1h" }
    );
    req = { headers: { authorization: `Bearer ${token}` } };
    requireAuth(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user.userId).toBe("6b0e56bc5ff961dd9d93c24a");
    expect(req.user.role).toBe("member");
    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();
  });
});

describe("Auth API routes (/api/auth)", () => {
  const app = createTestApp();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("POST /api/auth/register returns 400 when required fields are missing", async () => {
    const response = await request(app).post("/api/auth/register").send({
      email: "alex@example.com",
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: "Name , email and password are required",
    });
    expect(mockUserModel.create).not.toHaveBeenCalled();
  });

  test("POST /api/auth/register returns 400 when password is under 8 characters", async () => {
    const response = await request(app).post("/api/auth/register").send({
      name: "Alex",
      email: "alex@example.com",
      password: "short",
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: "Password must be at least 8 characters",
    });
    expect(mockUserModel.create).not.toHaveBeenCalled();
  });

  test("POST /api/auth/register hashes password and creates a user", async () => {
    mockBcrypt.hash.mockResolvedValue("hashed-password");
    const createdUser = {
      _id: "6b0e56bc5ff961dd9d93c24a",
      name: "Alex",
      email: "alex@example.com",
      role: "member",
    };
    mockUserModel.create.mockResolvedValue(createdUser);

    const response = await request(app).post("/api/auth/register").send({
      name: "Alex",
      email: "alex@example.com",
      password: "password123",
    });

    expect(response.status).toBe(201);
    expect(mockBcrypt.hash).toHaveBeenCalledWith("password123", 10);
    expect(mockUserModel.create).toHaveBeenCalledWith({
      name: "Alex",
      email: "alex@example.com",
      passwordHash: "hashed-password",
    });
    expect(response.body).toEqual({
      message: "Account created",
      user: createdUser,
    });
  });

  test("POST /api/auth/login returns 400 when email or password is missing", async () => {
    const response = await request(app).post("/api/auth/login").send({
      email: "alex@example.com",
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: "Email and password are required",
    });
  });

  test("POST /api/auth/login returns 401 when user is not found", async () => {
    mockUserModel.findOne.mockResolvedValue(null);

    const response = await request(app).post("/api/auth/login").send({
      email: "missing@example.com",
      password: "password123",
    });

    expect(response.status).toBe(401);
    expect(mockUserModel.findOne).toHaveBeenCalledWith({
      email: "missing@example.com",
    });
    expect(response.body).toEqual({
      message: "Invalid email or password",
    });
  });

  test("POST /api/auth/login returns 401 when password does not match", async () => {
    mockUserModel.findOne.mockResolvedValue({
      _id: "6b0e56bc5ff961dd9d93c24a",
      email: "alex@example.com",
      passwordHash: "hashed-password",
      role: "member",
    });
    mockBcrypt.compare.mockResolvedValue(false);

    const response = await request(app).post("/api/auth/login").send({
      email: "ALEX@example.com",
      password: "wrong-password",
    });

    expect(response.status).toBe(401);
    expect(mockUserModel.findOne).toHaveBeenCalledWith({
      email: "alex@example.com",
    });
    expect(response.body).toEqual({
      message: "Invalid email or password",
    });
  });

  test("POST /api/auth/login returns token and user for valid credentials", async () => {
    const userRecord = {
      _id: "6b0e56bc5ff961dd9d93c24a",
      name: "Alex",
      email: "alex@example.com",
      passwordHash: "hashed-password",
      role: "member",
    };
    mockUserModel.findOne.mockResolvedValue(userRecord);
    mockBcrypt.compare.mockResolvedValue(true);

    const response = await request(app).post("/api/auth/login").send({
      email: "Alex@Example.com",
      password: "password123",
    });

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual(userRecord);
    expect(typeof response.body.token).toBe("string");

    const protectedResponse = await request(app)
      .get("/api/protected")
      .set("Authorization", `Bearer ${response.body.token}`);
    expect(protectedResponse.status).toBe(200);
    expect(protectedResponse.body.user.userId).toBe("6b0e56bc5ff961dd9d93c24a");
  });
});
