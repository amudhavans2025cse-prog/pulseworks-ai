import { describe, expect, test, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import axios from "axios";
import User from "../components/User";

vi.mock("axios", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

const API_URL = "http://localhost:3000/api/users";

describe("User component API integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("fetches and renders users from GET /api/users", async () => {
    axios.get.mockResolvedValueOnce({
      data: [
        {
          id: 1,
          username: "Bala",
          email: "bala@gmail.com",
          phonenumber: "6379293631",
        },
      ],
    });

    render(
      <MemoryRouter>
        <User />
      </MemoryRouter>
    );

    expect(axios.get).toHaveBeenCalledWith(API_URL);
    expect(await screen.findByText("Bala")).toBeInTheDocument();
    expect(screen.getByText("bala@gmail.com")).toBeInTheDocument();
  });

  test("creates, edits, and deletes users via API", async () => {
    const user = userEvent.setup();
    vi.spyOn(window, "confirm").mockReturnValue(true);

    axios.get.mockResolvedValueOnce({ data: [] });
    axios.post.mockResolvedValueOnce({
      data: [
        {
          id: 3,
          username: "Sam",
          email: "sam@example.com",
          phonenumber: "9876543210",
        },
      ],
    });
    axios.put.mockResolvedValueOnce({
      data: {
        Updateduser: {
          id: 3,
          username: "Samuel",
          email: "sam@example.com",
          phonenumber: "9876543210",
        },
      },
    });
    axios.delete.mockResolvedValueOnce({
      data: { users: [] },
    });

    render(
      <MemoryRouter>
        <User />
      </MemoryRouter>
    );

    expect(await screen.findByText("No users yet.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "+ New User" }));
    await user.type(screen.getByPlaceholderText("Enter username"), "Sam");
    await user.type(screen.getByPlaceholderText("name@college.edu"), "sam@example.com");
    await user.type(screen.getByPlaceholderText("10-digit phone number"), "9876543210");
    await user.click(screen.getByRole("button", { name: "Save user" }));

    await waitFor(() => {
      expect(axios.post).toHaveBeenCalledWith(API_URL, {
        username: "Sam",
        email: "sam@example.com",
        phonenumber: "9876543210",
      });
    });
    expect(await screen.findByText("Sam")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Edit" }));
    const nameInput = screen.getByPlaceholderText("Enter username");
    await user.clear(nameInput);
    await user.type(nameInput, "Samuel");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(axios.put).toHaveBeenCalledWith(`${API_URL}/3`, {
        username: "Samuel",
        email: "sam@example.com",
        phonenumber: "9876543210",
      });
    });
    expect(await screen.findByText("Samuel")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => {
      expect(axios.delete).toHaveBeenCalledWith(`${API_URL}/3`);
    });
    expect(await screen.findByText("No users yet.")).toBeInTheDocument();
  });

  test("displays error message when GET /api/users fails", async () => {
    axios.get.mockRejectedValueOnce({
      response: { data: { message: "Server error" } },
    });

    render(
      <MemoryRouter>
        <User />
      </MemoryRouter>
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("Server error");
  });
});
