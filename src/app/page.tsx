import { requireSession } from "@/lib/auth";
import { connectDatabase } from "@/lib/db";
import { listAllTickets } from "@/lib/tickets";
import { GrowthMark } from "./growth-mark";
import { NewProject } from "./new-project";
import { ProjectCards } from "./project-cards";
import { loadProjects } from "./projects/[projectKey]/data";
import { Shell } from "./shell";

export const dynamic = "force-dynamic";
export const metadata = { title: "Projects | JoTree" };

export default async function Home() {
  await requireSession();
  await connectDatabase();
  const [projects, tickets] = await Promise.all([loadProjects(), listAllTickets()]);
  const nav = projects.map(({ key, name, icon, image, hue, group }) => ({ key, name, icon, image, hue, group }));

  return (
    <Shell projects={nav}>
      <main className="projects-page">
        {projects.length === 0 ? (
          <div className="blank">
            <GrowthMark status="seed" filled={false} decorative />
            <h1>No projects yet</h1>
            <p>A project is one board with its own tickets. Give it a name to start.</p>
            <NewProject projects={nav} />
          </div>
        ) : (
          <>
            <header>
              <h1>Projects</h1>
              <span className="on-desktop">
                <NewProject projects={nav} />
              </span>
            </header>
            <ProjectCards projects={projects.map((p) => ({ ...p, repo: p.repo }))} tickets={tickets} />
            <div className="bottom-bar">
              <NewProject projects={nav} />
            </div>
          </>
        )}
      </main>
    </Shell>
  );
}
