import { describe, expect, test, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import Tasks from "../components/Tasks";
import TaskDetails from "../components/TaskDetails";
import api from "../api";

vi.mock("../api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe("Tasks and TaskDetails API integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("Tasks fetches and renders tasks from GET /api/tasks", async () => {
    api.get.mockResolvedValueOnce({
      data: [
        {
          _id: "t1",
          title: "Build test suite",
          description: "Add frontend API tests",
          status: "In progress",
          owner: "Alex",
        },
      ],
    });

    render(
      <MemoryRouter>
        <Tasks />
      </MemoryRouter>
    );

    expect(api.get).toHaveBeenCalledWith("/api/tasks");
    expect(await screen.findByText("Build test suite")).toBeInTheDocument();
    expect(screen.getByText("Owner: Alex")).toBeInTheDocument();
  });

  test("Tasks displays API error when GET /api/tasks fails", async () => {
    api.get.mockRejectedValueOnce({
      response: { data: { message: "Login required" } },
    });

    render(
      <MemoryRouter>
        <Tasks />
      </MemoryRouter>
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("Login required");
  });

  test("Tasks creates, updates, and deletes tasks via API", async () => {
    const user = userEvent.setup();
    vi.spyOn(window, "confirm").mockReturnValue(true);

    api.get.mockResolvedValueOnce({ data: [] });
    api.post.mockResolvedValueOnce({
      data: {
        _id: "t2",
        title: "New API task",
        description: "Verify POST",
        status: "To do",
        owner: "Alex",
      },
    });
    api.put.mockResolvedValueOnce({
      data: {
        task: {
          _id: "t2",
          title: "Updated API task",
          description: "Verify POST",
          status: "Done",
          owner: "Alex",
        },
      },
    });
    api.delete.mockResolvedValueOnce({
      data: { message: "Deleted successfully" },
    });

    render(
      <MemoryRouter>
        <Tasks />
      </MemoryRouter>
    );

    expect(await screen.findByText("No tasks yet.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "+ New Task" }));
    await user.type(screen.getByPlaceholderText("Enter task title"), "New API task");
    await user.type(screen.getByPlaceholderText("Add a description"), "Verify POST");
    await user.type(screen.getByPlaceholderText("Enter task owner"), "Alex");
    await user.click(screen.getByRole("button", { name: "Save task" }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/api/tasks", {
        title: "New API task",
        description: "Verify POST",
        status: "To do",
        owner: "Alex",
      });
    });
    expect(await screen.findByText("New API task")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Edit" }));
    const titleInput = screen.getByPlaceholderText("Enter task title");
    await user.clear(titleInput);
    await user.type(titleInput, "Updated API task");
    await user.selectOptions(screen.getByLabelText("Status"), "Done");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith("/api/tasks/t2", {
        title: "Updated API task",
        description: "Verify POST",
        status: "Done",
        owner: "Alex",
      });
    });
    expect(await screen.findByText("Updated API task")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => {
      expect(api.delete).toHaveBeenCalledWith("/api/tasks/t2");
    });
    expect(await screen.findByText("No tasks yet.")).toBeInTheDocument();
  });

  test("TaskDetails fetches task details and uploads attachments via API", async () => {
    const user = userEvent.setup();
    api.get.mockResolvedValueOnce({
      data: {
        _id: "t10",
        title: "Attachment task",
        description: "Upload mockup",
        status: "To do",
        owner: "Alex",
        attachments: [],
      },
    });
    api.post.mockResolvedValueOnce({
      data: {
        task: {
          _id: "t10",
          title: "Attachment task",
          description: "Upload mockup",
          status: "To do",
          owner: "Alex",
          attachments: [
            {
              _id: "a1",
              name: "diagram.png",
              url: "https://example.com/diagram.png",
              resourceType: "image",
            },
          ],
        },
      },
    });

    render(
      <MemoryRouter initialEntries={["/tasks/t10"]}>
        <Routes>
          <Route path="/tasks/:taskId" element={<TaskDetails />} />
        </Routes>
      </MemoryRouter>
    );

    expect(api.get).toHaveBeenCalledWith("/api/tasks/t10");
    expect(await screen.findByText("Attachment task")).toBeInTheDocument();

    const file = new File(["png-bytes"], "diagram.png", { type: "image/png" });
    const fileInput = screen.getByLabelText("Add documents");
    await user.upload(fileInput, file);
    expect(fileInput.files).toHaveLength(1);
    expect(fileInput.files[0].name).toBe("diagram.png");

    fireEvent.submit(
      screen.getByRole("button", { name: "Upload attachments" }).closest("form")
    );

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        "/api/tasks/t10/attachments",
        expect.any(FormData)
      );
    });
    expect(await screen.findByText("diagram.png")).toBeInTheDocument();
  });

  test("TaskDetails shows upload error when attachment API fails", async () => {
    const user = userEvent.setup();
    api.get.mockResolvedValueOnce({
      data: {
        _id: "t10",
        title: "Attachment task",
        description: "Upload mockup",
        status: "To do",
        owner: "Alex",
        attachments: [],
      },
    });
    api.post.mockRejectedValueOnce({
      response: { data: { message: "Cloudinary is not configured." } },
    });

    render(
      <MemoryRouter initialEntries={["/tasks/t10"]}>
        <Routes>
          <Route path="/tasks/:taskId" element={<TaskDetails />} />
        </Routes>
      </MemoryRouter>
    );

    await screen.findByText("Attachment task");
    const file = new File(["png-bytes"], "diagram.png", { type: "image/png" });
    await user.upload(screen.getByLabelText("Add documents"), file);
    fireEvent.submit(
      screen.getByRole("button", { name: "Upload attachments" }).closest("form")
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Cloudinary is not configured."
    );
  });

  test("TaskDetails shows error message when loading task fails", async () => {
    api.get.mockRejectedValueOnce({
      response: { data: { message: "Task not found." } },
    });

    render(
      <MemoryRouter initialEntries={["/tasks/missing"]}>
        <Routes>
          <Route path="/tasks/:taskId" element={<TaskDetails />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("Task not found.");
  });
});
