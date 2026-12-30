import { ArrowRightIcon, GithubLogoIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import {
  projectStages,
  shownStageName,
  STATUS_HINTS,
  type StageNames,
  WORKING,
  type TicketStatus,
  type TicketType,
} from "@/lib/ticket-fields";
import type { TicketPriority } from "@/lib/ticket-fields";
import { GrowthMark } from "./growth-mark";
import { PriorityIcon } from "./priority";
import { ProjectDrag } from "./project-drag";
import { LocalTime } from "./projects/[projectKey]/(board)/tickets/[ticketKey]/local-time";
import { type NavProject, ProjectTile } from "./shell";
import { TypeIcon } from "./ticket-type";

type Ticket = {
  key: string;
  projectKey: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  type: TicketType;
  updatedAt: Date;
};
type Project = NavProject & {
  repo?: string | null;
  stageNames?: StageNames | null;
  stages: TicketStatus[];
  treeNames: boolean;
};

const IN_PROGRESS_LIMIT = 5;

function Card({ project, tickets }: { project: Project; tickets: Ticket[] }) {
  // Dropped tickets are counted apart, so the numbers add up.
  const counted = tickets.filter((ticket) => ticket.status !== "fallen").length;
  const dropped = tickets.length - counted;
  const counts = projectStages(project).filter((status) => status !== "fallen").map((status) => ({
    status,
    count: tickets.filter((ticket) => ticket.status === status).length,
  }));
  const latest = tickets[0]?.updatedAt; // they arrive newest first

  return (
      <Link href={`/projects/${project.key}`} className="project-card" data-hue={project.hue}>
        <span className="top">
          <ProjectTile project={project} large />
          <span className="who">
            <strong title={project.name}>{project.name}</strong>
            <span>
              {counted === 1 ? "1 ticket" : `${counted} tickets`}
              {dropped > 0 && `, and ${dropped} in ${shownStageName("fallen", project.stageNames, project.treeNames)}`}
            </span>
          </span>
          <span className="go">
            Open board
            <ArrowRightIcon size={16} aria-hidden />
          </span>
        </span>
        {counted > 0 && (
          <span className="progress" aria-hidden>
            {counts.map(
              ({ status, count }) =>
                count > 0 && <span key={status} data-stage={status} style={{ flexGrow: count }} />,
            )}
          </span>
        )}
        <span className="stages">
          {counts.map(({ status, count }) => (
            <span key={status}>
              <span className="number">
                <GrowthMark status={status} filled={false} decorative />
                {count}
              </span>
              {project.stageNames?.[status] || STATUS_HINTS[status]}
            </span>
          ))}
        </span>
        <span className="foot">
          <span>
            {latest ? (
              <>
                Updated <LocalTime iso={latest.toISOString()} day />
              </>
            ) : (
              "No tickets yet"
            )}
          </span>
          {project.repo && (
            <span className="connected" title={project.repo}>
              <GithubLogoIcon size={16} aria-hidden />
              GitHub connected
            </span>
          )}
        </span>
      </Link>
  );
}

/** A card for each project, in its group, then what is being worked on across all of them. */
export function ProjectCards({ projects, tickets }: { projects: Project[]; tickets: Ticket[] }) {
  const working = tickets.filter((ticket) => WORKING.includes(ticket.status)).slice(0, IN_PROGRESS_LIMIT);

  const items = projects.map((project) => ({
    key: project.key,
    name: project.name,
    group: project.group,
    node: <Card project={project} tickets={tickets.filter((ticket) => ticket.projectKey === project.key)} />,
  }));

  return (
    <>
      <ProjectDrag items={items} place="page" />
      <h2>In progress</h2>
      {working.length === 0 ? (
        <p className="hint">Nothing in progress. Move a ticket to Growing when you start it.</p>
      ) : (
        <ul className="working">
          {working.map((ticket) => (
            <li key={ticket.key}>
              <Link href={`/projects/${ticket.projectKey}/tickets/${ticket.key}`}>
                <GrowthMark status={ticket.status} filled={false} decorative />
                <span className="name">{ticket.title}</span>
                <PriorityIcon priority={ticket.priority} />
                <TypeIcon type={ticket.type} />
                <span className="mono">{ticket.key}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
