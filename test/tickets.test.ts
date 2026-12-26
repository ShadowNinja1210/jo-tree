import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import * as project from "@/app/api/projects/[projectKey]/route";
import * as list from "@/app/api/projects/[projectKey]/tickets/route";
import * as projects from "@/app/api/projects/route";
import { Ticket } from "@/lib/models";
import * as one from "@/app/api/tickets/[ticketKey]/route";
import { call, clearTestDatabase } from "./helpers";

const inProject = { projectKey: "JT" };
const create = (body: unknown) => call(list.POST, { method: "POST", params: inProject, body });
const ticket = (ticketKey: string) => ({ params: { ticketKey } });

beforeEach(async () => {
  await clearTestDatabase();
  await call(projects.POST, { method: "POST", body: { key: "JT", name: "JoTree" } });
});
afterAll(() => mongoose.disconnect());

describe("tickets API", () => {
  it("numbers tickets per project and fills in defaults", async () => {
    const first = await create({ title: "Skeleton" });
    expect(first.status).toBe(201);
    expect(first.data).toMatchObject({ key: "JT-1", status: "seed", priority: "medium" });
    expect((await create({ title: "API" })).data.key).toBe("JT-2");
  });

  it("gives unique keys to tickets created at the same time", async () => {
    const made = await Promise.all([1, 2, 3, 4, 5].map((n) => create({ title: `t${n}` })));
    expect(new Set(made.map((r) => r.data.key)).size).toBe(5);
  });

  it("updates one field without resetting the others, and filters by status", async () => {
    await create({ title: "Board", priority: "high" });
    const moved = await call(one.PATCH, {
      method: "PATCH",
      body: { status: "growing" },
      ...ticket("JT-1"),
    });
    expect(moved.data).toMatchObject({ title: "Board", priority: "high", status: "growing" });

    const growing = await call(list.GET, { params: inProject, query: "?status=growing" });
    expect(growing.data).toHaveLength(1);
    const seed = await call(list.GET, { params: inProject, query: "?status=seed" });
    expect(seed.data).toHaveLength(0);
  });

  it("sets and changes the type, which is Task unless said otherwise", async () => {
    expect((await create({ title: "a" })).data.type).toBe("task");
    expect((await create({ title: "b", type: "bug" })).data.type).toBe("bug");
    const changed = await call(one.PATCH, {
      method: "PATCH",
      body: { type: "story" },
      ...ticket("JT-1"),
    });
    expect(changed.data).toMatchObject({ title: "a", type: "story" });
    expect((await create({ title: "c", type: "chore" })).status).toBe(400);
  });

  it("reads a ticket saved as urgent as highest, and no longer accepts urgent", async () => {
    await create({ title: "Old" });
    await Ticket.collection.updateOne({ key: "JT-1" }, { $set: { priority: "urgent" } });
    const changed = await call(one.PATCH, {
      method: "PATCH",
      body: { title: "Still old" },
      ...ticket("JT-1"),
    });
    expect(changed.data).toMatchObject({ title: "Still old", priority: "highest" });
    const all = await call(list.GET, { params: inProject });
    expect(all.data[0].priority).toBe("highest");
    expect((await create({ title: "New", priority: "urgent" })).status).toBe(400);
    expect((await create({ title: "Top", priority: "veryhigh" })).data.priority).toBe("veryhigh");
  });

  it("counts a ticket made before types existed as a Task", async () => {
    await create({ title: "old" });
    await Ticket.collection.updateOne({ key: "JT-1" }, { $unset: { type: "" } });
    expect((await call(one.GET, ticket("JT-1"))).data.type).toBe("task");
    expect((await call(list.GET, { params: inProject })).data).toMatchObject([{ type: "task" }]);
  });

  it("never reuses the key of a deleted ticket", async () => {
    await create({ title: "a" });
    expect((await call(one.DELETE, { method: "DELETE", ...ticket("JT-1") })).status).toBe(204);
    expect((await call(one.GET, ticket("JT-1"))).status).toBe(404);
    expect((await create({ title: "b" })).data.key).toBe("JT-2");
  });

  it("rejects bad input and unknown projects", async () => {
    expect((await create({ title: " " })).status).toBe(400);
    expect((await create({ title: "x", status: "done" })).status).toBe(400);
    const bad = await call(list.GET, { params: inProject, query: "?status=done" });
    expect(bad.status).toBe(400);
    const unknown = await call(list.GET, { params: { projectKey: "NOPE" } });
    expect(unknown.status).toBe(404);
  });

  it("removes a project's tickets along with it", async () => {
    await create({ title: "a" });
    await call(project.DELETE, { method: "DELETE", params: inProject });
    expect((await call(one.GET, ticket("JT-1"))).status).toBe(404);
  });
});
