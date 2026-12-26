import type { z } from "zod";
import { ApiError } from "@/lib/errors";
import { type Hue, nextHue } from "@/lib/hues";
import { Comment, Project, Ticket } from "@/lib/models";
import type { newProject, projectChanges } from "@/lib/schemas";

const hidden = "-_id -__v -lastTicketNumber";
const notFound = () => new ApiError(404, "Project not found");

export async function listProjects() {
  const projects = await Project.find().select(hidden).sort({ key: 1 }).lean();
  // Older projects have no colour stored, so they take one in the order they were made.
  const used: string[] = projects.flatMap((project) => project.hue ?? []);
  const given = new Map<string, Hue>();
  for (const project of [...projects].sort((a, b) => +a.createdAt - +b.createdAt)) {
    if (project.hue) continue;
    const hue = nextHue(used);
    used.push(hue);
    given.set(project.key, hue);
  }
  return projects.map((project) => ({ ...project, hue: (project.hue ?? given.get(project.key)!) as Hue }));
}

export async function getProject(key: string) {
  const project = await Project.findOne({ key: key.toUpperCase() }).select(hidden).lean();
  if (!project) throw notFound();
  return project;
}

export async function createProject(data: z.infer<typeof newProject>) {
  await Project.init(); // the unique index must exist before we rely on it
  try {
    await Project.create({ ...data, hue: nextHue((await listProjects()).map(({ hue }) => hue)) });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      throw new ApiError(409, `Project ${data.key} already exists`);
    }
    throw error;
  }
  return getProject(data.key);
}

export async function updateProject(key: string, changes: z.infer<typeof projectChanges>) {
  const project = await Project.findOneAndUpdate(
    { key: key.toUpperCase() },
    { $set: changes },
    { returnDocument: "after" },
  )
    .select(hidden)
    .lean();
  if (!project) throw notFound();
  return project;
}

/** Deletes the project and all of its tickets and comments. */
export async function deleteProject(key: string) {
  const { deletedCount } = await Project.deleteOne({ key: key.toUpperCase() });
  if (!deletedCount) throw notFound();
  await Ticket.deleteMany({ projectKey: key.toUpperCase() });
  await Comment.deleteMany({ projectKey: key.toUpperCase() });
}
