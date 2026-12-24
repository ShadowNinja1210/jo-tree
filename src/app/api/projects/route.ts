import { apiRoute, readBody } from "@/lib/api";
import { createProject, listProjects } from "@/lib/projects";
import { newProject } from "@/lib/schemas";

export const GET = apiRoute(() => listProjects());

export const POST = apiRoute(
  async (request) => createProject(await readBody(request, newProject)),
  201,
);
