import { attachmentCounts } from "@/lib/attachments";
import { buildStatuses, type Build } from "@/lib/builds";
import { commentCounts } from "@/lib/comments";
import { commitCounts } from "@/lib/github";
import { getProject } from "@/lib/projects";
import { listTickets } from "@/lib/tickets";

/** What a board's cards show besides the ticket itself. No GitHub, no commits or builds. */
export async function projectActivity(projectKey: string) {
  const project = await getProject(projectKey); // 404 for an unknown project
  const tickets = await listTickets(project.key);
  const repo = project.repo ?? "";
  const keys = tickets.map((ticket) => ticket.key);
  const [comments, files, commits, builds] = await Promise.all([
    commentCounts(project.key),
    attachmentCounts(project.key),
    commitCounts(repo, tickets).catch((): Record<string, number> => ({})),
    buildStatuses(repo, keys).catch((): Record<string, Build> => ({})),
  ]);
  return { comments, files, commits, builds };
}
