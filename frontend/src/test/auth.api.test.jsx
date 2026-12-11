import { describe, expect, test, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import axios from "axios";
import Login from "../pages/login";
import Register from "../pages/register";

vi.mock("axios", () => ({
  default: {
    post: vi.fn(),
  },
}));

describe("Auth pages API integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  test("Login submits credentials to /api/auth/login, stores token, and navigates to /tasks", async () => {
    const user = userEvent.setup();
    axios.post.mockResolvedValueOnce({
      data: { token: "jwt-123", user: { name: "Alex" } },
    });

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/tasks" element={<div>Tasks Destination</div>} />
        </Routes>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText("Email"), "alex@college.edu");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    await waitFor(() => {
      expect(axios.post).toHaveBeenCalledWith(
        "http://localhost:3000/api/auth/login",
        { email: "alex@college.edu", password: "password123" }
      );
    });
    expect(localStorage.getItem("token")).toBe("jwt-123");
    expect(await screen.findByText("Tasks Destination")).toBeInTheDocument();
  });

  test("Login displays API error message when authentication fails", async () => {
    const user = userEvent.setup();
    axios.post.mockRejectedValueOnce({
      response: { data: { message: "Invalid email or password" } },
    });

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<Login />} />
        </Routes>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText("Email"), "alex@college.edu");
    await user.type(screen.getByLabelText("Password"), "wrongpass");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password"
    );
    expect(localStorage.getItem("token")).toBeNull();
  });

  test("Login validates fields before making API calls", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByText("Email is required.")).toBeInTheDocument();
    expect(screen.getByText("Password is required.")).toBeInTheDocument();
    expect(axios.post).not.toHaveBeenCalled();
  });

  test("Register submits new account to /api/auth/register and renders confirmation", async () => {
    const user = userEvent.setup();
    axios.post.mockResolvedValueOnce({
      data: { message: "Account created" },
    });

    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText("Name"), "Alex");
    await user.type(screen.getByLabelText("Email"), "alex@college.edu");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Create workspace" }));

    await waitFor(() => {
      expect(axios.post).toHaveBeenCalledWith(
        "http://localhost:3000/api/auth/register",
        {
          name: "Alex",
          email: "alex@college.edu",
          password: "password123",
        }
      );
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Account created. You can now log in."
    );
  });

  test("Register displays API error message on failure", async () => {
    const user = userEvent.setup();
    axios.post.mockRejectedValueOnce({
      response: { data: { message: "Email already exists" } },
    });

    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText("Name"), "Alex");
    await user.type(screen.getByLabelText("Email"), "alex@college.edu");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Create workspace" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Email already exists"
    );
  });
});
