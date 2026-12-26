import type { Metadata } from "next";
import { requireSession } from "@/lib/auth";
import { loadProject } from "../data";
import { ProjectForm } from "../project-form";
import { KeySwitch } from "../shortcuts";

type Props = { params: Promise<{ projectKey: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await requireSession(); // the title is the project's name
  return { title: `${(await loadProject((await params).projectKey)).name} settings` };
}

export default async function SettingsPage({ params }: Props) {
  const { projectKey } = await params;
  await requireSession();
  const project = await loadProject(projectKey);

  return (
    <main className="settings">
      <section>
        {/* A new form for each project, so one project's typing never shows on another. */}
        <ProjectForm key={project.key} projectKey={project.key} name={project.name} repo={project.repo ?? ""} />
      </section>
      <section>
        <h2>Keyboard</h2>
        <KeySwitch />
        <p className="hint">Saved in this browser, for all projects.</p>
      </section>
    </main>
  );
}
