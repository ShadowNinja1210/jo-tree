import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as image from "@/app/api/projects/[projectKey]/image/route";
import { removeProjectImage, setProjectImage } from "@/lib/project-image";
import { createProject, deleteProject, getProject } from "@/lib/projects";
import { clearTestDatabase } from "./helpers";

// Stands in for Vercel Blob: a map from path to file contents.
const store = vi.hoisted(() => new Map<string, Buffer>());
vi.mock("@/lib/blob", () => ({
  storeFile: async (pathname: string, bytes: Buffer) => void store.set(pathname, bytes),
  readStored: async (pathname: string) =>
    store.has(pathname) ? new Response(new Uint8Array(store.get(pathname)!)).body : null,
  removeStored: async (pathnames: string[]) => pathnames.forEach((pathname) => store.delete(pathname)),
}));

const png = Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), Buffer.from("picture")]);
const open = (authorization = "Bearer test-token") =>
  image.GET(new Request("http://test/api", { headers: { authorization } }), {
    params: Promise.resolve({ projectKey: "jt" }),
  });

beforeEach(async () => {
  store.clear();
  await clearTestDatabase();
  await createProject({ key: "JT", name: "JoTree" });
});
afterAll(() => mongoose.disconnect());

describe("project images", () => {
  it("shows the picture without giving away where it is kept", async () => {
    await setProjectImage("jt", png);
    const { image: version } = await getProject("JT");
    expect(version).toMatch(/^[0-9a-f-]{36}$/);
    const response = await open();
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(Buffer.from(await response.arrayBuffer())).toEqual(png);
    expect((await open("")).status).toBe(401);
  });

  it("refuses anything that is not a small PNG, JPG or WebP", async () => {
    await expect(setProjectImage("JT", Buffer.from("<svg/>"))).rejects.toThrow("PNG, JPG or WebP");
    await expect(setProjectImage("JT", Buffer.concat([png, Buffer.alloc(600 * 1024)]))).rejects.toThrow("too large");
    await expect(setProjectImage("NO", png)).rejects.toThrow("not found");
    expect(store.size).toBe(0);
  });

  it("keeps only the newest file, and none once removed or deleted", async () => {
    await setProjectImage("JT", png);
    await setProjectImage("JT", png);
    expect(store.size).toBe(1);
    await removeProjectImage("JT");
    expect(store.size).toBe(0);
    expect((await open()).status).toBe(404);
    await setProjectImage("JT", png);
    await deleteProject("JT");
    expect(store.size).toBe(0);
  });
});
