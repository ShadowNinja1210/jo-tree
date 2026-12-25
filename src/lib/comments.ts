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

/** Comments per ticket for a whole project, in one query. */
export async function commentCounts(projectKey: string): Promise<Record<string, number>> {
  const groups = await Comment.aggregate<{ _id: string; count: number }>([
    { $match: { projectKey: projectKey.toUpperCase() } },
    { $group: { _id: "$ticketKey", count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(groups.map(({ _id, count }) => [_id, count]));
}

export async function addComment(ticketKey: string, data: z.infer<typeof newComment>) {
  const { key, projectKey } = await getTicket(ticketKey);
  const { body, createdAt } = await Comment.create({ ...data, ticketKey: key, projectKey });
  return { body, createdAt };
}
