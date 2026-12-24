import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { connectDatabase } from "@/lib/db";
import { ApiError } from "@/lib/errors";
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
  const tickets = await listTickets(project.key);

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
        tickets={tickets.map(({ key, title, status, priority }) => ({ key, title, status, priority }))}
      />
    </main>
  );
}
