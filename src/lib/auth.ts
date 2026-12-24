import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isSession, SESSION_COOKIE } from "@/lib/session";

/** Every page and action of the web app calls this before touching data. */
export async function requireSession() {
  if (!isSession((await cookies()).get(SESSION_COOKIE)?.value)) redirect("/login");
}
