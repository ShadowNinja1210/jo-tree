import type { z } from "zod";
import { ApiError } from "@/lib/errors";
import { Comment, Project, Ticket } from "@/lib/models";
import { getProject } from "@/lib/projects";
import { type newTicket, type ticketChanges, ticketStatus } from "@/lib/schemas";
import { DEFAULT_TYPE, type TicketType } from "@/lib/ticket-fields";

const hidden = "-_id -__v";
const notFound = () => new ApiError(404, "Ticket not found");

// `lean` reads skip schema defaults, so a ticket made before types existed has none.
const typed = <T extends { type?: string | null }>(ticket: T) => ({
  ...ticket,
  type: (ticket.type ?? DEFAULT_TYPE) as TicketType,
});

export async function listTickets(projectKey: string, status?: string | null) {
  const project = await getProject(projectKey); // 404 for an unknown project
  const filter = status ? { status: ticketStatus.parse(status) } : {};
  const tickets = await Ticket.find({ projectKey: project.key, ...filter })
    .select(hidden)
    .sort({ number: 1 })
    .lean();
  return tickets.map(typed);
}

export async function getTicket(key: string) {
  const ticket = await Ticket.findOne({ key: key.toUpperCase() }).select(hidden).lean();
  if (!ticket) throw notFound();
  return typed(ticket);
}

export async function createTicket(projectKey: string, data: z.infer<typeof newTicket>) {
  await Ticket.init();
  // $inc is atomic, so two requests at once cannot get the same number.
  const project = await Project.findOneAndUpdate(
    { key: projectKey.toUpperCase() },
    { $inc: { lastTicketNumber: 1 } },
    { returnDocument: "after" },
  ).lean();
  if (!project) throw new ApiError(404, "Project not found");

  const number = project.lastTicketNumber;
  const key = `${project.key}-${number}`;
  await Ticket.create({ ...data, projectKey: project.key, number, key });
  return getTicket(key);
}

export async function updateTicket(key: string, changes: z.infer<typeof ticketChanges>) {
  const ticket = await Ticket.findOneAndUpdate(
    { key: key.toUpperCase() },
    { $set: changes },
    { returnDocument: "after" },
  )
    .select(hidden)
    .lean();
  if (!ticket) throw notFound();
  return typed(ticket);
}

export async function deleteTicket(key: string) {
  const { deletedCount } = await Ticket.deleteOne({ key: key.toUpperCase() });
  if (!deletedCount) throw notFound();
  await Comment.deleteMany({ ticketKey: key.toUpperCase() });
}
