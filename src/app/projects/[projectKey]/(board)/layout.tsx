import { type ReactNode, Suspense } from "react";
import { attachmentCounts } from "@/lib/attachments";
import { requireSession } from "@/lib/auth";
import { buildStatuses } from "@/lib/builds";
import { commentCounts } from "@/lib/comments";
import { commitCounts } from "@/lib/github";
import { Board } from "../board";
import { CreateButton } from "../create-button";
import { loadProject, loadTickets } from "../data";

// The board lives in the layout, so opening a ticket does not reload it.
export default async function BoardLayout({
  params,
  children,
}: {
  params: Promise<{ projectKey: string }>;
  children: ReactNode;
}) {
  const { projectKey } = await params;
  await requireSession();
  const project = await loadProject(projectKey);
  const [tickets, comments, files] = await Promise.all([
    loadTickets(project.key),
    commentCounts(project.key),
    attachmentCounts(project.key),
  ]);
  // Not awaited: the board shows first and the counts follow. No GitHub, no counts.
  const commits = commitCounts(project.repo ?? "", tickets).catch(() => ({}));
  const keys = tickets.map((ticket) => ticket.key);
  const builds = buildStatuses(project.repo ?? "", keys).catch(() => ({}));
  const cards = tickets.map(({ key, number, title, status, priority, type, updatedAt }) => ({
    key,
    number,
    title,
    status,
    priority,
    type,
    comments: comments[key] ?? 0,
    files: files[key] ?? 0,
    updatedAt: updatedAt.getTime(),
  }));

  return (
    <>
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
    </>
  );
}
