import { apiRoute, readBody } from "@/lib/api";
import { signIn } from "@/lib/schemas";
import { SESSION_SECONDS } from "@/lib/session";
import { startSession } from "@/lib/sign-in";

// The app signs in here. No token is needed: the password is what is being checked.
export const POST = apiRoute(
  async (request) => {
    const { password } = await readBody(request, signIn);
    const now = Date.now();
    const token = await startSession(password, request.headers, now);
    return { token, expiresAt: new Date(now + SESSION_SECONDS * 1000).toISOString() };
  },
  201,
  { open: true },
);
