import { requireSession } from "@/lib/auth";
import { loadProject } from "../data";
import { RepoForm } from "../repo-form";
import { KeySwitch } from "../shortcuts";

export default async function SettingsPage({ params }: { params: Promise<{ projectKey: string }> }) {
  const { projectKey } = await params;
  await requireSession();
  const project = await loadProject(projectKey);

  return (
    <main className="settings">
      <section>
        <h2>GitHub repository</h2>
        <p className="hint">Commits and build status on tickets come from this repository.</p>
        <RepoForm projectKey={project.key} repo={project.repo ?? ""} />
      </section>
      <section>
        <h2>Keyboard</h2>
        <KeySwitch />
      </section>
    </main>
  );
}
