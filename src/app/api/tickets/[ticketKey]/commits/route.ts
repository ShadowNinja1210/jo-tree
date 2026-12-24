import { apiRoute } from "@/lib/api";
import { listTicketCommits } from "@/lib/github";

export const GET = apiRoute<{ ticketKey: string }>((_request, { ticketKey }) =>
  listTicketCommits(ticketKey),
);
