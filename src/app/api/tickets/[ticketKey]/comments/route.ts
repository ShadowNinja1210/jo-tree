import { apiRoute, readBody } from "@/lib/api";
import { addComment, listComments } from "@/lib/comments";
import { newComment } from "@/lib/schemas";

type Params = { ticketKey: string };

export const GET = apiRoute<Params>((_request, { ticketKey }) => listComments(ticketKey));

export const POST = apiRoute<Params>(
  async (request, { ticketKey }) => addComment(ticketKey, await readBody(request, newComment)),
  201,
);
