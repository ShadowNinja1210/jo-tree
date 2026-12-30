import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addProject,
  saveProject,
  removeProject,
  addTicket,
  moveTicket,
  postComment,
  removeTicket,
  changeTicket,
  saveStages,
  moveToGroup,
} from "@/app/actions";
import { listComments } from "@/lib/comments";
import { getProject } from "@/lib/projects";
import { createSession } from "@/lib/session";
import { getTicket } from "@/lib/tickets";
import { clearTestDatabase } from "./helpers";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
// A signed-in browser.
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: createSession() }) }),
}));

const form = (values: Record<string, string>) => {
  const data = new FormData();
  Object.entries(values).forEach(([name, value]) => data.set(name, value));
  return data;
};

// A created project redirects to its board, which Next.js does by throwing.
const createBoard = () =>
  expect(addProject({}, form({ key: "JT", name: "JoTree" }))).rejects.toThrow("NEXT_REDIRECT");

beforeEach(clearTestDatabase);
afterAll(() => mongoose.disconnect());

describe("web app actions", () => {
  it("creates a project and ticket, then moves the ticket", async () => {
    await expect(addProject({}, form({ key: "jt", name: "JoTree" }))).rejects.toMatchObject({
      digest: expect.stringContaining("/projects/JT"),
    });
    const ticket = form({ title: "Board", description: "", priority: "high" });
    expect(await addTicket("JT", {}, ticket)).toEqual({ key: "JT-1" });

    expect(await moveTicket("JT-1", "tree")).toBeUndefined();
    expect(await getTicket("JT-1")).toMatchObject({ status: "tree", priority: "high" });
  });

  it("creates a ticket in the column it was asked from", async () => {
    await createBoard();
    const ticket = { title: "Later", description: "", priority: "medium", status: "growing" };
    expect(await addTicket("JT", {}, form(ticket))).toEqual({ key: "JT-1" });
    expect(await getTicket("JT-1")).toMatchObject({ status: "growing" });
  });

  it("returns readable errors and keeps what was typed", async () => {
    const result = await addProject({}, form({ key: "1", name: "x" }));
    expect(result.error).toContain("capitals");
    expect(result.values).toEqual({ key: "1", name: "x", repo: "", icon: "" });
    expect(await moveTicket("JT-9", "tree")).toBe("Ticket not found");
    expect(await moveTicket("JT-9", "done")).toBe("Unknown status.");
  });

  it("says what is wrong in plain words", async () => {
    await createBoard();
    const blank = form({ title: "  ", description: "", priority: "low" });
    expect((await addTicket("JT", {}, blank)).error).toBe("A ticket needs a title.");
    expect((await saveProject("JT", {}, form({ name: "x", repo: "not a repo" }))).error).toBe(
      "Use owner/name, such as me/app.",
    );
    expect((await postComment("JT-1", {}, form({ body: " " }))).error).toBe(
      "Write a comment first.",
    );
  });
});

describe("settings", () => {
  it("moves dragged projects into a group and out again", async () => {
    await createBoard();
    await expect(addProject({}, form({ key: "SLB", name: "Bulb" }))).rejects.toThrow("NEXT_REDIRECT");
    expect(await moveToGroup(["JT", "SLB"], " IOT ")).toBeUndefined();
    expect((await getProject("JT")).group).toBe("IOT");
    expect((await getProject("SLB")).group).toBe("IOT");
    expect(await moveToGroup(["JT"], "")).toBeUndefined();
    expect((await getProject("JT")).group).toBeUndefined();
    expect(await moveToGroup(["JT"], "x".repeat(41))).toBe("A group name can be up to 40 characters.");
    expect(await moveToGroup(["NOPE"], "IOT")).toBe("Project not found");
  });

  it("saves the group, and keeps it when the form does not send one", async () => {
    await createBoard();
    const values = { name: "JoTree", repo: "" };
    expect((await saveProject("JT", {}, form({ ...values, group: "IOT" }))).saved?.group).toBe("IOT");
    expect((await saveProject("JT", {}, form(values))).saved?.group).toBe("IOT");
    expect((await saveProject("JT", {}, form({ ...values, group: "" }))).saved?.group).toBeUndefined();
  });

  it("renames a project and tidies a pasted repository link", async () => {
    await createBoard();
    const link = "https://github.com/me/app.git";
    expect(await saveProject("JT", {}, form({ name: " Jo Tree ", repo: link }))).toEqual({
      saved: { name: "Jo Tree", repo: "me/app", icon: "JT" },
    });
    expect((await saveProject("JT", {}, form({ name: " ", repo: "" }))).error).toBe(
      "A project needs a name.",
    );
  });
});

describe("deleting a project", () => {
  beforeEach(async () => {
    await createBoard();
    await addTicket("JT", {}, form({ title: "Old", description: "", priority: "low" }));
    await postComment("JT-1", {}, form({ body: "Hello" }));
  });

  it("does nothing until the key is typed", async () => {
    const result = await removeProject("JT", {}, form({ confirm: "XX" }));
    expect(result.error).toBe("Type JT to confirm.");
    expect((await getTicket("JT-1")).title).toBe("Old");
  });

  it("removes the project, its tickets and comments, then goes to the projects page", async () => {
    await expect(removeProject("JT", {}, form({ confirm: "jt" }))).rejects.toMatchObject({
      digest: expect.stringContaining("/?deleted=JT"),
    });
    await expect(getTicket("JT-1")).rejects.toThrow("Ticket not found");
    await expect(listComments("JT-1")).rejects.toThrow("Ticket not found");
    await createBoard(); // the key is free again
  });
});

describe("ticket page actions", () => {
  beforeEach(async () => {
    await createBoard();
    await addTicket("JT", {}, form({ title: "Old", description: "", priority: "low" }));
  });

  it("saves edits and comments, then deletes and returns to the board", async () => {
    const edits = { title: "New", description: "More", status: "growing", priority: "highest" };
    expect(await changeTicket("JT-1", edits)).toBeUndefined();
    expect(await changeTicket("JT-1", { title: "  " })).toBe("A ticket needs a title.");
    expect(await getTicket("JT-1")).toMatchObject(edits);

    expect(await postComment("JT-1", {}, form({ body: "Looks good" }))).toEqual({});
    expect(await listComments("JT-1")).toMatchObject([{ body: "Looks good" }]);

    await expect(removeTicket("JT-1", {})).rejects.toThrow("NEXT_REDIRECT");
    await expect(getTicket("JT-1")).rejects.toThrow("Ticket not found");
  });
});

describe("stage settings", () => {
  const four = ["seed", "sapling", "growing", "tree"];

  it("stores the order and the project's own names, and drops the empty ones", async () => {
    await createBoard();
    const stages = ["sapling", "seed", "growing", "pruning", "tree"];
    const names = { seed: " Backlog ", sapling: "", growing: "Doing", tree: "  " };
    expect(await saveStages("JT", { stages, stageNames: names, treeNames: false, moveTickets: {} })).toEqual({
      saved: { stages, names: { seed: "Backlog", growing: "Doing" }, treeNames: false },
    });
    expect((await getProject("JT")).stageNames).toEqual({ seed: "Backlog", growing: "Doing" });
  });

  it("says why it saved nothing, and moves tickets when told where", async () => {
    await createBoard();
    const long = await saveStages("JT", { stageNames: { seed: "x".repeat(21) } });
    expect(long.error).toBe("A stage name can be up to 20 characters.");

    await saveStages("JT", { stages: [...four, "pruning"] });
    await addTicket("JT", {}, form({ title: "One", description: "", priority: "low", status: "pruning" }));
    expect((await saveStages("JT", { stages: four, moveTickets: {} })).error).toBe(
      "1 ticket is in Pruning. Say where to move them.",
    );
    await saveStages("JT", { stages: four, moveTickets: { pruning: "sapling" } });
    expect((await getTicket("JT-1")).status).toBe("sapling");
  });
});
