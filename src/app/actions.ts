"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { deleteAttachment, finishUpload, startUpload } from "@/lib/attachments";
import { requireSession } from "@/lib/auth";
import { addComment } from "@/lib/comments";
import { connectDatabase } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { removeProjectImage, setProjectImage } from "@/lib/project-image";
import { createProject, deleteProject, updateProject } from "@/lib/projects";
import { newAttachment, newComment, newProject, newTicket, projectChanges, ticketChanges } from "@/lib/schemas";
import { type StageNames, TICKET_STATUSES } from "@/lib/ticket-fields";
import { createTicket, deleteTicket, updateTicket } from "@/lib/tickets";

/** `saved` is what Settings stored, which may be tidier than what was typed. */
export type SettingsState = FormState & { saved?: { name: string; repo: string; icon: string; group?: string } };

export type StagesState = FormState & { saved?: StageNames };

/** `key` is the ticket a form just created. */
export type FormState = { error?: string; values?: Record<string, string>; key?: string };

// The web app calls the ticket logic directly, so the browser never holds the API token.
async function run(work: () => Promise<unknown>): Promise<string | undefined> {
  await requireSession(); // outside try, so the redirect is not swallowed
  try {
    await connectDatabase();
    await work();
    revalidatePath("/", "layout");
  } catch (error) {
    if (error instanceof ApiError) return error.message;
    if (error instanceof z.ZodError) return error.issues.map((issue) => issue.message).join(" ");
    console.error(error);
    return "Something went wrong. Please try again.";
  }
}

const field = (form: FormData, name: string) => String(form.get(name) ?? "");

export async function addProject(_state: FormState, form: FormData): Promise<FormState> {
  const values = {
    key: field(form, "key").trim().toUpperCase(),
    name: field(form, "name"),
    repo: field(form, "repo"),
    icon: field(form, "icon"),
    ...(form.has("group") && { group: field(form, "group") }),
  };
  const error = await run(() => createProject(newProject.parse(values)));
  if (error) return { error, values };
  redirect(`/projects/${values.key}`); // straight to the new board
}

/** The name, icon, group and repository in Settings. The key never changes. */
export async function saveProject(
  projectKey: string,
  _state: SettingsState,
  form: FormData,
): Promise<SettingsState> {
  const values = {
    name: field(form, "name"),
    repo: field(form, "repo"),
    icon: field(form, "icon"),
    ...(form.has("group") && { group: field(form, "group") }),
  };
  let saved: SettingsState["saved"];
  const error = await run(async () => {
    const project = await updateProject(projectKey, projectChanges.parse(values));
    const { name, repo, icon, group } = project;
    saved = { name, repo: repo ?? "", icon, ...(group && { group }) };
  });
  return error ? { error, values } : { saved };
}

/** Dragged into a group on the projects page or sidebar. An empty name takes them out. */
export async function moveToGroup(projectKeys: string[], group: string) {
  return run(async () => {
    const changes = projectChanges.parse({ group });
    for (const key of projectKeys) await updateProject(key, changes);
  });
}

/** The picture in Settings, already cropped by the browser. */
export async function saveImage(projectKey: string, form: FormData) {
  return run(async () => {
    const file = form.get("image");
    if (!(file instanceof Blob)) throw new ApiError(400, "Choose an image.");
    await setProjectImage(projectKey, Buffer.from(await file.arrayBuffer()));
  });
}

export async function removeImage(projectKey: string) {
  return run(() => removeProjectImage(projectKey));
}

/** The column names in Settings. An empty box goes back to the default. */
export async function saveStageNames(
  projectKey: string,
  _state: StagesState,
  form: FormData,
): Promise<StagesState> {
  const values = Object.fromEntries(TICKET_STATUSES.map((status) => [status, field(form, status)]));
  let saved: StageNames | undefined;
  const error = await run(async () => {
    const project = await updateProject(projectKey, projectChanges.parse({ stageNames: values }));
    saved = (project.stageNames ?? {}) as StageNames;
  });
  return error ? { error, values } : { saved };
}

/** Deletes the board, its tickets and their comments. The key has to be typed to confirm. */
export async function removeProject(
  projectKey: string,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const key = projectKey.toUpperCase();
  const values = { confirm: field(form, "confirm").trim().toUpperCase() };
  const error = await run(async () => {
    // Checked here too: the disabled button only helps the person using the page.
    if (values.confirm !== key) throw new ApiError(400, `Type ${key} to confirm.`);
    await deleteProject(key);
  });
  if (error) return { error, values };
  redirect(`/?deleted=${key}`); // the projects page says what went
}

export async function addTicket(
  projectKey: string,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const values = {
    title: field(form, "title"),
    description: field(form, "description"),
    priority: field(form, "priority"),
    // A column's Create button names its column.
    ...(form.has("status") && { status: field(form, "status") }),
    // The inline box has no type, so the default applies.
    ...(form.has("type") && { type: field(form, "type") }),
  };
  let key: string | undefined;
  const error = await run(async () => {
    key = (await createTicket(projectKey, newTicket.parse(values))).key;
  });
  return error ? { error, values } : { key };
}

/** Saves whichever fields are given. */
export async function changeTicket(ticketKey: string, changes: Record<string, string>) {
  return run(() => updateTicket(ticketKey, ticketChanges.parse(changes)));
}

export async function removeTicket(ticketKey: string, _state: FormState): Promise<FormState> {
  const error = await run(() => deleteTicket(ticketKey));
  if (error) return { error };
  // Ticket keys are the project key, a dash and a number. The board says what went.
  const key = ticketKey.toUpperCase();
  redirect(`/projects/${key.split("-")[0]}?deleted=${key}`);
}

export async function postComment(
  ticketKey: string,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const values = { body: field(form, "body") };
  const error = await run(() => addComment(ticketKey, newComment.parse(values)));
  return error ? { error, values } : {};
}

/** Step one of attaching a file: a link for the browser to send it to. */
export async function startFile(ticketKey: string, file: { name: string; type: string; size: number }) {
  let upload: { id: string; uploadUrl: string } | undefined;
  const error = await run(async () => {
    upload = await startUpload(ticketKey, newAttachment.parse(file));
  });
  return { error, upload };
}

export async function finishFile(ticketKey: string, id: string) {
  return run(() => finishUpload(ticketKey, id));
}

export async function removeFile(ticketKey: string, id: string) {
  return run(() => deleteAttachment(ticketKey, id));
}

export async function moveTicket(ticketKey: string, status: string) {
  return run(() => updateTicket(ticketKey, ticketChanges.parse({ status })));
}
