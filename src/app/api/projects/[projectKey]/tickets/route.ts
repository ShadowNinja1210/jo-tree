import { apiRoute, readBody } from "@/lib/api";
import { newTicket } from "@/lib/schemas";
import { createTicket, listTickets } from "@/lib/tickets";

type Params = { projectKey: string };

export const GET = apiRoute<Params>((request, { projectKey }) =>
  listTickets(projectKey, new URL(request.url).searchParams.get("status")),
);

export const POST = apiRoute<Params>(
  async (request, { projectKey }) => createTicket(projectKey, await readBody(request, newTicket)),
  201,
);
