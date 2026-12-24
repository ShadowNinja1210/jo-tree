"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { connectDatabase } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { createProject } from "@/lib/projects";
import { newProject, newTicket, ticketChanges } from "@/lib/schemas";
import { createTicket, updateTicket } from "@/lib/tickets";

export type FormState = { error?: string; values?: Record<string, string> };

// The web app calls the ticket logic directly, so the browser never holds the API token.
async function run(work: () => Promise<unknown>): Promise<string | undefined> {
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

export async function moveTicket(ticketKey: string, status: string) {
  return run(() => updateTicket(ticketKey, ticketChanges.parse({ status })));
}
