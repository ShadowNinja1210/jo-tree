import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import * as comments from "@/app/api/tickets/[ticketKey]/comments/route";
import { commentCounts } from "@/lib/comments";
import { Comment } from "@/lib/models";
import { createProject, deleteProject } from "@/lib/projects";
import { createTicket, deleteTicket } from "@/lib/tickets";
import { call, clearTestDatabase } from "./helpers";

const params = { ticketKey: "JT-1" };
const add = (body: unknown) => call(comments.POST, { method: "POST", params, body });

beforeEach(async () => {
  await clearTestDatabase();
  await createProject({ key: "JT", name: "JoTree" });
  await createTicket("JT", { title: "Ticket page" });
});
afterAll(() => mongoose.disconnect());

describe("comments API", () => {
  it("adds comments and lists them oldest first", async () => {
    expect((await add({ body: "first" })).status).toBe(201);
    await add({ body: "second" });
    const list = await call(comments.GET, { params });
    expect(list.data.map((c: { body: string }) => c.body)).toEqual(["first", "second"]);
  });

  it("counts comments per ticket", async () => {
    await add({ body: "one" });
    await add({ body: "two" });
    await createTicket("JT", { title: "Quiet" });
    expect(await commentCounts("jt")).toEqual({ "JT-1": 2 });
  });

  it("rejects empty comments and unknown tickets", async () => {
    expect((await add({ body: "  " })).status).toBe(400);
    const unknown = await call(comments.GET, { params: { ticketKey: "JT-9" } });
    expect(unknown.status).toBe(404);
  });

  it.each([
    ["ticket", () => deleteTicket("JT-1")],
    ["project", () => deleteProject("JT")],
  ])("deletes comments along with their %s", async (_name, remove) => {
    await add({ body: "gone soon" });
    await remove();
    expect(await Comment.countDocuments()).toBe(0);
  });
});
