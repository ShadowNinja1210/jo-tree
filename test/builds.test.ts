import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildStatuses } from "@/lib/builds";

const commit = (sha: string, message: string) => ({
  sha,
  html_url: `https://github.com/me/app/commit/${sha}`,
  commit: { message, author: { name: "me", date: "2026-01-01T00:00:00Z" } },
});
const run = (extra: object) => ({
  workflow_id: 1,
  head_branch: "main",
  head_commit: { message: "" },
  status: "completed",
  conclusion: "success",
  html_url: "https://github.com/me/app/actions/runs/1",
  ...extra,
});

let commits: object[];
let runs: object[];
let statuses: Record<string, string>;
const fetched = vi.fn<typeof fetch>();

beforeEach(() => {
  [commits, runs, statuses] = [[], [], {}];
  fetched.mockReset();
  fetched.mockImplementation(async (input) => {
    const url = String(input);
    if (url.includes("/actions/runs")) return Response.json({ workflow_runs: runs });
    const sha = /commits\/(\w+)\/status/.exec(url)?.[1];
    if (!sha) return Response.json(commits);
    const state = statuses[sha];
    return Response.json({ state: state ?? "pending", total_count: state ? 1 : 0, statuses: [] });
  });
  vi.stubGlobal("fetch", fetched);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const states = async (keys = ["JT-1"]) =>
  Object.fromEntries(
    Object.entries(await buildStatuses("me/app", keys)).map(([key, build]) => [key, build.state]),
  );

describe("build status", () => {
  it("finds runs by branch name or commit message, not by a longer key", async () => {
    runs = [
      run({ head_branch: "jt-1-board", conclusion: "failure" }),
      run({ head_commit: { message: "JT-2 fix" }, status: "in_progress", conclusion: null }),
      run({ head_branch: "jt-30-other" }),
    ];
    expect(await states(["JT-1", "JT-2", "JT-3"])).toEqual({
      "JT-1": "failing",
      "JT-2": "running",
    });
  });

  it("uses only the newest run of each workflow", async () => {
    runs = [
      run({ head_branch: "jt-1" }),
      run({ head_branch: "jt-1", conclusion: "failure" }),
      run({ head_branch: "jt-1", workflow_id: 2, conclusion: "skipped" }),
    ];
    expect(await states()).toEqual({ "JT-1": "passing" });
  });

  it("adds the status of the ticket's latest commit, and the worst wins", async () => {
    commits = [commit("new", "JT-1 two"), commit("old", "JT-1 one")];
    statuses = { new: "failure", old: "success" };
    runs = [run({ head_branch: "jt-1" })];
    expect(await states()).toEqual({ "JT-1": "failing" });
    expect(fetched.mock.calls.some(([url]) => String(url).includes("/old/status"))).toBe(false);
  });

  it("shows nothing when nothing has reported", async () => {
    commits = [commit("new", "JT-1 one")];
    expect(await states()).toEqual({});
  });

  it("fails as a whole rather than answering in part", async () => {
    fetched.mockImplementation(async (input) =>
      String(input).includes("/actions/runs")
        ? new Response(null, { status: 403 })
        : Response.json([]),
    );
    await expect(buildStatuses("me/app", ["JT-1"])).rejects.toThrow("GitHub refused");
  });

  it.each([
    ["ShadowNinja1210/app", "owner-token"],
    ["refactrix/app", "other-token"],
    ["someone/app", "shared-token"],
  ])("sends the token of %s", async (repo, token) => {
    vi.stubEnv("GITHUB_TOKEN_SHADOWNINJA1210", "owner-token");
    vi.stubEnv("GITHUB_TOKEN_REFACTRIX", "other-token");
    vi.stubEnv("GITHUB_TOKEN", "shared-token");
    await buildStatuses(repo, ["JT-1"]);
    for (const [, init] of fetched.mock.calls) {
      expect(init?.headers).toMatchObject({ authorization: `Bearer ${token}` });
    }
  });

  it("names the variable, never the token, when GitHub rejects it", async () => {
    vi.stubEnv("GITHUB_TOKEN_REFACTRIX", "secret-value");
    fetched.mockImplementation(async () => new Response(null, { status: 401 }));
    const error = await buildStatuses("refactrix/app", ["JT-1"]).catch((e: Error) => e);
    expect(String(error)).toContain("GITHUB_TOKEN_REFACTRIX");
    expect(String(error)).not.toContain("secret-value");
  });
});
