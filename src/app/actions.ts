"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { addComment } from "@/lib/comments";
import { connectDatabase } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { createProject, updateProject } from "@/lib/projects";
import { newComment, newProject, newTicket, projectChanges, ticketChanges } from "@/lib/schemas";
import { createTicket, deleteTicket, updateTicket } from "@/lib/tickets";

export type FormState = { error?: string; values?: Record<string, string> };

// The web app calls the ticket logic directly, so the browser never holds the API token.
async function run(work: () => Promise<unknown>): Promise<string | undefined> {
  await requireSession(); // outside try, so the redirect is not swallowed
  try {
    await connectDatabase();
    await work();
    revalidatePath("/", "layout");
  } catch (error) {
    if (error instanceof ApiError) return error.message;
    if (error instanceof z.ZodError) return z.prettifyError(error);
    console.error(error);
    return "Something went wrong. Please try again.";
  }
}

const field = (form: FormData, name: string) => String(form.get(name) ?? "");

export async function addProject(_state: FormState, form: FormData): Promise<FormState> {
  const values = { key: field(form, "key").trim().toUpperCase(), name: field(form, "name") };
  const error = await run(() => createProject(newProject.parse(values)));
  return error ? { error, values } : {};
}

export async function saveRepo(
  projectKey: string,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const values = { repo: field(form, "repo") };
  const error = await run(() => updateProject(projectKey, projectChanges.parse(values)));
  return error ? { error, values } : {};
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
  };
  const error = await run(() => createTicket(projectKey, newTicket.parse(values)));
  return error ? { error, values } : {};
}

export async function saveTicket(
  ticketKey: string,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const values = {
    title: field(form, "title"),
    description: field(form, "description"),
    status: field(form, "status"),
    priority: field(form, "priority"),
  };
  const error = await run(() => updateTicket(ticketKey, ticketChanges.parse(values)));
  return error ? { error, values } : {};
}

export async function removeTicket(ticketKey: string, _state: FormState): Promise<FormState> {
  const error = await run(() => deleteTicket(ticketKey));
  if (error) return { error };
  // Ticket keys are the project key, a dash and a number.
  redirect(`/projects/${ticketKey.split("-")[0]}`);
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

export async function moveTicket(ticketKey: string, status: string) {
  return run(() => updateTicket(ticketKey, ticketChanges.parse({ status })));
}
