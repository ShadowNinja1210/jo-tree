import { z } from "zod";
import { FILE_LIMIT } from "@/lib/file-limits";
import {
  DEFAULT_STAGES,
  STAGE_NAME_LIMIT,
  type StageNames,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  TICKET_TYPES,
} from "@/lib/ticket-fields";

// These messages are shown to the user as they are, so each one is a whole sentence.
const name = z
  .string()
  .trim()
  .min(1, "A project needs a name.")
  .max(100, "A project name can be up to 100 characters.");
const title = z
  .string()
  .trim()
  .min(1, "A ticket needs a title.")
  .max(200, "A title can be up to 200 characters.");
const description = z.string().max(20_000, "A description can be up to 20,000 characters.");
// The tile's two characters. Empty goes back to the ones from the name.
const icon = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^$|^[\p{L}\p{N}]{2}$/u, "An icon is two letters or numbers.");
// Projects with the same one are listed together. Empty takes a project out of its group.
const group = z.string().trim().max(40, "A group name can be up to 40 characters.");
// Goes into a GitHub URL, so only "owner/name" is allowed. A pasted repository link is trimmed to that.
const repo = z
  .string()
  .trim()
  .transform((value) => value.replace(/^https:\/\/github\.com\//, "").replace(/(\.git)?\/?$/, ""))
  .pipe(
    z.string().regex(/^$|^[A-Za-z0-9-]+\/(?!\.{1,2}$)[A-Za-z0-9._-]+$/, "Use owner/name, such as me/app."),
  );
const stage = z
  .string()
  .trim()
  .max(STAGE_NAME_LIMIT, `A stage name can be up to ${STAGE_NAME_LIMIT} characters.`)
  .optional();
export const ticketStatus = z.enum(TICKET_STATUSES, "Unknown status.");
// Replaces them all at once. An empty one is left out, which puts the default back.
const stageNames = z
  .strictObject({
    seed: stage,
    sapling: stage,
    growing: stage,
    tree: stage,
    pruning: stage,
    flowering: stage,
    dormant: stage,
    fallen: stage,
  })
  .transform((names): StageNames => Object.fromEntries(Object.entries(names).filter(([, value]) => value)));
// The stages in the order to show them.
const stages = z
  .array(ticketStatus)
  .refine((list) => new Set(list).size === list.length, "A stage can be listed only once.")
  .refine((list) => DEFAULT_STAGES.every((status) => list.includes(status)), "Seed, Sapling, Growing and Tree stay on.");
// Where the tickets of a stage being turned off go.
const moveTickets = z.strictObject({
  pruning: ticketStatus.optional(),
  flowering: ticketStatus.optional(),
  dormant: ticketStatus.optional(),
  fallen: ticketStatus.optional(),
});
const changesSomething = (body: object) => Object.keys(body).length > 0;

export const newProject = z.strictObject({
  key: z.string().regex(/^[A-Z][A-Z0-9]{1,9}$/, "A key is 2-10 capitals or digits, starting with a letter."),
  name,
  description: description.optional(),
  repo: repo.optional(),
  icon: icon.optional(),
  group: group.optional(),
});

export const projectChanges = z
  .strictObject({ name, description, repo, icon, group, stageNames, stages, treeNames: z.boolean(), moveTickets })
  .partial()
  .refine(changesSomething, "Nothing to change.");

export const signIn = z.strictObject({
  password: z.string().max(1000, "That password is too long."),
});

export const newComment = z.strictObject({
  body: z
    .string()
    .trim()
    .min(1, "Write a comment first.")
    .max(10_000, "A comment can be up to 10,000 characters."),
});

export const newAttachment = z.strictObject({
  name: z.string().trim().min(1, "A file needs a name.").max(200, "A file name can be up to 200 characters."),
  // A browser leaves this empty for a type it does not know.
  type: z
    .string()
    .max(200)
    .transform((value) => value.toLowerCase() || "application/octet-stream"),
  size: z
    .number()
    .int()
    .min(1, "That file is empty.")
    .max(FILE_LIMIT, "A file can be up to 10 MB."),
});

export const newTicket = z.strictObject({
  title,
  description: description.optional(),
  status: ticketStatus.optional(),
  priority: z.enum(TICKET_PRIORITIES, "Unknown priority.").optional(),
  type: z.enum(TICKET_TYPES, "Unknown type.").optional(),
});

export const ticketChanges = newTicket.partial().refine(changesSomething, "Nothing to change.");
