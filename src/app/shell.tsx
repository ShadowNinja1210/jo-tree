import { CaretDownIcon, GearIcon, SignOutIcon, SquaresFourIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { byGroup } from "@/lib/groups";
import type { Hue } from "@/lib/hues";
import { AccountMenu } from "./account-menu";
import { Dialog } from "./dialog";
import { GrowthMark } from "./growth-mark";
import { RememberNav } from "./nav-memory";
import { signOut } from "./login/actions";
import { NewProject } from "./new-project";
import { ProjectGroup } from "./project-group";
import { ShortcutKeys } from "./projects/[projectKey]/shortcuts";
import { Toaster } from "./projects/[projectKey]/toast";

export type NavProject = { key: string; name: string; icon: string; image?: string; hue: Hue; group?: string | null };
/** `current` is the open project's key, or nothing on the projects page. */
type NavProps = { projects: NavProject[]; current?: string };
/** `tools` is the middle of the top bar. */
type ShellProps = NavProps & { tools?: ReactNode; children: ReactNode };

export function ProjectTile({ project, large }: { project: NavProject; large?: boolean }) {
  return (
    <span className={large ? "project-tile large" : "project-tile"} data-hue={project.hue} aria-hidden>
      {project.image ? (
        // The file needs the sign-in cookie, so Next cannot resize it on the server.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/projects/${project.key}/image?v=${project.image}`} alt="" />
      ) : (
        project.icon
      )}
    </span>
  );
}

/** A link to each project: the groups first, then the projects on their own. */
export function ProjectLinks({ projects, current }: NavProps) {
  const { groups, alone } = byGroup(projects);
  const link = (project: NavProject) => (
    <Link
      key={project.key}
      href={`/projects/${project.key}`}
      aria-current={project.key === current ? "page" : undefined}
    >
      <ProjectTile project={project} />
      <span className="name" title={project.name}>
        {project.name}
      </span>
    </Link>
  );

  return (
    <>
      {groups.map((group) => (
        <ProjectGroup
          key={group.name}
          name={group.name}
          place="nav"
          count={group.projects.length}
          className={group.projects.some(({ key }) => key === current) ? "nav-group holds-current" : "nav-group"}
        >
          {group.projects.map(link)}
        </ProjectGroup>
      ))}
      {alone.map(link)}
    </>
  );
}

function ProjectNav({ projects, current }: NavProps) {
  return (
    <nav aria-label="Projects">
      <Link href="/" aria-current={current ? undefined : "page"}>
        <SquaresFourIcon size={20} aria-hidden />
        All projects
      </Link>
      <div className="nav-heading">
        Projects
        <NewProject projects={projects} icon />
      </div>
      <ProjectLinks projects={projects} current={current} />
    </nav>
  );
}

/** A top bar and sidebar on a wide screen, a project menu on a phone. */
export function Shell({ tools, children, ...props }: ShellProps) {
  const open = props.projects.find((project) => project.key === props.current);

  return (
    <div className="shell">
      <RememberNav projects={props.projects} />
      <a className="skip" href="#content">
        Skip to content
      </a>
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
                {open ? <ProjectTile project={open} /> : <GrowthMark status="tree" filled decorative />}
                <span className="name">{open?.name ?? "JoTree"}</span> <CaretDownIcon size={14} aria-hidden />
              </>
            }
          >
            <ProjectNav {...props} />
            {/* The phone has no tabs or account menu, so these are here. */}
            {open && (
              <Link href={`/projects/${open.key}/settings`} className="row">
                <GearIcon size={20} aria-hidden />
                Settings
              </Link>
            )}
            <form action={signOut}>
              <button className="ghost row">
                <SignOutIcon size={20} aria-hidden />
                Sign out
              </button>
            </form>
          </Dialog>
        </div>
        {tools ?? <span />}
        <AccountMenu />
      </header>
      <div className="shell-body">
        <aside>
          <ProjectNav {...props} />
        </aside>
        <div className="content" id="content" tabIndex={-1}>
          {children}
        </div>
      </div>
      <ShortcutKeys />
      <Suspense>
        <Toaster />
      </Suspense>
    </div>
  );
}
