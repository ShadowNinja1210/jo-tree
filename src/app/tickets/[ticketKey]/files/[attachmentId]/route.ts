import { notFound } from "next/navigation";
import { openAttachment } from "@/lib/attachments";
import { requireSession } from "@/lib/auth";
import { connectDatabase } from "@/lib/db";
import { ApiError } from "@/lib/errors";

type Context = { params: Promise<{ ticketKey: string; attachmentId: string }> };

/** An attached file for the web pages, which sign in with a cookie rather than a token. */
export async function GET(_request: Request, { params }: Context) {
  await requireSession();
  await connectDatabase();
  const { ticketKey, attachmentId } = await params;
  try {
    return await openAttachment(ticketKey, attachmentId);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}
