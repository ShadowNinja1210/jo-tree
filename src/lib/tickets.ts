import type { z } from "zod";
import { removeAttachments } from "@/lib/attachment-cleanup";
import { ApiError } from "@/lib/errors";
import { Comment, Project, Ticket } from "@/lib/models";
import { getProject } from "@/lib/projects";
import { type newTicket, type ticketChanges, ticketStatus } from "@/lib/schemas";
import {
  DEFAULT_TYPE,
  projectStages,
  shownStageName,
  type StageNames,
  type TicketPriority,
  type TicketStatus,
  type TicketType,
} from "@/lib/ticket-fields";

const hidden = "-_id -__v";
const notFound = () => new ApiError(404, "Ticket not found");

// `lean` reads skip schema defaults and checks, so older tickets are brought up to date here:
// one made before types existed has none, and "urgent" is now called "highest".
const current = <T extends { type?: string | null; priority?: string | null }>(ticket: T) => ({
  ...ticket,
  type: (ticket.type ?? DEFAULT_TYPE) as TicketType,
  priority: (ticket.priority === "urgent" ? "highest" : ticket.priority) as TicketPriority,
});

export async function listTickets(projectKey: string, status?: string | null) {
  const project = await getProject(projectKey); // 404 for an unknown project
  const filter = status ? { status: ticketStatus.parse(status) } : {};
  const tickets = await Ticket.find({ projectKey: project.key, ...filter })
    .select(hidden)
    .sort({ number: 1 })
    .lean();
  return tickets.map(current);
}

/** Every project's tickets, for the projects page. */
export async function listAllTickets() {
  const tickets = await Ticket.find().select(hidden).sort({ updatedAt: -1 }).lean();
  return tickets.map(current);
}

export async function getTicket(key: string) {
  const ticket = await Ticket.findOne({ key: key.toUpperCase() }).select(hidden).lean();
  if (!ticket) throw notFound();
  return current(ticket);
}

/** A ticket can only be put in a stage its project has turned on. */
async function checkStage(projectKey: string, status?: TicketStatus) {
  if (!status) return;
  const project = await getProject(projectKey);
  if (!project.stages.includes(status)) {
    const stage = shownStageName(status, project.stageNames as StageNames | undefined, project.treeNames ?? true);
    throw new ApiError(400, `${stage} is not turned on for this project.`);
  }
}

export async function createTicket(projectKey: string, data: z.infer<typeof newTicket>) {
  await Ticket.init();
  await checkStage(projectKey, data.status); // before a number is taken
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
  if (changes.status) await checkStage((await getTicket(key)).projectKey, changes.status);
  const ticket = await Ticket.findOneAndUpdate(
    { key: key.toUpperCase() },
    { $set: changes },
    { returnDocument: "after" },
  )
    .select(hidden)
    .lean();
  if (!ticket) throw notFound();
  return current(ticket);
}

export async function deleteTicket(key: string) {
  const { deletedCount } = await Ticket.deleteOne({ key: key.toUpperCase() });
  if (!deletedCount) throw notFound();
  await Comment.deleteMany({ ticketKey: key.toUpperCase() });
  await removeAttachments({ ticketKey: key.toUpperCase() });
}
