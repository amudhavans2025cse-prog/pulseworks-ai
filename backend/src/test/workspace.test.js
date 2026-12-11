import express from "express";
import request from "supertest";
import jwt from "jsonwebtoken";
import { describe, expect, test, jest, beforeEach, beforeAll } from "@jest/globals";

const JWT_SECRET = "some-random-long-string";
process.env.JWT_SECRET = JWT_SECRET;

const mockWorkspaceModel = {
  create: jest.fn(),
  findById: jest.fn(),
};

const mockMapModel = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  exists: jest.fn(),
};

const mockUserModel = {
  findOne: jest.fn(),
};

jest.unstable_mockModule("../../src/models/Workspace.js", () => ({
  default: mockWorkspaceModel,
}));

jest.unstable_mockModule("../../src/models/wsUserMap.js", () => ({
  default: mockMapModel,
}));

jest.unstable_mockModule("../../src/models/User.js", () => ({
  default: mockUserModel,
}));

const { default: requireAuth } = await import("../../src/middlewares/auth.js");
const { default: workspaceRouter } = await import("../../src/routes/Workspace.js");

const mockWorkspaceHandler = {
  joinRoom: jest.fn(),
};
const mockSocketHandler = {
  emitToWorkspace: jest.fn(),
  emitToUser: jest.fn(),
};

const app = express();
app.use(express.json());
app.set("workspaceHandler", mockWorkspaceHandler);
app.set("socketHandler", mockSocketHandler);
app.use("/api/workspace", requireAuth, workspaceRouter);

const userId = "6b0d8848a530a2ac7eddd527";
const workspaceId = "6b0d8848a530a2ac7eddd530";
const invitedUserId = "6b0d8848a530a2ac7eddd531";
const token = jwt.sign({ userId, role: "member" }, JWT_SECRET, {
  expiresIn: "1h",
});

describe("Workspace API endpoints (/api/workspace)", () => {
  beforeAll(() => {
    process.env.JWT_SECRET = JWT_SECRET;
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("GET /api/workspace returns workspaces for the authenticated user", async () => {
    const lean = jest.fn().mockResolvedValue([
      {
        workspaceId: { _id: workspaceId, name: "Design Team", userId },
        role: "admin",
      },
      {
        workspaceId: null,
        role: "member",
      },
    ]);
    const populate = jest.fn().mockReturnValue({ lean });
    mockMapModel.find.mockReturnValue({ populate });

    const response = await request(app)
      .get("/api/workspace")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(mockMapModel.find).toHaveBeenCalledWith({ userId });
    expect(response.body).toEqual([
      {
        _id: workspaceId,
        name: "Design Team",
        userId,
        role: "admin",
      },
    ]);
  });

  test("POST /api/workspace validates workspace name", async () => {
    const response = await request(app)
      .post("/api/workspace")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "   " });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: "Workspace name must be between 1 and 80 characters.",
    });
  });

  test("POST /api/workspace creates workspace, admin membership, and joins socket room", async () => {
    const createdAt = "2026-12-10T00:00:00.000Z";
    mockWorkspaceModel.create.mockResolvedValue({
      _id: workspaceId,
      name: "Engineering",
      userId,
      createdAt,
    });
    mockMapModel.create.mockResolvedValue({ role: "admin" });
    mockWorkspaceHandler.joinRoom.mockResolvedValue();

    const response = await request(app)
      .post("/api/workspace")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "  Engineering  " });

    expect(response.status).toBe(201);
    expect(mockWorkspaceModel.create).toHaveBeenCalledWith({
      name: "Engineering",
      userId,
    });
    expect(mockMapModel.create).toHaveBeenCalledWith({
      userId,
      workspaceId,
      role: "admin",
    });
    expect(mockWorkspaceHandler.joinRoom).toHaveBeenCalledWith(userId, workspaceId);
    expect(response.body).toEqual({
      message: "Workspace created.",
      workspace: {
        _id: workspaceId,
        name: "Engineering",
        userId,
        createdAt,
        role: "admin",
      },
    });
  });

  test("GET /api/workspace/:workspaceId returns 400 on invalid ID and 403 for non-members", async () => {
    const invalidRes = await request(app)
      .get("/api/workspace/bad-id")
      .set("Authorization", `Bearer ${token}`);
    expect(invalidRes.status).toBe(400);
    expect(invalidRes.body).toEqual({ message: "Invalid workspace ID." });

    mockMapModel.findOne.mockResolvedValue(null);
    const forbiddenRes = await request(app)
      .get(`/api/workspace/${workspaceId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(forbiddenRes.status).toBe(403);
    expect(forbiddenRes.body).toEqual({
      message: "You are not a member of this workspace.",
    });
  });

  test("GET /api/workspace/:workspaceId returns workspace details and members", async () => {
    mockMapModel.findOne.mockResolvedValue({ role: "admin" });
    mockWorkspaceModel.findById.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          _id: workspaceId,
          name: "Engineering",
          userId,
        }),
      }),
    });
    mockMapModel.find.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          {
            userId: { _id: userId, name: "Alex", email: "alex@example.com" },
            role: "admin",
          },
        ]),
      }),
    });

    const response = await request(app)
      .get(`/api/workspace/${workspaceId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      _id: workspaceId,
      name: "Engineering",
      userId,
      role: "admin",
      members: [
        {
          _id: userId,
          name: "Alex",
          email: "alex@example.com",
          role: "admin",
        },
      ],
    });
  });

  test("POST /api/workspace/:workspaceId/members enforces admin role and adds member", async () => {
    mockMapModel.findOne.mockResolvedValueOnce({ role: "member" });
    const nonAdminRes = await request(app)
      .post(`/api/workspace/${workspaceId}/members`)
      .set("Authorization", `Bearer ${token}`)
      .send({ email: "new@example.com" });

    expect(nonAdminRes.status).toBe(403);
    expect(nonAdminRes.body).toEqual({
      message: "Only workspace admins can invite members.",
    });

    mockMapModel.findOne.mockResolvedValueOnce({ role: "admin" });
    mockUserModel.findOne.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          _id: invitedUserId,
          name: "Taylor",
          email: "taylor@example.com",
        }),
      }),
    });
    mockMapModel.exists.mockResolvedValue(false);
    mockMapModel.create.mockResolvedValue({ role: "member" });

    const inviteRes = await request(app)
      .post(`/api/workspace/${workspaceId}/members`)
      .set("Authorization", `Bearer ${token}`)
      .send({ email: "Taylor@Example.com" });

    expect(inviteRes.status).toBe(201);
    expect(mockSocketHandler.emitToWorkspace).toHaveBeenCalledWith(
      workspaceId,
      "workspace:member-added",
      expect.objectContaining({
        workspaceId,
        member: expect.objectContaining({ _id: invitedUserId, role: "member" }),
      })
    );
    expect(mockSocketHandler.emitToUser).toHaveBeenCalledWith(
      invitedUserId,
      "workspace:invited",
      { workspaceId }
    );
    expect(inviteRes.body).toEqual({
      message: "Member added to workspace.",
      member: {
        _id: invitedUserId,
        name: "Taylor",
        email: "taylor@example.com",
        role: "member",
      },
    });
  });

  test("POST /api/workspace/:workspaceId/members returns 409 when user is already a member", async () => {
    mockMapModel.findOne.mockResolvedValue({ role: "admin" });
    mockUserModel.findOne.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          _id: invitedUserId,
          name: "Taylor",
          email: "taylor@example.com",
        }),
      }),
    });
    mockMapModel.exists.mockResolvedValue(true);

    const response = await request(app)
      .post(`/api/workspace/${workspaceId}/members`)
      .set("Authorization", `Bearer ${token}`)
      .send({ email: "taylor@example.com" });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      message: "This user is already a workspace member.",
    });
  });
});
