import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { connectDatabase } from "@/lib/db";
import { listProjects } from "@/lib/projects";
import { signOut } from "./login/actions";
import { NewProjectForm } from "./new-project-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Projects" };

export default async function Home() {
  await requireSession();
  await connectDatabase();
  const projects = await listProjects();

  return (
    <main>
      <h1>JoTree</h1>
      {projects.length === 0 && <p>No projects yet. Create your first one below.</p>}
      <ul className="list">
        {projects.map((project) => (
          <li key={project.key}>
            <Link href={`/projects/${project.key}`} className="card">
              <strong>{project.key}</strong> {project.name}
            </Link>
          </li>
        ))}
      </ul>
      <NewProjectForm />
      <form action={signOut}>
        <button>Sign out</button>
      </form>
    </main>
  );
}
