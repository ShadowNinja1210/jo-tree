import mongoose from "mongoose";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as listProjects } from "@/app/api/projects/route";
import { POST as signIn } from "@/app/api/session/route";
import { ATTEMPT_LIMIT, countAttempt } from "@/lib/login-attempts";
import { createSession, SESSION_SECONDS } from "@/lib/session";
import { clearTestDatabase } from "./helpers";

beforeEach(clearTestDatabase);
afterEach(() => vi.unstubAllEnvs());
afterAll(() => mongoose.disconnect());

const context = { params: Promise.resolve({}) };
const enter = async (body: unknown, ip = "203.0.113.9") => {
  const request = new Request("http://test/api/session", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
  const response = await signIn(request, context);
  return { status: response.status, data: await response.json() };
};
const read = async (token: string) => {
  const request = new Request("http://test/api/projects", {
    headers: { authorization: `Bearer ${token}` },
  });
  return (await listProjects(request, context)).status;
};

describe("signing in to the API", () => {
  it("gives a session that opens the API", async () => {
    const { status, data } = await enter({ password: "test-password-only" });
    expect(status).toBe(201);
    expect(Date.parse(data.expiresAt)).toBeGreaterThan(Date.now() + (SESSION_SECONDS - 60) * 1000);
    expect(await read(data.token)).toBe(200);
    expect(await read("test-token")).toBe(200); // the MCP server's token still works
  });

  it("refuses a wrong password, and a body without one", async () => {
    expect(await enter({ password: "wrong" })).toEqual({ status: 401, data: { error: "Wrong password" } });
    expect((await enter({})).status).toBe(400);
  });

  it("stops an address after ten tries, right password or not", async () => {
    for (let i = 0; i < ATTEMPT_LIMIT; i++) await countAttempt("203.0.113.9");
    const { status, data } = await enter({ password: "test-password-only" });
    expect(status).toBe(429);
    expect(data).toEqual({ error: "Too many attempts. Try again in 15 minutes." });
  });

  it("lets nobody in while no password is set", async () => {
    vi.stubEnv("JOTREE_PASSWORD", "");
    expect((await enter({ password: "" })).status).toBe(503);
  });

  it("stops accepting a session that has expired, was changed, or predates a new password", async () => {
    const old = createSession(Date.now() - SESSION_SECONDS * 1000 - 1000);
    expect(await read(old)).toBe(401);

    const session = createSession();
    expect(await read(session.slice(0, -1) + (session.endsWith("0") ? "1" : "0"))).toBe(401);
    vi.stubEnv("JOTREE_PASSWORD", "a-different-password");
    expect(await read(session)).toBe(401);
  });
});
