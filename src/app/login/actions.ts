"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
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

  if (!isPassword(String(form.get("password") ?? ""))) {
    await new Promise((resolve) => setTimeout(resolve, 1000)); // slows down guessing
    return { error: "Wrong password" };
  }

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
