import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDatabase } from "@/lib/db";
import { ApiError } from "@/lib/errors";

const digest = (value: string) => createHash("sha256").update(value).digest();

function requireToken(request: Request) {
  const expected = process.env.JOTREE_API_TOKEN;
  // Fail closed: with no token configured, nobody gets in.
  if (!expected) throw new ApiError(503, "JOTREE_API_TOKEN is not set");

  const given = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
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

/** Wraps a route handler with the token check, database connection and error responses. */
export function apiRoute<P = Record<string, never>>(
  handler: (request: Request, params: P) => Promise<unknown>,
  status = 200,
) {
  return async (request: Request, context: Context<P>) => {
    try {
      requireToken(request);
      await connectDatabase();
      const data = await handler(request, await context.params);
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
