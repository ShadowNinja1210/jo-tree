import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import * as one from "@/app/api/projects/[projectKey]/route";
import * as all from "@/app/api/projects/route";
import * as tickets from "@/app/api/projects/[projectKey]/tickets/route";
import * as ticket from "@/app/api/tickets/[ticketKey]/route";
import { call, clearTestDatabase } from "./helpers";

const create = (body: unknown) => call(all.POST, { method: "POST", body });
const params = { projectKey: "JT" };

beforeEach(clearTestDatabase);
afterAll(() => mongoose.disconnect());

describe("projects API", () => {
  it("starts with four stages and keeps the chosen ones in their order", async () => {
    const created = await create({ key: "JT", name: "JoTree" });
    expect(created.data.stages).toEqual(["seed", "sapling", "growing", "tree"]);
    expect(created.data.treeNames).toBe(true);
    const change = (body: object) => call(one.PATCH, { method: "PATCH", params, body });

    const order = ["seed", "sapling", "dormant", "growing", "pruning", "tree"];
    expect((await change({ stages: order, treeNames: false })).data).toMatchObject({ stages: order, treeNames: false });
    expect((await call(all.GET)).data[0].stages).toEqual(order);
    expect((await change({ stages: ["seed", "sapling", "growing", "pruning"] })).status).toBe(400); // no Tree
    expect((await change({ stages: [...order, "seed"] })).status).toBe(400);
    expect((await change({ stages: [...order, "rotting"] })).status).toBe(400);
  });

  it("refuses two stages with one name, in either set of names", async () => {
    await create({ key: "JT", name: "JoTree" });
    const change = (body: object) => call(one.PATCH, { method: "PATCH", params, body });

    const twice = await change({ stageNames: { seed: "sapling" } });
    expect(twice).toMatchObject({ status: 400, data: { error: "Two stages cannot both be called Sapling." } });
    expect((await change({ stageNames: { seed: "To do" } })).status).toBe(200);
    expect((await change({ treeNames: false })).status).toBe(400); // Sapling would be "To do" as well
    // A name held by a stage that is off only matters once it is turned on.
    expect((await change({ stageNames: { growing: "Pruning" } })).status).toBe(200);
    expect((await change({ stages: ["seed", "sapling", "growing", "pruning", "tree"] })).status).toBe(400);
  });

  it("moves a stage's tickets before turning it off, or changes nothing", async () => {
    await create({ key: "JT", name: "JoTree" });
    const change = (body: object) => call(one.PATCH, { method: "PATCH", params, body });
    const add = (status: string) => call(tickets.POST, { method: "POST", params, body: { title: status, status } });
    const statuses = async () => (await call(tickets.GET, { params })).data.map((t: { status: string }) => t.status);
    const four = ["seed", "sapling", "growing", "tree"];

    expect((await add("pruning")).status).toBe(400); // not on yet
    await change({ stages: [...four, "pruning", "dormant"] });
    expect((await add("pruning")).data.key).toBe("JT-1"); // the refused one took no number
    await add("dormant");

    const refused = await change({ stages: four, moveTickets: { pruning: "growing" } });
    expect(refused).toMatchObject({ status: 409, data: { error: "1 ticket is in Dormant. Say where to move them." } });
    expect((await change({ stages: four, moveTickets: { pruning: "growing", dormant: "pruning" } })).status).toBe(400);
    expect(await statuses()).toEqual(["pruning", "dormant"]);

    const moved = await change({ stages: four, moveTickets: { pruning: "growing", dormant: "sapling" } });
    expect(moved.data.stages).toEqual(four);
    expect(await statuses()).toEqual(["growing", "sapling"]);

    const refusedMove = await call(ticket.PATCH, { method: "PATCH", params: { ticketKey: "JT-1" }, body: { status: "fallen" } });
    expect(refusedMove).toMatchObject({ status: 400, data: { error: "Fallen is not turned on for this project." } });
  });

  it("creates, reads, updates and deletes a project", async () => {
    const created = await create({ key: "JT", name: "JoTree" });
    expect(created.status).toBe(201);
    expect(created.data).toMatchObject({ key: "JT", name: "JoTree", description: "" });

    expect((await call(all.GET)).data).toHaveLength(1);

    const updated = await call(one.PATCH, { method: "PATCH", params, body: { name: "Tree" } });
    expect(updated.data.name).toBe("Tree");

    expect((await call(one.DELETE, { method: "DELETE", params })).status).toBe(204);
    expect((await call(one.GET, { params })).status).toBe(404);
  });

  it("gives each project two characters, from the name unless chosen", async () => {
    const created = await create({ key: "JT", name: "Jo Tree" });
    expect(created.data.icon).toBe("JT");

    const change = (body: object) => call(one.PATCH, { method: "PATCH", params, body });
    expect((await change({ name: "Smart Board" })).data.icon).toBe("SB");
    expect((await change({ icon: "x1" })).data.icon).toBe("X1");
    expect((await change({ name: "Jojo" })).data.icon).toBe("X1");
    expect((await change({ icon: "" })).data.icon).toBe("JO");
    expect((await change({ icon: "abc" })).status).toBe(400);
    expect((await call(all.GET)).data[0].icon).toBe("JO");
  });

  it("puts a project in a group and takes it out again", async () => {
    const created = await create({ key: "JT", name: "JoTree" });
    expect(created.data.group).toBeUndefined();
    expect((await create({ key: "SLB", name: "Bulb", group: " IOT " })).data.group).toBe("IOT");

    const change = (body: object) => call(one.PATCH, { method: "PATCH", params, body });
    expect((await change({ group: "iot" })).data.group).toBe("IOT"); // joins the one that is there
    expect((await change({ name: "Tree" })).data.group).toBe("IOT");
    expect((await change({ group: "" })).data.group).toBeUndefined();
    expect((await change({ group: "x".repeat(41) })).status).toBe(400);
  });

  it("rejects bad input and duplicate keys", async () => {
    expect((await create({ key: "jt", name: "x" })).status).toBe(400);
    expect((await create({ key: "JT" })).status).toBe(400);
    await create({ key: "JT", name: "JoTree" });
    expect((await create({ key: "JT", name: "Again" })).status).toBe(409);
    const change = await call(one.PATCH, { method: "PATCH", params, body: { key: "NEW" } });
    expect(change.status).toBe(400);
  });
});
