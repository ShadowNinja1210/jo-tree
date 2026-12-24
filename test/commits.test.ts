import mongoose from "mongoose";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as route from "@/app/api/tickets/[ticketKey]/commits/route";
import { createProject, updateProject } from "@/lib/projects";
import { projectChanges } from "@/lib/schemas";
import { createTicket } from "@/lib/tickets";
import { call, clearTestDatabase } from "./helpers";

const commit = (message: string) => ({
  sha: message,
  html_url: "https://github.com/me/app/commit/abc",
  commit: { message, author: { name: "me", date: "2026-01-01T00:00:00Z" } },
});
const get = () => call(route.GET, { params: { ticketKey: "JT-1" } });
const github = vi.fn<typeof fetch>();

beforeEach(async () => {
  await clearTestDatabase();
  await createProject({ key: "JT", name: "JoTree", repo: "me/app" });
  await createTicket("JT", { title: "Commits" });
  github.mockReset();
  vi.stubGlobal("fetch", github);
});
afterEach(() => vi.unstubAllGlobals());
afterAll(() => mongoose.disconnect());

describe("ticket commits", () => {
  it("returns only commits that name the ticket", async () => {
    const messages = ["JT-1 one", "fix (jt-1)\n\nbody", "JT-10 other", "AJT-1 other", "none"];
    github.mockResolvedValue(Response.json(messages.map(commit)));
    const { data } = await get();
    expect(data.commits.map((c: { title: string }) => c.title)).toEqual(["JT-1 one", "fix (jt-1)"]);
    expect(github.mock.calls[0][0]).toContain("/repos/me/app/commits");
  });

  it("does not call GitHub without a repository", async () => {
    await updateProject("JT", { repo: "" });
    expect((await get()).data).toEqual({ repo: "", commits: [] });
    expect(github).not.toHaveBeenCalled();
  });

  it("explains a repository GitHub cannot find", async () => {
    github.mockResolvedValue(new Response(null, { status: 404 }));
    const { status, data } = await get();
    expect(status).toBe(502);
    expect(data.error).toContain("GITHUB_TOKEN");
  });

  it("accepts a pasted link and rejects other addresses", () => {
    const parse = (repo: string) => projectChanges.safeParse({ repo });
    expect(parse("https://github.com/me/app.git").data).toEqual({ repo: "me/app" });
    for (const bad of ["me", "me/..", "me/app/../x", "https://evil.test/me/app", "me/app?x=1"]) {
      expect(parse(bad).success, bad).toBe(false);
    }
  });
});
