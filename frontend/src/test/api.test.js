import { afterEach, describe, expect, test, vi } from "vitest";
import api, { API_URL } from "../api";

describe("Frontend Axios API client (src/api.js)", () => {
  test("uses same-origin API requests for reverse-proxy deployments", () => {
    expect(API_URL).toBe("/");
    expect(api.defaults.baseURL).toBe("/");
  });

  test("normalizes the configured API origin", async () => {
    vi.stubEnv("VITE_API_URL", "https://api.example.com///");
    vi.resetModules();

    const configuredApiModule = await import("../api");

    expect(configuredApiModule.API_URL).toBe("https://api.example.com");
    expect(configuredApiModule.default.defaults.baseURL).toBe(
      "https://api.example.com"
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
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
