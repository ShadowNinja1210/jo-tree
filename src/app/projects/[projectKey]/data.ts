import { notFound } from "next/navigation";
import { cache } from "react";
import { connectDatabase } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { getProject, listProjects } from "@/lib/projects";
import { listTickets } from "@/lib/tickets";

// The project header and the board both need these. `cache` makes each one query per request.
export const loadProject = cache(async (projectKey: string) => {
  await connectDatabase();
  return getProject(projectKey).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
});

export const loadProjects = cache(async () => {
  await connectDatabase();
  return listProjects();
});

export const loadTickets = cache(async (projectKey: string) => {
  await connectDatabase();
  return listTickets(projectKey);
});
