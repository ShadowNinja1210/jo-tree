import mongoose from "mongoose";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as actions from "@/app/actions";
import { signIn } from "@/app/login/actions";
import LoginPage from "@/app/login/page";
import Home from "@/app/page";
import BoardLayout from "@/app/projects/[projectKey]/(board)/layout";
import ProjectPage, { generateMetadata as boardTitle } from "@/app/projects/[projectKey]/(board)/page";
import TicketPage, {
  generateMetadata as ticketTitle,
} from "@/app/projects/[projectKey]/(board)/tickets/[ticketKey]/page";
import ProjectLayout from "@/app/projects/[projectKey]/layout";
import SettingsPage, {
  generateMetadata as settingsTitle,
} from "@/app/projects/[projectKey]/settings/page";
import OldTicketPage from "@/app/tickets/[ticketKey]/page";
import { ATTEMPT_LIMIT, countAttempt } from "@/lib/login-attempts";
import { Comment, LoginAttempt, Project, Ticket } from "@/lib/models";
import { createProject } from "@/lib/projects";
import { createSession, isSession, SESSION_COOKIE, SESSION_SECONDS } from "@/lib/session";
import { createTicket } from "@/lib/tickets";
import { config, proxy } from "@/proxy";
import { clearTestDatabase } from "./helpers";

const jar = vi.hoisted(() => ({
  value: undefined as string | undefined,
  ip: "203.0.113.1",
  set: vi.fn(),
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": jar.ip }),
  cookies: async () => ({
    get: () => (jar.value ? { value: jar.value } : undefined),
    set: jar.set,
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

beforeEach(async () => {
  jar.value = undefined;
  jar.ip = "203.0.113.1";
  jar.set.mockClear();
  await clearTestDatabase();
  await createProject({ key: "JT", name: "JoTree" });
  await createTicket("JT", { title: "Private" });
});
afterEach(() => vi.unstubAllEnvs());
afterAll(() => mongoose.disconnect());

const form = (values: Record<string, string>) => {
  const data = new FormData();
  Object.entries(values).forEach(([name, value]) => data.set(name, value));
  return data;
};

describe("sessions", () => {
  it("accepts its own cookie until it expires", () => {
    const session = createSession(0);
    expect(isSession(session, 1)).toBe(true);
    expect(isSession(session, SESSION_SECONDS * 1000 + 1)).toBe(false);
  });

  it("rejects a tampered cookie, and every cookie after a password change", () => {
    const session = createSession();
    const [expires, signature] = session.split(".");
    expect(isSession(`${Number(expires) + 1}.${signature}`)).toBe(false);
    expect(isSession("nonsense")).toBe(false);
    vi.stubEnv("JOTREE_PASSWORD", "a-different-password");
    expect(isSession(session)).toBe(false);
  });
});

describe("signing in", () => {
  it("sets a cookie only for the right password", async () => {
    expect(await signIn({}, form({ password: "wrong" }))).toEqual({ error: "Wrong password" });
    expect(jar.set).not.toHaveBeenCalled();
    await expect(signIn({}, form({ password: "test-password-only" }))).rejects.toThrow(
      "NEXT_REDIRECT",
    );
    expect(jar.set.mock.calls[0][0]).toBe(SESSION_COOKIE);
  });

  it("stops an address after ten tries, right password or not, for 15 minutes", async () => {
    const right = form({ password: "test-password-only" });
    for (let i = 0; i < ATTEMPT_LIMIT; i++) expect(await countAttempt(jar.ip)).toBeUndefined();
    expect((await signIn({}, right)).error).toBe("Too many attempts. Try again in 15 minutes.");
    expect(jar.set).not.toHaveBeenCalled();

    const later = Date.now() + 15 * 60_000 + 1000;
    expect(await countAttempt(jar.ip, later)).toBeUndefined();
  });

  it("keeps each address's tries apart, and forgets them after signing in", async () => {
    for (let i = 0; i < ATTEMPT_LIMIT; i++) await countAttempt("198.51.100.7");
    await countAttempt(jar.ip);
    await expect(signIn({}, form({ password: "test-password-only" }))).rejects.toThrow("NEXT_REDIRECT");
    expect(await LoginAttempt.find().lean()).toMatchObject([{ ip: "198.51.100.7" }]);
  });

  it("sends someone already signed in to the projects page", async () => {
    jar.value = createSession();
    await expect(LoginPage()).rejects.toMatchObject({ digest: expect.stringContaining(";/;") });
  });

  it("lets nobody in while no password is set", async () => {
    vi.stubEnv("JOTREE_PASSWORD", "");
    expect((await signIn({}, form({ password: "" }))).error).toContain("JOTREE_PASSWORD");
    expect(jar.set).not.toHaveBeenCalled();
  });
});

describe("a signed-out visitor", () => {
  it.each([
    ["project list", () => Home()],
    ["board title", () => boardTitle({ params: Promise.resolve({ projectKey: "JT" }) })],
    ["settings title", () => settingsTitle({ params: Promise.resolve({ projectKey: "JT" }) })],
    ["ticket title", () => ticketTitle({ params: Promise.resolve({ projectKey: "JT", ticketKey: "JT-1" }) })],
    ["project header", () => ProjectLayout({ params: Promise.resolve({ projectKey: "JT" }), children: null })],
    ["board", () => BoardLayout({ params: Promise.resolve({ projectKey: "JT" }), children: null })],
    ["settings", () => SettingsPage({ params: Promise.resolve({ projectKey: "JT" }) })],
    ["board page", () => ProjectPage()],
    ["ticket panel", () => TicketPage({ params: Promise.resolve({ projectKey: "JT", ticketKey: "JT-1" }) })],
    ["old ticket address", () => OldTicketPage({ params: Promise.resolve({ ticketKey: "JT-1" }) })],
  ])("cannot read the %s", async (_name, open) => {
    await expect(open()).rejects.toThrow("NEXT_REDIRECT");
  });

  it("cannot change anything through the web actions", async () => {
    const attempts = [
      actions.addProject({}, form({ key: "NEW", name: "x" })),
      actions.addTicket("JT", {}, form({ title: "x", priority: "low" })),
      actions.moveTicket("JT-1", "tree"),
      actions.changeTicket("JT-1", { title: "x" }),
      actions.removeTicket("JT-1", {}),
      actions.postComment("JT-1", {}, form({ body: "x" })),
      actions.saveProject("JT", {}, form({ name: "x", repo: "me/app" })),
      actions.removeProject("JT", {}, form({ confirm: "JT" })),
    ];
    for (const attempt of attempts) await expect(attempt).rejects.toThrow("NEXT_REDIRECT");

    expect(await Project.countDocuments()).toBe(1);
    expect(await Ticket.find().lean()).toMatchObject([{ title: "Private", status: "seed" }]);
    expect(await Comment.countDocuments()).toBe(0);
  });

  it("is sent to the login page by the proxy", () => {
    const response = proxy(new NextRequest("http://test/projects/JT"));
    expect(response.headers.get("location")).toBe("http://test/login");
    const covered = new RegExp(`^${config.matcher[0]}$`);
    for (const path of ["/", "/projects/JT", "/tickets/JT-1", "/login-help"]) {
      expect(covered.test(path), path).toBe(true);
    }
    for (const path of ["/login", "/api/health", "/_next/static/x.js"]) {
      expect(covered.test(path), path).toBe(false);
    }
  });
});
