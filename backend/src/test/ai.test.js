import express from "express";
import request from "supertest";
import jwt from "jsonwebtoken";
import { describe, expect, test, jest, beforeEach, beforeAll } from "@jest/globals";

const JWT_SECRET = "some-random-long-string";
process.env.JWT_SECRET = JWT_SECRET;

const mockAnalyzeContent = jest.fn();
const mockTaskModel = {
  findById: jest.fn(),
};
const mockMapModel = {
  exists: jest.fn(),
};

jest.unstable_mockModule("../../ai/gemini-test.js", () => ({
  analyzeContent: mockAnalyzeContent,
}));

jest.unstable_mockModule("../../src/models/Task.js", () => ({
  default: mockTaskModel,
}));

jest.unstable_mockModule("../../src/models/wsUserMap.js", () => ({
  default: mockMapModel,
}));

const { default: requireAuth } = await import("../../src/middlewares/auth.js");
const { default: aiRouter } = await import("../../src/routes/ai.js");

const app = express();
app.use(express.json());
app.use("/api/ai", requireAuth, aiRouter);

const userId = "6b0d8848a530a2ac7eddd527";
const taskId = "6b0d8848a530a2ac7eddd528";
const workspaceId = "6b0d8848a530a2ac7eddd530";
const token = jwt.sign({ userId, role: "member" }, JWT_SECRET, {
  expiresIn: "1h",
});

describe("AI API endpoints (/api/ai)", () => {
  beforeAll(() => {
    process.env.JWT_SECRET = JWT_SECRET;
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("POST /api/ai/analyse returns 400 when content is missing or blank", async () => {
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => {});
    const response = await request(app)
      .post("/api/ai/analyse")
      .set("Authorization", `Bearer ${token}`)
      .send({ content: "   " });
    logSpy.mockRestore();

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: "Content is required" });
    expect(mockAnalyzeContent).not.toHaveBeenCalled();
  });

  test("POST /api/ai/analyse returns AI analysis for valid content", async () => {
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => {});
    mockAnalyzeContent.mockResolvedValue("Summary output");

    const response = await request(app)
      .post("/api/ai/analyse")
      .set("Authorization", `Bearer ${token}`)
      .send({ content: "Draft API test coverage" });
    logSpy.mockRestore();

    expect(response.status).toBe(200);
    expect(mockAnalyzeContent).toHaveBeenCalledWith("Draft API test coverage");
    expect(response.body).toEqual({
      message: "Analyze content",
      result: "Summary output",
    });
  });

  test("POST /api/ai/analyse/:taskId validates taskId and prompt type", async () => {
    const badIdRes = await request(app)
      .post("/api/ai/analyse/invalid-id")
      .set("Authorization", `Bearer ${token}`)
      .send({});
    expect(badIdRes.status).toBe(400);
    expect(badIdRes.body).toEqual({ message: "Invalid task ID." });

    const badPromptRes = await request(app)
      .post(`/api/ai/analyse/${taskId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ prompt: 123 });
    expect(badPromptRes.status).toBe(400);
    expect(badPromptRes.body).toEqual({ message: "Prompt must be text." });
  });

  test("POST /api/ai/analyse/:taskId returns 404 when task is missing and 403 for non-members", async () => {
    mockTaskModel.findById.mockResolvedValueOnce(null);
    const notFoundRes = await request(app)
      .post(`/api/ai/analyse/${taskId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({});
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.body).toEqual({ message: "Task not found." });

    mockTaskModel.findById.mockResolvedValueOnce({
      _id: taskId,
      workspaceId,
      description: "Important task details",
    });
    mockMapModel.exists.mockResolvedValueOnce(false);
    const forbiddenRes = await request(app)
      .post(`/api/ai/analyse/${taskId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({});
    expect(forbiddenRes.status).toBe(403);
    expect(forbiddenRes.body).toEqual({
      message: "You are not a member of this task's workspace.",
    });
  });

  test("POST /api/ai/analyse/:taskId summarizes task description and handles AI failures", async () => {
    mockTaskModel.findById.mockResolvedValue({
      _id: taskId,
      workspaceId,
      description: "Build API test coverage for backend routes.",
    });
    mockMapModel.exists.mockResolvedValue(true);
    mockAnalyzeContent.mockResolvedValueOnce("Clear task summary");

    const okRes = await request(app)
      .post(`/api/ai/analyse/${taskId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ prompt: "Summarize concisely" });

    expect(okRes.status).toBe(200);
    expect(mockAnalyzeContent).toHaveBeenCalledWith(
      expect.stringContaining("Summarize concisely")
    );
    expect(mockAnalyzeContent).toHaveBeenCalledWith(
      expect.stringContaining("Build API test coverage for backend routes.")
    );
    expect(okRes.body).toEqual({
      message: "Task summarized.",
      result: "Clear task summary",
    });

    const errSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    mockAnalyzeContent.mockRejectedValueOnce(new Error("Gemini unavailable"));
    const failRes = await request(app)
      .post(`/api/ai/analyse/${taskId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({});
    errSpy.mockRestore();

    expect(failRes.status).toBe(502);
    expect(failRes.body).toEqual({
      message: "Unable to summarize this task right now.",
    });
  });
});
