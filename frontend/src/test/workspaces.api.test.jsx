import { describe, expect, test, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import Workspaces from "../pages/Workspaces";
import api from "../api";

vi.mock("../api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

vi.mock("socket.io-client", () => ({
  io: vi.fn(() => ({
    on: vi.fn(),
    emit: vi.fn(),
    disconnect: vi.fn(),
  })),
}));

describe("Workspaces page API integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  test("loads workspaces and selected workspace details on mount", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/api/workspace") {
        return Promise.resolve({
          data: [{ _id: "ws1", name: "Core Team", role: "admin" }],
        });
      }
      if (url === "/api/workspace/ws1") {
        return Promise.resolve({
          data: {
            _id: "ws1",
            name: "Core Team",
            role: "admin",
            members: [
              {
                _id: "u1",
                name: "Alex",
                email: "alex@example.com",
                role: "admin",
              },
            ],
          },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    render(
      <MemoryRouter>
        <Workspaces />
      </MemoryRouter>
    );

    expect(await screen.findByText("1 member")).toBeInTheDocument();
    expect(screen.getByText("alex@example.com")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/api/workspace");
    expect(api.get).toHaveBeenCalledWith("/api/workspace/ws1");
  });

  test("creates a new workspace and invites a member via API", async () => {
    const user = userEvent.setup();

    api.get.mockImplementation((url) => {
      if (url === "/api/workspace") {
        return Promise.resolve({ data: [] });
      }
      if (url === "/api/workspace/ws2") {
        return Promise.resolve({
          data: {
            _id: "ws2",
            name: "QA Team",
            role: "admin",
            members: [
              {
                _id: "u1",
                name: "Alex",
                email: "alex@example.com",
                role: "admin",
              },
            ],
          },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    api.post.mockImplementation((url, body) => {
      if (url === "/api/workspace") {
        return Promise.resolve({
          data: {
            workspace: { _id: "ws2", name: body.name, role: "admin" },
          },
        });
      }
      if (url === "/api/workspace/ws2/members") {
        return Promise.resolve({
          data: {
            member: {
              _id: "u2",
              name: "Taylor",
              email: body.email,
              role: "member",
            },
          },
        });
      }
      return Promise.reject(new Error(`Unexpected POST ${url}`));
    });

    render(
      <MemoryRouter>
        <Workspaces />
      </MemoryRouter>
    );

    expect(
      await screen.findByText("Create a workspace to start sharing tasks with your team.")
    ).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText("Workspace name"), "QA Team");
    await user.click(screen.getByRole("button", { name: "Create workspace" }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/api/workspace", {
        name: "QA Team",
      });
    });
    expect(
      await screen.findByText("Workspace created. You are its admin.")
    ).toBeInTheDocument();

    await user.type(
      await screen.findByPlaceholderText("name@example.com"),
      "taylor@example.com"
    );
    await user.click(screen.getByRole("button", { name: "Add member" }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/api/workspace/ws2/members", {
        email: "taylor@example.com",
      });
    });
    expect(
      await screen.findByText("Taylor joined the workspace.")
    ).toBeInTheDocument();
    expect(screen.getByText("taylor@example.com")).toBeInTheDocument();
  });

  test("shows error banner when loading workspaces fails", async () => {
    api.get.mockRejectedValueOnce({
      response: { data: { message: "Unable to load workspaces." } },
    });

    render(
      <MemoryRouter>
        <Workspaces />
      </MemoryRouter>
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to load workspaces."
    );
  });
});
