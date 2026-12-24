import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { addProject, addTicket, moveTicket } from "@/app/actions";
import { getTicket } from "@/lib/tickets";
import { clearTestDatabase } from "./helpers";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const form = (values: Record<string, string>) => {
  const data = new FormData();
  Object.entries(values).forEach(([name, value]) => data.set(name, value));
  return data;
};

beforeEach(clearTestDatabase);
afterAll(() => mongoose.disconnect());

describe("web app actions", () => {
  it("creates a project and ticket, then moves the ticket", async () => {
    expect(await addProject({}, form({ key: "jt", name: "JoTree" }))).toEqual({});
    const ticket = form({ title: "Board", description: "", priority: "high" });
    expect(await addTicket("JT", {}, ticket)).toEqual({});

    expect(await moveTicket("JT-1", "tree")).toBeUndefined();
    expect(await getTicket("JT-1")).toMatchObject({ status: "tree", priority: "high" });
  });

  it("returns readable errors and keeps what was typed", async () => {
    const result = await addProject({}, form({ key: "1", name: "x" }));
    expect(result.error).toContain("capitals");
    expect(result.values).toEqual({ key: "1", name: "x" });
    expect(await moveTicket("JT-9", "tree")).toBe("Ticket not found");
    expect(await moveTicket("JT-9", "done")).toContain("status");
  });
});
