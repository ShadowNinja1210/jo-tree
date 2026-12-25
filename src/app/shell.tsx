import { CaretDownIcon, PlusIcon, SignOutIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { ReactNode } from "react";
import { Dialog } from "./dialog";
import { signOut } from "./login/actions";

type Project = { key: string; name: string };
type NavProps = { projects: Project[]; current: string; extra?: ReactNode };
/** `header` is the top bar. On a phone it starts with the project menu. */
type ShellProps = NavProps & { header: ReactNode; children: ReactNode };

function ProjectNav({ projects, current, extra }: NavProps) {
  return (
    <nav aria-label="Projects">
      <p>Projects</p>
      {projects.map((project) => (
        <Link
          key={project.key}
          href={`/projects/${project.key}`}
          aria-current={project.key === current ? "page" : undefined}
        >
          <span className="mono">{project.key}</span>
          {project.name}
        </Link>
      ))}
      <Link href="/" className="quiet">
        <span>
          <PlusIcon size={16} aria-hidden />
        </span>
        New project
      </Link>
      {extra}
      <form action={signOut}>
        <button className="ghost quiet">
          <span>
            <SignOutIcon size={16} aria-hidden />
          </span>
          Sign out
        </button>
      </form>
    </nav>
  );
}

/** Sidebar on a wide screen, a project menu on a phone. */
export function Shell({ header, children, ...props }: ShellProps) {
  const nav = <ProjectNav {...props} />;
  const name = props.projects.find((project) => project.key === props.current)?.name;

  return (
    <div className="shell">
      <aside>
        <strong>JoTree</strong>
        {nav}
      </aside>
      <div className="content">
        <header className="topbar">
          <div className="phone-menu">
            <Dialog
            title="Projects"
            triggerClass="ghost brand"
            trigger={
              <>
                {name ?? "JoTree"} <CaretDownIcon size={14} aria-hidden />
              </>
            }
          >
            {nav}
          </Dialog>
          </div>
          {header}
        </header>
        {children}
      </div>
    </div>
  );
}
