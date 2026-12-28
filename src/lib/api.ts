import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDatabase } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { isSession } from "@/lib/session";

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Lets in the API token (the MCP server) or a signed-in session (the app). */
function requireToken(request: Request) {
  const given = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (isSession(given)) return;

  const expected = process.env.JOTREE_API_TOKEN;
  // Fail closed: with no token configured, nobody gets in.
  if (!expected) throw new ApiError(503, "JOTREE_API_TOKEN is not set");

  if (!given || !timingSafeEqual(digest(given), digest(expected))) {
    throw new ApiError(401, "Missing or wrong API token");
  }
}

export async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const body: unknown = await request.json().catch(() => {
    throw new ApiError(400, "Body must be valid JSON");
  });
  return schema.parse(body);
}

type Context<P> = { params: Promise<P> };

/**
 * Wraps a route handler with the token check, database connection and error responses.
 * `open` skips the check, for the one route that hands out a session.
 */
export function apiRoute<P = Record<string, never>>(
  handler: (request: Request, params: P) => Promise<unknown>,
  status = 200,
  { open = false } = {},
) {
  return async (request: Request, context: Context<P>) => {
    try {
      if (!open) requireToken(request);
      await connectDatabase();
      const data = await handler(request, await context.params);
      if (data instanceof Response) return data; // a file, sent as it is
      if (data === undefined) return new NextResponse(null, { status: 204 });
      return NextResponse.json(data, { status });
    } catch (error) {
      if (error instanceof ApiError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      if (error instanceof z.ZodError) {
        return NextResponse.json({ error: z.prettifyError(error) }, { status: 400 });
      }
      console.error(error);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  };
}
