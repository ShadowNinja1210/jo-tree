import { GithubLogoIcon } from "@phosphor-icons/react/ssr";
import { notFound } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { Dialog } from "@/app/dialog";
import { Shell } from "@/app/shell";
import { requireSession } from "@/lib/auth";
import { buildStatuses } from "@/lib/builds";
import { commentCounts } from "@/lib/comments";
import { connectDatabase } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { commitCounts } from "@/lib/github";
import { getProject, listProjects } from "@/lib/projects";
import { listTickets } from "@/lib/tickets";
import { Board } from "./board";
import { CreateButton } from "./create-button";
import { RepoForm } from "./repo-form";
import { ShortcutKeys, ShortcutsButton } from "./shortcuts";
import { Toolbar } from "./toolbar";

export const dynamic = "force-dynamic";

// The board lives in the layout, so opening a ticket does not reload it.
export default async function ProjectLayout({
  params,
  children,
}: {
  params: Promise<{ projectKey: string }>;
  children: ReactNode;
}) {
  const { projectKey } = await params;
  await requireSession();
  await connectDatabase();
  const project = await getProject(projectKey).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  const [projects, tickets, comments] = await Promise.all([
    listProjects(),
    listTickets(project.key),
    commentCounts(project.key),
  ]);
  // Not awaited: the board shows first and the counts follow. No GitHub, no counts.
  const commits = commitCounts(project.repo ?? "", tickets).catch(() => ({}));
  const keys = tickets.map((ticket) => ticket.key);
  const builds = buildStatuses(project.repo ?? "", keys).catch(() => ({}));
  const cards = tickets.map(({ key, number, title, status, priority, updatedAt }) => ({
    key,
    number,
    title,
    status,
    priority,
    comments: comments[key] ?? 0,
    updatedAt: updatedAt.getTime(),
  }));

  const repoSettings = (className: string) => (
    <Dialog
      title="GitHub repository"
      triggerClass={`ghost repo mono ${className}`}
      trigger={
        <>
          <GithubLogoIcon size={14} aria-hidden />
          {project.repo || "Set repository"}
        </>
      }
    >
      <RepoForm projectKey={project.key} repo={project.repo ?? ""} />
    </Dialog>
  );

  return (
    <Shell
      projects={projects.map(({ key, name }) => ({ key, name }))}
      current={project.key}
      extra={
        <>
          {repoSettings("on-phone")}
          <ShortcutsButton />
        </>
      }
      header={
        <>
          <h1>{project.name}</h1>
          {repoSettings("on-desktop")}
          {/* These read the search text from the address, which needs a Suspense boundary. */}
          <Suspense>
            <Toolbar projectKey={project.key} projectName={project.name} />
          </Suspense>
        </>
      }
    >
      <ShortcutKeys />
      <main className="board-area">
        <Suspense>
          <Board
            projectKey={project.key}
            projectName={project.name}
            tickets={cards}
            commits={commits}
            builds={builds}
          />
        </Suspense>
      </main>
      <div className="bottom-bar">
        <CreateButton projectKey={project.key} projectName={project.name} />
      </div>
      {children}
    </Shell>
  );
}
