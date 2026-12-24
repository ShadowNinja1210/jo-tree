import { describe, expect, it, vi } from "vitest";
import { isDatabaseUp } from "@/lib/db";
import { GET } from "./route";

vi.mock("@/lib/db", () => ({ isDatabaseUp: vi.fn() }));

describe("GET /api/health", () => {
  it("reports a connected database", async () => {
    vi.mocked(isDatabaseUp).mockResolvedValue(true);
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ api: "ok", database: "connected" });
  });

  it("returns 503 when the database is down", async () => {
    vi.mocked(isDatabaseUp).mockResolvedValue(false);
    const response = await GET();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ api: "ok", database: "disconnected" });
  });
});
