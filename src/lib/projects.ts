import type { z } from "zod";
import { ApiError } from "@/lib/errors";
import { Comment, Project, Ticket } from "@/lib/models";
import type { newProject, projectChanges } from "@/lib/schemas";

const hidden = "-_id -__v -lastTicketNumber";
const notFound = () => new ApiError(404, "Project not found");

export function listProjects() {
  return Project.find().select(hidden).sort({ key: 1 }).lean();
}

export async function getProject(key: string) {
  const project = await Project.findOne({ key: key.toUpperCase() }).select(hidden).lean();
  if (!project) throw notFound();
  return project;
}

export async function createProject(data: z.infer<typeof newProject>) {
  await Project.init(); // the unique index must exist before we rely on it
  try {
    await Project.create(data);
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
