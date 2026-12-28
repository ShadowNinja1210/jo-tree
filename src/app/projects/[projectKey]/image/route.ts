import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { connectDatabase } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { openProjectImage } from "@/lib/project-image";

/** For the web pages, which sign in with a cookie. */
export async function GET(_request: Request, { params }: { params: Promise<{ projectKey: string }> }) {
  await requireSession();
  await connectDatabase();
  try {
    return await openProjectImage((await params).projectKey);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}
