import { ApiError } from "@/lib/errors";
import { countAttempt, forgetAttempts } from "@/lib/login-attempts";
import { createSession, isPassword, loginProblem } from "@/lib/session";

/** Checks the password for the website and for the app, and returns a new session. */
export async function startSession(password: string, requestHeaders: Headers, now = Date.now()) {
  const problem = loginProblem();
  if (problem) throw new ApiError(503, problem);

  // Vercel sets this header itself, so a visitor cannot choose their own address there.
  const ip = requestHeaders.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const wait = await countAttempt(ip);
  if (wait) {
    throw new ApiError(429, `Too many attempts. Try again in ${wait} ${wait === 1 ? "minute" : "minutes"}.`);
  }

  if (!isPassword(password)) {
    await new Promise((resolve) => setTimeout(resolve, 1000)); // slows down guessing
    throw new ApiError(401, "Wrong password");
  }
  await forgetAttempts(ip);
  return createSession(now);
}
