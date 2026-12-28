import { apiRoute } from "@/lib/api";
import { deleteAttachment, finishUpload, openAttachment } from "@/lib/attachments";

type Params = { ticketKey: string; attachmentId: string };

export const GET = apiRoute<Params>((_request, { ticketKey, attachmentId }) =>
  openAttachment(ticketKey, attachmentId),
);

// Says the file has been sent to the link that POST handed out.
export const POST = apiRoute<Params>((_request, { ticketKey, attachmentId }) =>
  finishUpload(ticketKey, attachmentId),
);

export const DELETE = apiRoute<Params>((_request, { ticketKey, attachmentId }) =>
  deleteAttachment(ticketKey, attachmentId),
);
