import { apiRoute, readBody } from "@/lib/api";
import { ticketChanges } from "@/lib/schemas";
import { deleteTicket, getTicket, updateTicket } from "@/lib/tickets";

type Params = { ticketKey: string };

export const GET = apiRoute<Params>((_request, { ticketKey }) => getTicket(ticketKey));

export const PATCH = apiRoute<Params>(async (request, { ticketKey }) =>
  updateTicket(ticketKey, await readBody(request, ticketChanges)),
);

export const DELETE = apiRoute<Params>((_request, { ticketKey }) => deleteTicket(ticketKey));
