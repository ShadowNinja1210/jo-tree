import type { z } from "zod";
import { removeAttachments } from "@/lib/attachment-cleanup";
import { ApiError } from "@/lib/errors";
import { type Hue, nextHue } from "@/lib/hues";
import { Comment, Project, Ticket } from "@/lib/models";
import { iconFromName } from "@/lib/project-icon";
import { forgetImage } from "@/lib/project-image";
import type { newProject, projectChanges } from "@/lib/schemas";
import { projectStages, sharedStageName, shownStageName, type StageNames, type TicketStatus } from "@/lib/ticket-fields";

const hidden = "-_id -__v -lastTicketNumber";
const notFound = () => new ApiError(404, "Project not found");

/**
 * Everything that reads a project gets the two characters to show. A picture is given as the
 * last part of its path, which is only good for telling one picture from the next.
 */
const withIcon = <
  T extends {
    key: string;
    name: string;
    icon?: string | null;
    image?: string | null;
    stages?: string[] | null;
    treeNames?: boolean | null;
  },
>(
  project: T,
) => ({
  ...project,
  stages: projectStages(project),
  treeNames: project.treeNames ?? true,
  icon: project.icon || iconFromName(project.name, project.key),
  image: project.image?.split("/").pop(),
});

type StageChanges = Pick<z.infer<typeof projectChanges>, "stages" | "stageNames" | "treeNames" | "moveTickets">;

/**
 * Checks a change to a project's stages, then moves the tickets out of any stage being turned
 * off. Everything is checked first, so a refusal moves nothing.
 */
async function changeStages(key: string, { stages, stageNames, treeNames, moveTickets }: StageChanges) {
  const project = await getProject(key);
  const next = stages ?? project.stages;
  const names = stageNames ?? (project.stageNames as StageNames | undefined);
  const shared = sharedStageName(next, names, treeNames ?? project.treeNames);
  if (shared) throw new ApiError(400, `Two stages cannot both be called ${shared}.`);

  const moves: [TicketStatus, TicketStatus][] = [];
  for (const from of project.stages.filter((status) => !next.includes(status))) {
    const count = await Ticket.countDocuments({ projectKey: project.key, status: from });
    if (!count) continue;
    // Only the four that stay on cannot be turned off, so there is a choice for each of the others.
    const to = moveTickets?.[from as keyof NonNullable<StageChanges["moveTickets"]>];
    if (!to) {
      const counted = count === 1 ? "1 ticket is" : `${count} tickets are`;
      const stage = shownStageName(from, project.stageNames as StageNames | undefined, project.treeNames ?? true);
      throw new ApiError(409, `${counted} in ${stage}. Say where to move them.`);
    }
    if (!next.includes(to)) throw new ApiError(400, "Tickets can only move to a stage that stays on.");
    moves.push([from, to]);
  }
  for (const [from, to] of moves) {
    await Ticket.updateMany({ projectKey: project.key, status: from }, { $set: { status: to } });
  }
}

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
  const { icon, group, moveTickets, ...rest } = changes;
  if (rest.stages || rest.stageNames || rest.treeNames !== undefined || moveTickets) {
    await changeStages(key, { ...rest, moveTickets });
  }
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
