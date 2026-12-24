import { apiRoute, readBody } from "@/lib/api";
import { deleteProject, getProject, updateProject } from "@/lib/projects";
import { projectChanges } from "@/lib/schemas";

type Params = { projectKey: string };

export const GET = apiRoute<Params>((_request, { projectKey }) => getProject(projectKey));

export const PATCH = apiRoute<Params>(async (request, { projectKey }) =>
  updateProject(projectKey, await readBody(request, projectChanges)),
);

export const DELETE = apiRoute<Params>((_request, { projectKey }) => deleteProject(projectKey));
