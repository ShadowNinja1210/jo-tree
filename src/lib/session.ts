import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "jotree_session";
export const SESSION_SECONDS = 30 * 24 * 60 * 60;

const digest = (value: string) => createHash("sha256").update(value).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

/** Returns what is missing from the configuration, so a half-set-up app lets nobody in. */
export function loginProblem(): string | undefined {
  if ((process.env.JOTREE_PASSWORD?.length ?? 0) < 12) {
    return "Set JOTREE_PASSWORD (at least 12 characters).";
  }
  if ((process.env.JOTREE_SESSION_SECRET?.length ?? 0) < 32) {
    return "Set JOTREE_SESSION_SECRET (at least 32 characters).";
  }
}

export function isPassword(given: string) {
  return !loginProblem() && same(given, process.env.JOTREE_PASSWORD!);
}

// The password is part of the signature, so changing it signs everyone out.
function sign(expires: number) {
  return createHmac("sha256", process.env.JOTREE_SESSION_SECRET!)
    .update(`${expires}.${digest(process.env.JOTREE_PASSWORD!).toString("hex")}`)
    .digest("hex");
}

export function createSession(now = Date.now()) {
  const expires = now + SESSION_SECONDS * 1000;
  return `${expires}.${sign(expires)}`;
}

export function isSession(value: string | undefined, now = Date.now()) {
  if (!value || loginProblem()) return false;
  const [expires, signature, ...rest] = value.split(".");
  if (rest.length || !signature || !(Number(expires) > now)) return false;
  return same(signature, sign(Number(expires)));
}
