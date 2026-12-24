import type { z } from "zod";
import { Comment } from "@/lib/models";
import type { newComment } from "@/lib/schemas";
import { getTicket } from "@/lib/tickets";

export async function listComments(ticketKey: string) {
  const ticket = await getTicket(ticketKey); // 404 for an unknown ticket
  return Comment.find({ ticketKey: ticket.key })
    .select("-_id body createdAt")
    .sort({ createdAt: 1 })
    .lean();
}

export async function addComment(ticketKey: string, data: z.infer<typeof newComment>) {
  const { key, projectKey } = await getTicket(ticketKey);
  const { body, createdAt } = await Comment.create({ ...data, ticketKey: key, projectKey });
  return { body, createdAt };
}
