import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import * as activity from "@/app/api/projects/[projectKey]/activity/route";
import { addComment } from "@/lib/comments";
import { createProject } from "@/lib/projects";
import { createTicket } from "@/lib/tickets";
import { call, clearTestDatabase } from "./helpers";

beforeEach(async () => {
  await clearTestDatabase();
  await createProject({ key: "JT", name: "JoTree" });
  await createTicket("JT", { title: "Cards" });
});
afterAll(() => mongoose.disconnect());

describe("board activity API", () => {
  it("counts comments, and has no commits or builds without a repository", async () => {
    await addComment("JT-1", { body: "one" });
    const found = await call(activity.GET, { params: { projectKey: "jt" } });
    expect(found.data).toEqual({ comments: { "JT-1": 1 }, files: {}, commits: {}, builds: {} });
  });

  it("answers 404 for an unknown project", async () => {
    expect((await call(activity.GET, { params: { projectKey: "NO" } })).status).toBe(404);
  });
});
