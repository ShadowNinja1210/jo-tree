import { CaretDownIcon, GearIcon, PlusIcon, SignOutIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { ReactNode } from "react";
import { Dialog } from "./dialog";
import { GrowthMark } from "./growth-mark";
import { signOut } from "./login/actions";
import { ShortcutsButton } from "./projects/[projectKey]/shortcuts";

type Project = { key: string; name: string };
type NavProps = { projects: Project[]; current: string };
/** `tools` is the middle of the top bar. */
type ShellProps = NavProps & { tools: ReactNode; children: ReactNode };

function ProjectNav({ projects, current }: NavProps) {
  return (
    <nav aria-label="Projects">
      <p>
        Projects
        <Link href="/" className="add" aria-label="New project">
          <PlusIcon size={16} aria-hidden />
        </Link>
      </p>
      {projects.map((project) => (
        <Link
          key={project.key}
          href={`/projects/${project.key}`}
          aria-current={project.key === current ? "page" : undefined}
        >
          <span className="project-tile" aria-hidden>
            {project.key}
          </span>
          {project.name}
        </Link>
      ))}
    </nav>
  );
}

function SignOut({ words }: { words?: boolean }) {
  return (
    <form action={signOut}>
      <button className={words ? "ghost row" : "ghost icon"} aria-label="Sign out">
        <SignOutIcon size={20} aria-hidden />
        {words && "Sign out"}
      </button>
    </form>
  );
}

/** A top bar and sidebar on a wide screen, a project menu on a phone. */
export function Shell({ tools, children, ...props }: ShellProps) {
  const name = props.projects.find((project) => project.key === props.current)?.name;

  return (
    <div className="shell">
      <header className="topbar">
        <Link href="/" className="logo on-desktop">
          <GrowthMark status="tree" filled decorative />
          JoTree
        </Link>
        <div className="phone-menu">
          <Dialog
            title="Projects"
            triggerClass="ghost brand"
            trigger={
              <>
                <span className="project-tile" aria-hidden>
                  {props.current}
                </span>
                {name ?? "JoTree"} <CaretDownIcon size={14} aria-hidden />
              </>
            }
          >
            <ProjectNav {...props} />
            {/* The phone has no tabs, so Settings is here. */}
            <Link href={`/projects/${props.current}/settings`} className="row">
              <GearIcon size={20} aria-hidden />
              Settings
            </Link>
            <SignOut words />
          </Dialog>
        </div>
        {tools}
        <div className="account on-desktop">
          <ShortcutsButton />
          <SignOut />
        </div>
      </header>
      <div className="shell-body">
        <aside>
          <ProjectNav {...props} />
        </aside>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
