import { describe, expect, test } from "vitest";
import api from "../api";

describe("Frontend Axios API client (src/api.js)", () => {
  test("configures baseURL to backend server", () => {
    expect(api.defaults.baseURL).toBe("http://localhost:3000");
  });

  test("attaches Bearer token from localStorage on outgoing requests", async () => {
    localStorage.setItem("token", "test-jwt-token");
    const requestHandler = api.interceptors.request.handlers[0].fulfilled;

    const config = await requestHandler({ headers: {} });

    expect(config.headers.Authorization).toBe("Bearer test-jwt-token");
  });

  test("omits Authorization header when token is absent", async () => {
    localStorage.removeItem("token");
    const requestHandler = api.interceptors.request.handlers[0].fulfilled;

    const config = await requestHandler({ headers: {} });

    expect(config.headers.Authorization).toBeUndefined();
  });
});
