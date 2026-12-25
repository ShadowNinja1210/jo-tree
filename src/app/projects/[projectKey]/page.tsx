import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { commentCounts } from "@/lib/comments";
import { connectDatabase } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { commitCounts } from "@/lib/github";
import { getProject } from "@/lib/projects";
import { listTickets } from "@/lib/tickets";
import { Board } from "./board";
import { NewTicketForm } from "./new-ticket-form";
import { RepoForm } from "./repo-form";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params }: { params: Promise<{ projectKey: string }> }) {
  const { projectKey } = await params;
  await requireSession();
  await connectDatabase();
  const project = await getProject(projectKey).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  const [tickets, comments] = await Promise.all([
    listTickets(project.key),
    commentCounts(project.key),
  ]);
  // Not awaited: the board shows first and the counts follow. No GitHub, no counts.
  const commits = commitCounts(project.repo ?? "", tickets).catch(() => ({}));

  return (
    <main className="wide">
      <p>
        <Link href="/">← Projects</Link>
      </p>
      <h1>
        {project.key} · {project.name}
      </h1>
      <RepoForm projectKey={project.key} repo={project.repo ?? ""} />
      <NewTicketForm projectKey={project.key} />
      <Board
        tickets={tickets.map(({ key, title, status, priority }) => ({
          key,
          title,
          status,
          priority,
          comments: comments[key] ?? 0,
        }))}
        commits={commits}
      />
    </main>
  );
}
