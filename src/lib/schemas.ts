import { z } from "zod";
import { TICKET_PRIORITIES, TICKET_STATUSES } from "@/lib/ticket-fields";

const name = z.string().trim().min(1).max(100);
const title = z.string().trim().min(1).max(200);
const description = z.string().max(20_000);
// Goes into a GitHub URL, so only "owner/name" is allowed. A pasted repository link is trimmed to that.
const repo = z
  .string()
  .trim()
  .transform((value) => value.replace(/^https:\/\/github\.com\//, "").replace(/(\.git)?\/?$/, ""))
  .pipe(
    z.string().regex(/^$|^[A-Za-z0-9-]+\/(?!\.{1,2}$)[A-Za-z0-9._-]+$/, "Use owner/name, such as me/app"),
  );
const changesSomething = (body: object) => Object.keys(body).length > 0;

export const newProject = z.strictObject({
  key: z.string().regex(/^[A-Z][A-Z0-9]{1,9}$/, "2-10 capitals or digits, starting with a letter"),
  name,
  description: description.optional(),
  repo: repo.optional(),
});

export const projectChanges = z
  .strictObject({ name, description, repo })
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
