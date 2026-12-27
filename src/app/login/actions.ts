"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { ApiError } from "@/lib/errors";
import { SESSION_COOKIE, SESSION_SECONDS } from "@/lib/session";
import { startSession } from "@/lib/sign-in";

type SignInState = { error?: string };

export async function signIn(_state: SignInState, form: FormData): Promise<SignInState> {
  let session: string;
  try {
    session = await startSession(String(form.get("password") ?? ""), await headers());
  } catch (error) {
    if (error instanceof ApiError) return { error: error.message };
    console.error(error);
    return { error: "Could not reach the database. Try again." };
  }

  (await cookies()).set(SESSION_COOKIE, session, {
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
