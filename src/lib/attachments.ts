import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import type { z } from "zod";
import { readStored, removeStored, storedSize, uploadLink } from "@/lib/blob";
import { ApiError } from "@/lib/errors";
import { FILE_LIMIT, STORAGE_LIMIT } from "@/lib/file-limits";
import { Attachment } from "@/lib/models";
import type { newAttachment } from "@/lib/schemas";
import { getTicket } from "@/lib/tickets";

// An upload that was never finished is cleared away after this long.
const STALE_MS = 60 * 60 * 1000;
// Only these open in the browser. Anything else could run script on our address, so it downloads.
const INLINE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/avif",
  "application/pdf",
]);

const notFound = () => new ApiError(404, "Attachment not found");
type Stored = { _id: unknown; name: string; type: string; size: number; createdAt: Date };
const shown = ({ _id, name, type, size, createdAt }: Stored) => ({ id: String(_id), name, type, size, createdAt });

async function find(ticketKey: string, id: string) {
  const attachment = mongoose.isValidObjectId(id)
    ? await Attachment.findOne({ _id: id, ticketKey: ticketKey.toUpperCase() })
    : null;
  if (!attachment) throw notFound();
  return attachment;
}

export async function listAttachments(ticketKey: string) {
  const ticket = await getTicket(ticketKey); // 404 for an unknown ticket
  const attachments = await Attachment.find({ ticketKey: ticket.key, ready: true }).sort({ createdAt: 1 }).lean();
  return attachments.map(shown);
}

/** Files per ticket for a whole project, in one query. */
export async function attachmentCounts(projectKey: string): Promise<Record<string, number>> {
  const groups = await Attachment.aggregate<{ _id: string; count: number }>([
    { $match: { projectKey: projectKey.toUpperCase(), ready: true } },
    { $group: { _id: "$ticketKey", count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(groups.map(({ _id, count }) => [_id, count]));
}

/** Step one of an upload: note the file and hand out a link to send it to. */
export async function startUpload(ticketKey: string, data: z.infer<typeof newAttachment>) {
  const { key, projectKey } = await getTicket(ticketKey);
  await clearStale().catch(console.error);

  const [used] = await Attachment.aggregate<{ total: number }>([
    { $group: { _id: null, total: { $sum: "$size" } } },
  ]);
  if ((used?.total ?? 0) + data.size > STORAGE_LIMIT) {
    throw new ApiError(507, "File storage is full. Delete some attachments first.");
  }

  const pathname = `attachments/${key}/${randomUUID()}`;
  const uploadUrl = await uploadLink(pathname, FILE_LIMIT);
  const { _id } = await Attachment.create({ ...data, pathname, ticketKey: key, projectKey });
  return { id: String(_id), uploadUrl };
}

/** Step two, once the file is sent: check it arrived, then show it on the ticket. */
export async function finishUpload(ticketKey: string, id: string) {
  const attachment = await find(ticketKey, id);
  const size = await storedSize(attachment.pathname);
  if (size === null) throw new ApiError(409, "The file has not been uploaded.");
  attachment.set({ size, ready: true });
  await attachment.save();
  return shown(attachment);
}

/** The file itself, with headers that keep unsafe types from opening as pages. */
export async function openAttachment(ticketKey: string, id: string) {
  const attachment = await find(ticketKey, id);
  const stream = attachment.ready ? await readStored(attachment.pathname) : null;
  if (!stream) throw notFound();

  const inline = INLINE_TYPES.has(attachment.type);
  const name = encodeURIComponent(attachment.name).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return new Response(stream, {
    headers: {
      "Content-Type": inline ? attachment.type : "application/octet-stream",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${name}`,
      "Content-Length": String(attachment.size),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-cache",
    },
  });
}

export async function deleteAttachment(ticketKey: string, id: string) {
  const attachment = await find(ticketKey, id);
  await removeStored([attachment.pathname]);
  await attachment.deleteOne();
}

async function clearStale() {
  const stale = await Attachment.find({ ready: false, createdAt: { $lt: new Date(Date.now() - STALE_MS) } }).lean();
  if (!stale.length) return;
  await removeStored(stale.map(({ pathname }) => pathname));
  await Attachment.deleteMany({ _id: { $in: stale.map(({ _id }) => _id) } });
}
