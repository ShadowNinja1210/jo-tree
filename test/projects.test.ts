import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import * as one from "@/app/api/projects/[projectKey]/route";
import * as all from "@/app/api/projects/route";
import { call, clearTestDatabase } from "./helpers";

const create = (body: unknown) => call(all.POST, { method: "POST", body });
const params = { projectKey: "JT" };

beforeEach(clearTestDatabase);
afterAll(() => mongoose.disconnect());

describe("projects API", () => {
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

  it("rejects bad input and duplicate keys", async () => {
    expect((await create({ key: "jt", name: "x" })).status).toBe(400);
    expect((await create({ key: "JT" })).status).toBe(400);
    await create({ key: "JT", name: "JoTree" });
    expect((await create({ key: "JT", name: "Again" })).status).toBe(409);
    const change = await call(one.PATCH, { method: "PATCH", params, body: { key: "NEW" } });
    expect(change.status).toBe(400);
  });
});
