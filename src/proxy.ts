import { type NextRequest, NextResponse } from "next/server";
import { isSession, SESSION_COOKIE } from "@/lib/session";

// Backstop for pages added later. Pages and actions still check for themselves.
export function proxy(request: NextRequest) {
  if (isSession(request.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

// The API has its own token check. The login page and the icons must stay reachable.
export const config = { matcher: ["/((?!api/|login$|_next/|favicon.ico|icon\\.svg$|apple-icon\\.png$).*)"] };
