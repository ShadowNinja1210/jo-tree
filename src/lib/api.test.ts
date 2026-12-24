import { afterEach, describe, expect, it, vi } from "vitest";
import { apiRoute } from "./api";

vi.mock("@/lib/db", () => ({ connectDatabase: vi.fn() }));

const route = apiRoute(async () => ({ ok: true }));
const call = (authorization?: string) =>
  route(new Request("http://test", { headers: authorization ? { authorization } : {} }), {
    params: Promise.resolve({}),
  });

afterEach(() => vi.unstubAllEnvs());

describe("API token check", () => {
  it("lets the right token through", async () => {
    vi.stubEnv("JOTREE_API_TOKEN", "secret");
    expect((await call("Bearer secret")).status).toBe(200);
  });

  it.each([undefined, "Bearer wrong", "secret"])("rejects %s", async (header) => {
    vi.stubEnv("JOTREE_API_TOKEN", "secret");
    expect((await call(header)).status).toBe(401);
  });

  it("refuses everyone when no token is configured", async () => {
    vi.stubEnv("JOTREE_API_TOKEN", "");
    expect((await call("Bearer ")).status).toBe(503);
  });
});
