import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as item from "@/app/api/tickets/[ticketKey]/attachments/[attachmentId]/route";
import * as list from "@/app/api/tickets/[ticketKey]/attachments/route";
import { attachmentCounts } from "@/lib/attachments";
import { Attachment } from "@/lib/models";
import { createProject, deleteProject } from "@/lib/projects";
import { FILE_LIMIT, STORAGE_LIMIT } from "@/lib/file-limits";
import { createTicket, deleteTicket } from "@/lib/tickets";
import { call, clearTestDatabase } from "./helpers";

// Stands in for Vercel Blob: a map from path to file contents.
const store = vi.hoisted(() => new Map<string, string>());
const broken = vi.hoisted(() => ({ remove: false }));
vi.mock("@/lib/blob", () => ({
  uploadLink: async (pathname: string) => `https://blob.test/${pathname}`,
  storedSize: async (pathname: string) => store.get(pathname)?.length ?? null,
  readStored: async (pathname: string) =>
    store.has(pathname) ? new Response(store.get(pathname)).body : null,
  storeFile: async (pathname: string, bytes: Buffer) => void store.set(pathname, bytes.toString()),
  removeStored: async (pathnames: string[]) => {
    if (broken.remove) throw new Error("store unreachable");
    pathnames.forEach((pathname) => store.delete(pathname));
  },
}));

const params = { ticketKey: "JT-1" };
const file = { name: "notes.txt", type: "text/plain", size: 5 };
const start = (body: unknown) => call(list.POST, { method: "POST", params, body });
const one = (id: string) => ({ ticketKey: "JT-1", attachmentId: id });
const finish = (id: string) => call(item.POST, { method: "POST", params: one(id) });
const names = async () => (await call(list.GET, { params })).data.map((a: { name: string }) => a.name);
const open = (id: string, headers: HeadersInit = { authorization: "Bearer test-token" }) =>
  item.GET(new Request("http://test/api", { headers }), { params: Promise.resolve(one(id)) });

/** A file that has been started, sent to the store and finished. */
async function upload(body = file, contents = "hello") {
  const { data } = await start(body);
  store.set(data.uploadUrl.replace("https://blob.test/", ""), contents);
  await finish(data.id);
  return data.id as string;
}

beforeEach(async () => {
  store.clear();
  broken.remove = false;
  await clearTestDatabase();
  await createProject({ key: "JT", name: "JoTree" });
  await createTicket("JT", { title: "Attachments" });
});
afterAll(() => mongoose.disconnect());

describe("attachments API", () => {
  it("shows a file only once it has arrived", async () => {
    const started = await start(file);
    expect(started.status).toBe(201);
    expect((await finish(started.data.id)).status).toBe(409);
    expect(await names()).toEqual([]);

    store.set(started.data.uploadUrl.replace("https://blob.test/", ""), "hello, world");
    expect((await finish(started.data.id)).data).toMatchObject({ name: "notes.txt", size: 12 });
    expect(await names()).toEqual(["notes.txt"]);
  });

  it("counts the files that have arrived, per ticket", async () => {
    await upload();
    await upload();
    await start(file); // never sent
    expect(await attachmentCounts("jt")).toEqual({ "JT-1": 2 });
  });

  it.each([
    ["too big", { ...file, size: FILE_LIMIT + 1 }],
    ["empty", { ...file, size: 0 }],
    ["nameless", { ...file, name: " " }],
  ])("rejects a file that is %s", async (_why, body) => {
    expect((await start(body)).status).toBe(400);
  });

  it("stops before the store is full", async () => {
    await upload();
    await Attachment.updateMany({}, { size: STORAGE_LIMIT - 4 });
    expect((await start(file)).status).toBe(507);
  });

  it("clears away uploads that were never finished", async () => {
    const { data } = await start(file);
    await Attachment.collection.updateMany({}, { $set: { createdAt: new Date(0) } });
    await start(file);
    expect((await finish(data.id)).status).toBe(404);
  });

  it.each([
    ["image/png", "image/png", "inline"],
    ["application/pdf", "application/pdf", "inline"],
    ["text/html", "application/octet-stream", "attachment"],
    ["image/svg+xml", "application/octet-stream", "attachment"],
    ["", "application/octet-stream", "attachment"],
  ])("sends a %j file as %s, %s", async (type, sent, disposition) => {
    const response = await open(await upload({ ...file, name: "a (1).x", type }));
    expect(response.headers.get("content-type")).toBe(sent);
    expect(response.headers.get("content-disposition")).toBe(`${disposition}; filename*=UTF-8''a%20%281%29.x`);
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(await response.text()).toBe("hello");
  });

  it("needs sign-in, and only opens a file through its own ticket", async () => {
    const id = await upload();
    expect((await open(id, {})).status).toBe(401);
    await createTicket("JT", { title: "Other" });
    const elsewhere = await call(item.GET, { params: { ticketKey: "JT-2", attachmentId: id } });
    expect(elsewhere.status).toBe(404);
    expect((await call(item.GET, { params: one("nonsense") })).status).toBe(404);
  });

  it.each([
    ["ticket", () => deleteTicket("JT-1")],
    ["project", () => deleteProject("JT")],
  ])("deletes files along with their %s", async (_name, remove) => {
    await upload();
    await remove();
    expect(store.size).toBe(0);
    expect(await Attachment.countDocuments()).toBe(0);
  });

  it("still deletes the ticket when the store is down, and removes the file later", async () => {
    await upload();
    broken.remove = true;
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    await deleteTicket("JT-1");
    expect(store.size).toBe(1);

    broken.remove = false;
    await createTicket("JT", { title: "Next" });
    await call(list.POST, { method: "POST", params: { ticketKey: "JT-2" }, body: file });
    expect(store.size).toBe(0);
    expect(await Attachment.countDocuments()).toBe(1); // only the new one
  });

  it("deletes the file along with its record", async () => {
    const id = await upload();
    expect((await call(item.DELETE, { method: "DELETE", params: one(id) })).status).toBe(204);
    expect(store.size).toBe(0);
    expect(await names()).toEqual([]);
  });
});
