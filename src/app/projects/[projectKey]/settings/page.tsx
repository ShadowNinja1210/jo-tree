import type { Metadata } from "next";
import { requireSession } from "@/lib/auth";
import { groupNames } from "@/lib/groups";
import type { StageNames } from "@/lib/ticket-fields";
import { loadProject, loadProjects, loadTickets } from "../data";
import { DeleteProject } from "../delete-project";
import { ImageForm } from "../image-form";
import { ProjectForm } from "../project-form";
import { KeySwitch } from "../shortcuts";
import { StageForm } from "../stage-form";

type Props = { params: Promise<{ projectKey: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await requireSession(); // the title is the project's name
  return { title: `${(await loadProject((await params).projectKey)).name} settings` };
}

export default async function SettingsPage({ params }: Props) {
  const { projectKey } = await params;
  await requireSession();
  const project = await loadProject(projectKey);
  const tickets = await loadTickets(project.key);
  // The list is what knows the colour of a project made before colours were stored.
  const projects = await loadProjects();
  const { hue } = projects.find((each) => each.key === project.key)!;

  return (
    <main className="settings">
      <section>
        {/* A new form for each project, so one project's typing never shows on another. */}
        <ProjectForm key={project.key} projectKey={project.key} name={project.name} icon={project.icon} repo={project.repo ?? ""} group={project.group ?? ""} groups={groupNames(projects)} />
      </section>
      <section>
        <ImageForm
          key={project.key}
          project={{ key: project.key, name: project.name, icon: project.icon, image: project.image, hue }}
        />
      </section>
      <section>
        <StageForm key={project.key} projectKey={project.key} names={(project.stageNames ?? {}) as StageNames} />
      </section>
      <section>
        <h2>Keyboard</h2>
        <KeySwitch />
        <p className="hint">Saved in this browser, for all projects.</p>
      </section>
      <section>
        <h2>Delete project</h2>
        <p className="hint">Removes the board, its tickets and their comments and files. It cannot be undone.</p>
        <div>
          <DeleteProject key={project.key} projectKey={project.key} name={project.name} tickets={tickets.length} />
        </div>
      </section>
    </main>
  );
}
