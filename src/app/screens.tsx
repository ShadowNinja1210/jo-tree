import { ArrowLeftIcon, GearIcon, KanbanIcon, SquaresFourIcon, XIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { TICKET_STATUSES } from "@/lib/ticket-fields";
import { GrowthMark } from "./growth-mark";
import { rememberedProjects } from "./nav-memory";
import { ProjectTile } from "./shell";
import { Loading, Sk, SkLine } from "./skeleton";

const NAV_WIDTHS = [96, 64, 88, 72, 120, 80, 104, 68];
const CARD_WIDTHS = [120, 84, 150, 96, 110, 132];
// Title widths for the cards in each column; a pair is a title on two lines.
const COLUMNS = [[["88%"], ["74%"], ["80%", "42%"]], [["82%", "36%"], ["66%"]], [["90%", "60%"], ["78%"]], [["70%"], ["86%", "40%"], ["60%"]]];

/** The top bar and sidebar around a page that is still loading. */
export function ShellSkeleton({ current, children }: { current?: string; children: React.ReactNode }) {
  const projects = rememberedProjects();

  return (
    <div className="shell">
      <header className="topbar">
        <Link href="/" className="logo on-desktop">
          <GrowthMark status="tree" filled decorative />
          JoTree
        </Link>
        <div className="phone-menu" aria-hidden>
          <span className="sk-brand">
            <Sk w={24} h={24} r={6} />
            <Sk w={110} />
          </span>
        </div>
        {current ? (
          <div className="toolbar" aria-hidden>
            <span className="search">
              <Sk w={96} />
            </span>
            <span className="on-desktop">
              <Sk w={92} h={36} r={6} />
            </span>
          </div>
        ) : (
          <span />
        )}
        <span className="account on-desktop" aria-hidden>
          <Sk w={104} h={20} />
        </span>
      </header>
      <div className="shell-body">
        <aside>
          <nav aria-label="Projects">
            <Link href="/" aria-current={current ? undefined : "page"}>
              <SquaresFourIcon size={20} aria-hidden />
              All projects
            </Link>
            <div className="nav-heading">Projects</div>
            {projects
              ? projects.map((project) => (
                  <Link
                    key={project.key}
                    href={`/projects/${project.key}`}
                    aria-current={project.key === current ? "page" : undefined}
                  >
                    <ProjectTile project={project} />
                    <span className="name">{project.name}</span>
                  </Link>
                ))
              : NAV_WIDTHS.map((width) => (
                  <span key={width} className="sk-nav" aria-hidden>
                    <Sk w={24} h={24} r={5} />
                    <Sk w={width} />
                  </span>
                ))}
          </nav>
        </aside>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}

export function ProjectsSkeleton() {
  // As many cards as were there last time; on a first visit, one row of them.
  const count = rememberedProjects()?.length ?? 3;

  return (
    <main className="projects-page">
      <header>
        <h1>Projects</h1>
      </header>
      <Loading what="projects">
        <ul className="project-grid">
          {Array.from({ length: count }, (_, index) => CARD_WIDTHS[index % CARD_WIDTHS.length]).map((width, index) => (
            <li key={index}>
              <div className="project-card">
                <span className="top">
                  <Sk w={32} h={32} r={5} />
                  <span className="who">
                    <SkLine w={width} line={24} h={16} />
                    <SkLine w={64} />
                  </span>
                </span>
                <Sk w="100%" h={8} />
                <span className="stages">
                  {TICKET_STATUSES.map((status) => (
                    <span key={status}>
                      <span className="number">
                        <Sk w={22} h={22} r={5} />
                        <Sk w={14} h={16} />
                      </span>
                      <SkLine w={44} />
                    </span>
                  ))}
                </span>
                <span className="foot">
                  <SkLine w={130} />
                </span>
              </div>
            </li>
          ))}
        </ul>
      </Loading>
      <h2>In progress</h2>
      <ul className="working" aria-hidden>
        {["30%", "40%", "26%"].map((width) => (
          <li key={width}>
            <span className="sk-working">
              <Sk w={22} h={22} r={5} />
              <Sk w={width} />
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}

/** The project's name and tabs, shown while the project itself is still on its way. */
export function ProjectHeadSkeleton({ onSettings }: { onSettings: boolean }) {
  return (
    <>
      <div className="project-head on-desktop" aria-hidden>
        <Sk w={32} h={32} r={5} />
        <SkLine w={140} line={28} h={18} />
      </div>
      <div className="project-tabs on-desktop">
        <nav aria-label="Project">
          <a aria-current={onSettings ? undefined : "page"}>
            <KanbanIcon size={16} aria-hidden />
            Board
          </a>
          <a aria-current={onSettings ? "page" : undefined}>
            <GearIcon size={16} aria-hidden />
            Settings
          </a>
        </nav>
      </div>
    </>
  );
}

export function BoardSkeleton() {
  return (
    <main className="board-area">
      <Loading what="board">
        <div className="tabs">
          {TICKET_STATUSES.map((status) => (
            <span key={status} className="sk-tab">
              <Sk w={52} />
              <Sk w={36} h={10} />
            </span>
          ))}
        </div>
        <div className="board">
          {TICKET_STATUSES.map((status, index) => (
            // A phone shows one column, which opens on work in progress.
            <section key={status} data-stage={status} className={status === "growing" ? "column active" : "column"}>
              <header>
                <Sk w={64} h={22} />
                <Sk w={48} />
              </header>
              {COLUMNS[index].map((title, card) => (
                <div key={card} className="card ticket">
                  <span className="title">
                    {title.map((width) => (
                      <SkLine key={width} w={width} />
                    ))}
                  </span>
                  <footer>
                    <Sk w={22} h={22} r={5} />
                    <Sk w={56} />
                  </footer>
                </div>
              ))}
            </section>
          ))}
        </div>
      </Loading>
    </main>
  );
}

const field = (label: string, width: number | string, hint?: string) => (
  <>
    <span className="sk-field">
      {label}
      <Sk w={width} h={36} r={6} />
    </span>
    {hint && <p className="hint">{hint}</p>}
  </>
);

export function SettingsSkeleton() {
  return (
    <main className="settings">
      <Loading what="settings">
        <section>
          <div className="panel-form">
            <h2>Project</h2>
            {field("Name", "100%")}
            {field("Icon", 144, "Two letters or numbers on the project’s tile. Leave it empty to follow the name.")}
            {field("Group", "100%", "Projects in the same group are listed together, such as IOT. Leave it empty for none.")}
            {field("Key", 144, "Every ticket starts with it, so it cannot be changed.")}
            {field("GitHub repository", "100%", "Commits and build status on tickets come from here. Leave it empty for none.")}
            <div className="buttons">
              <span className="sk sk-button" />
            </div>
          </div>
        </section>
        <section>
          <div className="panel-form">
            <h2>Image</h2>
            <div className="image-row">
              <Sk w={32} h={32} r={5} />
              <Sk w={116} h={36} r={6} />
            </div>
            <p className="hint">PNG, JPG or WebP, cropped to a square. It takes the place of the two characters.</p>
          </div>
        </section>
        <section>
          <div className="panel-form">
            <h2>Stage names</h2>
            {TICKET_STATUSES.map((status) => (
              <span key={status} className="sk-field">
                <SkLine w={72} />
                <Sk w="100%" h={36} r={6} />
              </span>
            ))}
          </div>
        </section>
      </Loading>
    </main>
  );
}

/** The ticket dialog before the ticket. `title` is known when it was opened from a card. */
export function TicketSkeleton({ board, title }: { board: string; title?: string }) {
  return (
    <div className="panel-loading">
      <div className="panel-box">
        <Link className="panel-close" href={board} scroll={false} aria-label="Back to board">
          <ArrowLeftIcon size={18} className="on-phone" aria-hidden />
          <XIcon size={18} className="on-desktop" aria-hidden />
        </Link>
        <span className="sr-only" role="status">
          Loading ticket
        </span>
        <header className="panel-head" aria-hidden>
          <Sk w={24} h={24} r={5} />
          <Sk w={90} />
          <Sk w={22} h={22} r={5} />
          <Sk w={44} />
        </header>
        <div className="panel-body" inert>
          <div className="panel-main">
            {title ? <p className="sk-title">{title}</p> : <SkLine w="62%" line={44} h={20} />}
            <div className="status-steps" aria-hidden>
              <ol>
                {TICKET_STATUSES.map((status) => (
                  <li key={status}>
                    <span className="sk-step">
                      <Sk w={36} h={36} r={6} />
                      <SkLine w={52} />
                      <SkLine w={60} h={10} />
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="description-block">
              <h3>Description</h3>
              {["92%", "78%", "85%", "40%"].map((width) => (
                <SkLine key={width} w={width} line={22} />
              ))}
            </div>
            <section>
              <h3>Attachments</h3>
              <Sk w="100%" h={44} r={8} />
            </section>
            <section>
              <h3>Activity</h3>
              <Sk w="100%" h={84} r={6} />
            </section>
          </div>
          <aside className="panel-side">
            <h3>Details</h3>
            <dl>
              {["Type", "Priority", "Created", "Updated"].map((label) => (
                <div key={label} className="detail">
                  <dt>{label}</dt>
                  <dd>{label === "Type" || label === "Priority" ? <Sk w="100%" h={36} r={6} /> : <SkLine w={124} />}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      </div>
    </div>
  );
}
