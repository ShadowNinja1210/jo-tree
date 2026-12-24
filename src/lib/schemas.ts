import { z } from "zod";
import { TICKET_PRIORITIES, TICKET_STATUSES } from "@/lib/ticket-fields";

const name = z.string().trim().min(1).max(100);
const title = z.string().trim().min(1).max(200);
const description = z.string().max(20_000);
const changesSomething = (body: object) => Object.keys(body).length > 0;

export const newProject = z.strictObject({
  key: z.string().regex(/^[A-Z][A-Z0-9]{1,9}$/, "2-10 capitals or digits, starting with a letter"),
  name,
  description: description.optional(),
});

export const projectChanges = z
  .strictObject({ name, description })
  .partial()
  .refine(changesSomething, "Nothing to change");

export const newComment = z.strictObject({ body: z.string().trim().min(1).max(10_000) });

export const ticketStatus = z.enum(TICKET_STATUSES);

export const newTicket = z.strictObject({
  title,
  description: description.optional(),
  status: ticketStatus.optional(),
  priority: z.enum(TICKET_PRIORITIES).optional(),
});

export const ticketChanges = newTicket.partial().refine(changesSomething, "Nothing to change");
