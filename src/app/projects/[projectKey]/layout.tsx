import { GithubLogoIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { ProjectTile, Shell } from "@/app/shell";
import { requireSession } from "@/lib/auth";
import type { StageNames } from "@/lib/ticket-fields";
import { loadProject, loadProjects, loadTickets } from "./data";
import { StagesProvider } from "./stages";
import { ProjectTabs } from "./tabs";
import { Toolbar } from "./toolbar";

export const dynamic = "force-dynamic";

// The top bar, sidebar and project header, shared by the board and the settings.
export default async function ProjectLayout({
  params,
  children,
}: {
  params: Promise<{ projectKey: string }>;
  children: ReactNode;
}) {
  const { projectKey } = await params;
  await requireSession();
  const project = await loadProject(projectKey);
  const [projects, tickets] = await Promise.all([loadProjects(), loadTickets(project.key)]);
  // Dropped work is neither done nor still to do.
  const counted = tickets.filter((ticket) => ticket.status !== "fallen").length;
  const counts = project.stages.filter((status) => status !== "fallen").map((status) => ({
    status,
    count: tickets.filter((ticket) => ticket.status === status).length,
  }));
  const { hue } = projects.find(({ key }) => key === project.key)!;
  const done = counts.find(({ status }) => status === "tree")?.count ?? 0;

  return (
    <StagesProvider
      stages={project.stages}
      names={{ ...(project.stageNames as StageNames | undefined) }}
      treeNames={project.treeNames}
    >
      <Shell
        projects={projects.map(({ key, name, icon, image, hue, group }) => ({ key, name, icon, image, hue, group }))}
        current={project.key}
        tools={
          // These read the search text from the address, which needs a Suspense boundary.
          <Suspense>
            <Toolbar projectKey={project.key} projectName={project.name} />
          </Suspense>
        }
      >
        <div className="project-head on-desktop">
          <ProjectTile project={{ ...project, hue }} large />
          <h1 title={project.name}>{project.name}</h1>
          {project.repo ? (
            <a className="repo mono" href={`https://github.com/${project.repo}`} target="_blank" rel="noreferrer">
              <GithubLogoIcon size={16} aria-hidden />
              {project.repo}
            </a>
          ) : (
            <Link className="repo" href={`/projects/${project.key}/settings`}>
              <GithubLogoIcon size={16} aria-hidden />
              Set repository
            </Link>
          )}
          <span className="done-count">
            {done} of {counted} done
          </span>
          <span className="progress" aria-hidden>
            {counts.map(
              ({ status, count }) =>
                count > 0 && <span key={status} data-stage={status} style={{ flexGrow: count }} />,
            )}
          </span>
        </div>
        <Suspense>
          <ProjectTabs projectKey={project.key} />
        </Suspense>
        {children}
      </Shell>
    </StagesProvider>
  );
}
