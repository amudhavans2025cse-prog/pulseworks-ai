import express from "express";
import request from "supertest";
import jwt from "jsonwebtoken";
import { describe, expect, test, jest, beforeEach, beforeAll } from "@jest/globals";

const JWT_SECRET = "some-random-long-string";
process.env.JWT_SECRET = JWT_SECRET;

const mockTaskModel = {
  find: jest.fn(),
  findOne: jest.fn(),
  insertOne: jest.fn(),
  findByIdAndDelete: jest.fn(),
  findByIdAndUpdate: jest.fn(),
};

const mockUploadStream = jest.fn();
const mockDestroy = jest.fn();
const mockCloudinaryConfig = jest.fn();

jest.unstable_mockModule("../../src/models/Task.js", () => ({
  default: mockTaskModel,
}));

jest.unstable_mockModule("cloudinary", () => ({
  v2: {
    config: mockCloudinaryConfig,
    uploader: {
      upload_stream: mockUploadStream,
      destroy: mockDestroy,
    },
  },
}));

const { default: requireAuth } = await import("../../src/middlewares/auth.js");
const { default: taskRouter } = await import("../../src/routes/tasks.js");

const app = express();
app.use(express.json());
app.use("/api/tasks", requireAuth, taskRouter);

const ownerId = "6b0d8848a530a2ac7eddd527";
const validTaskId = "6b0d8848a530a2ac7eddd528";
const token = jwt.sign({ userId: ownerId, role: "member" }, JWT_SECRET, {
  expiresIn: "1d",
});

describe("Task API endpoints (/api/tasks)", () => {
  beforeAll(() => {
    process.env.JWT_SECRET = JWT_SECRET;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;
  });

  test("Rejects unauthenticated requests with 401", async () => {
    const response = await request(app).get("/api/tasks");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: "Login required" });
    expect(mockTaskModel.find).not.toHaveBeenCalled();
  });

  test("GET /api/tasks returns tasks owned by the authenticated user", async () => {
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => {});
    const tasks = [
      {
        _id: validTaskId,
        title: "Write API tests",
        description: "Cover task endpoints",
        status: "To do",
        owner: "Alex",
        userId: ownerId,
      },
    ];
    mockTaskModel.find.mockResolvedValue(tasks);

    const response = await request(app)
      .get("/api/tasks")
      .set("Authorization", `Bearer ${token}`);

    logSpy.mockRestore();

    expect(response.status).toBe(200);
    expect(mockTaskModel.find).toHaveBeenCalledWith({ userId: ownerId });
    expect(response.body).toEqual(tasks);
  });

  test("GET /api/tasks/:id returns 400 for an invalid ObjectId", async () => {
    const response = await request(app)
      .get("/api/tasks/not-a-valid-id")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: "Invalid task ID." });
    expect(mockTaskModel.findOne).not.toHaveBeenCalled();
  });

  test("GET /api/tasks/:id returns 404 when the task does not exist", async () => {
    mockTaskModel.findOne.mockResolvedValue(null);

    const response = await request(app)
      .get(`/api/tasks/${validTaskId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(mockTaskModel.findOne).toHaveBeenCalledWith({
      _id: validTaskId,
      userId: ownerId,
    });
    expect(response.body).toEqual({ message: "Task not found." });
  });

  test("GET /api/tasks/:id returns task details when found", async () => {
    const task = {
      _id: validTaskId,
      title: "Task details",
      owner: "Alex",
      status: "In progress",
      userId: ownerId,
    };
    mockTaskModel.findOne.mockResolvedValue(task);

    const response = await request(app)
      .get(`/api/tasks/${validTaskId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(task);
  });

  test("POST /api/tasks creates a new task for the authenticated user", async () => {
    const createdTask = {
      _id: validTaskId,
      title: "Task 1 from the test API",
      description: "",
      status: "To do",
      owner: "Alex",
      userId: ownerId,
    };
    mockTaskModel.insertOne.mockResolvedValue(createdTask);

    const response = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Task 1 from the test API",
        owner: "Alex",
      });

    expect(response.status).toBe(201);
    expect(mockTaskModel.insertOne).toHaveBeenCalledWith({
      title: "Task 1 from the test API",
      description: "",
      status: "To do",
      owner: "Alex",
      userId: ownerId,
    });
    expect(response.body.title).toBe("Task 1 from the test API");
    expect(response.body.userId).toBe(ownerId);
  });

  test("POST /api/tasks returns 400 when validation fails", async () => {
    mockTaskModel.insertOne.mockRejectedValue(
      new Error("Task validation failed: title: Path `title` is required.")
    );

    const response = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({ owner: "Alex" });

    expect(response.status).toBe(400);
    expect(response.body.message).toContain("title");
  });

  test("PUT /api/tasks/:id updates an existing task", async () => {
    const updatedTask = {
      _id: validTaskId,
      title: "Updated task",
      status: "Done",
      owner: "Alex",
      userId: ownerId,
    };
    mockTaskModel.findByIdAndUpdate.mockResolvedValue(updatedTask);

    const response = await request(app)
      .put(`/api/tasks/${validTaskId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Updated task", status: "Done" });

    expect(response.status).toBe(200);
    expect(mockTaskModel.findByIdAndUpdate).toHaveBeenCalledWith(
      validTaskId,
      { $set: { title: "Updated task", status: "Done" } },
      { returnDocument: "after", runValidators: true }
    );
    expect(response.body).toEqual({
      message: "Task updated successfully",
      task: updatedTask,
    });
  });

  test("PUT /api/tasks/:id returns 404 when the task does not exist", async () => {
    mockTaskModel.findByIdAndUpdate.mockResolvedValue(null);

    const response = await request(app)
      .put(`/api/tasks/${validTaskId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "Done" });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: "Task not found" });
  });

  test("DELETE /api/tasks/:id deletes an existing task", async () => {
    const deletedTask = {
      _id: validTaskId,
      title: "Task to delete",
      owner: "Alex",
      userId: ownerId,
    };
    mockTaskModel.findByIdAndDelete.mockResolvedValue(deletedTask);

    const response = await request(app)
      .delete(`/api/tasks/${validTaskId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(mockTaskModel.findByIdAndDelete).toHaveBeenCalledWith(validTaskId);
    expect(response.body).toEqual({
      message: "Deleted successfully",
      tasks: deletedTask,
    });
  });

  test("POST /api/tasks/:id/attachments returns 400 when no files are uploaded", async () => {
    const response = await request(app)
      .post(`/api/tasks/${validTaskId}/attachments`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: "Select at least one attachment to upload.",
    });
  });

  test("POST /api/tasks/:id/attachments rejects unsupported file types", async () => {
    const response = await request(app)
      .post(`/api/tasks/${validTaskId}/attachments`)
      .set("Authorization", `Bearer ${token}`)
      .attach("attachments", Buffer.from("plain text"), {
        filename: "notes.txt",
        contentType: "text/plain",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toContain("Unsupported image type");
  });

  test("POST /api/tasks/:id/attachments returns 503 when Cloudinary env vars are missing", async () => {
    mockTaskModel.findOne.mockResolvedValue({
      _id: validTaskId,
      attachments: [],
      save: jest.fn(),
    });

    const response = await request(app)
      .post(`/api/tasks/${validTaskId}/attachments`)
      .set("Authorization", `Bearer ${token}`)
      .attach("attachments", Buffer.from("fake-png"), {
        filename: "image.png",
        contentType: "image/png",
      });

    expect(response.status).toBe(503);
    expect(response.body.message).toContain("Cloudinary is not configured");
  });

  test("POST /api/tasks/:id/attachments uploads images to Cloudinary and saves task", async () => {
    process.env.CLOUDINARY_CLOUD_NAME = "demo-cloud";
    process.env.CLOUDINARY_API_KEY = "demo-key";
    process.env.CLOUDINARY_API_SECRET = "demo-secret";

    const taskDoc = {
      _id: validTaskId,
      attachments: [],
      save: jest.fn().mockResolvedValue(true),
    };
    mockTaskModel.findOne.mockResolvedValue(taskDoc);
    mockUploadStream.mockImplementation((_options, callback) => ({
      end: () => {
        callback(null, {
          secure_url: "https://res.cloudinary.com/demo/image/upload/v1/pic.png",
          public_id: "pulseworks/tasks/pic",
          resource_type: "image",
          bytes: 123,
          format: "png",
        });
      },
    }));

    const response = await request(app)
      .post(`/api/tasks/${validTaskId}/attachments`)
      .set("Authorization", `Bearer ${token}`)
      .attach("attachments", Buffer.from("fake-png"), {
        filename: "pic.png",
        contentType: "image/png",
      });

    expect(response.status).toBe(201);
    expect(mockCloudinaryConfig).toHaveBeenCalledWith({
      cloud_name: "demo-cloud",
      api_key: "demo-key",
      api_secret: "demo-secret",
      secure: true,
    });
    expect(taskDoc.save).toHaveBeenCalledTimes(1);
    expect(response.body.task.attachments).toEqual([
      {
        name: "pic.png",
        url: "https://res.cloudinary.com/demo/image/upload/v1/pic.png",
        publicId: "pulseworks/tasks/pic",
        resourceType: "image",
        bytes: 123,
        format: "png",
      },
    ]);
  });
});
