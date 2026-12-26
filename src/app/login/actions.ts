"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { countAttempt, forgetAttempts } from "@/lib/login-attempts";
import {
  createSession,
  isPassword,
  loginProblem,
  SESSION_COOKIE,
  SESSION_SECONDS,
} from "@/lib/session";

type SignInState = { error?: string };

export async function signIn(_state: SignInState, form: FormData): Promise<SignInState> {
  const problem = loginProblem();
  if (problem) return { error: problem };

  // Vercel sets this header itself, so a visitor cannot choose their own address there.
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  let wait: number | undefined;
  try {
    wait = await countAttempt(ip);
  } catch (error) {
    console.error(error);
    return { error: "Could not reach the database. Try again." };
  }
  if (wait) {
    return { error: `Too many attempts. Try again in ${wait} ${wait === 1 ? "minute" : "minutes"}.` };
  }

  if (!isPassword(String(form.get("password") ?? ""))) {
    await new Promise((resolve) => setTimeout(resolve, 1000)); // slows down guessing
    return { error: "Wrong password" };
  }
  await forgetAttempts(ip);

  (await cookies()).set(SESSION_COOKIE, createSession(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  redirect("/");
}

export async function signOut() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
