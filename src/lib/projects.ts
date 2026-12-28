import type { z } from "zod";
import { removeAttachments } from "@/lib/attachment-cleanup";
import { ApiError } from "@/lib/errors";
import { type Hue, nextHue } from "@/lib/hues";
import { Comment, Project, Ticket } from "@/lib/models";
import { iconFromName } from "@/lib/project-icon";
import { forgetImage } from "@/lib/project-image";
import type { newProject, projectChanges } from "@/lib/schemas";

const hidden = "-_id -__v -lastTicketNumber";
const notFound = () => new ApiError(404, "Project not found");

/**
 * Everything that reads a project gets the two characters to show. A picture is given as the
 * last part of its path, which is only good for telling one picture from the next.
 */
const withIcon = <T extends { key: string; name: string; icon?: string | null; image?: string | null }>(
  project: T,
) => ({
  ...project,
  icon: project.icon || iconFromName(project.name, project.key),
  image: project.image?.split("/").pop(),
});

/** The spelling another project already uses for this group, so "iot" joins "IOT". */
async function groupName(group: string, key: string) {
  const others = await Project.find({ key: { $ne: key }, group: { $exists: true } }).select("group").lean();
  return others.find((other) => other.group!.toLowerCase() === group.toLowerCase())?.group ?? group;
}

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
  return projects.map((project) => ({ ...withIcon(project), hue: (project.hue ?? given.get(project.key)!) as Hue }));
}

export async function getProject(key: string) {
  const project = await Project.findOne({ key: key.toUpperCase() }).select(hidden).lean();
  if (!project) throw notFound();
  return withIcon(project);
}

export async function createProject(data: z.infer<typeof newProject>) {
  await Project.init(); // the unique index must exist before we rely on it
  try {
    // An icon that the name gives anyway is not stored, so it follows a rename.
    const icon = data.icon === iconFromName(data.name, data.key) ? undefined : data.icon || undefined;
    const group = data.group ? await groupName(data.group, data.key) : undefined;
    await Project.create({ ...data, icon, group, hue: nextHue((await listProjects()).map(({ hue }) => hue)) });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      throw new ApiError(409, `Project ${data.key} already exists`);
    }
    throw error;
  }
  return getProject(data.key);
}

export async function updateProject(key: string, changes: z.infer<typeof projectChanges>) {
  const { icon, group, ...rest } = changes;
  const set: Record<string, unknown> = { ...rest };
  const unset: Record<string, 1> = {};
  if (icon !== undefined) {
    const name = rest.name ?? (await getProject(key)).name;
    if (!icon || icon === iconFromName(name, key.toUpperCase())) unset.icon = 1;
    else set.icon = icon;
  }
  if (group !== undefined) {
    if (group) set.group = await groupName(group, key.toUpperCase());
    else unset.group = 1;
  }
  const update = { $set: set, ...(Object.keys(unset).length > 0 && { $unset: unset }) };
  const project = await Project.findOneAndUpdate({ key: key.toUpperCase() }, update, { returnDocument: "after" })
    .select(hidden)
    .lean();
  if (!project) throw notFound();
  return withIcon(project);
}

/** Deletes the project and all of its tickets, comments and files. */
export async function deleteProject(key: string) {
  const deleted = await Project.findOneAndDelete({ key: key.toUpperCase() }).lean();
  if (!deleted) throw notFound();
  await forgetImage(deleted.image);
  await Ticket.deleteMany({ projectKey: key.toUpperCase() });
  await Comment.deleteMany({ projectKey: key.toUpperCase() });
  await removeAttachments({ projectKey: key.toUpperCase() });
}
