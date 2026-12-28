import { apiRoute, readBody } from "@/lib/api";
import { listAttachments, startUpload } from "@/lib/attachments";
import { newAttachment } from "@/lib/schemas";

type Params = { ticketKey: string };

export const GET = apiRoute<Params>((_request, { ticketKey }) => listAttachments(ticketKey));

export const POST = apiRoute<Params>(
  async (request, { ticketKey }) => startUpload(ticketKey, await readBody(request, newAttachment)),
  201,
);
