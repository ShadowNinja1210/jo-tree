import { ArrowRightIcon, GithubLogoIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { byGroup } from "@/lib/groups";
import {
  STATUS_HINTS,
  type StageNames,
  TICKET_STATUSES,
  type TicketStatus,
  type TicketType,
} from "@/lib/ticket-fields";
import type { TicketPriority } from "@/lib/ticket-fields";
import { GrowthMark } from "./growth-mark";
import { PriorityIcon } from "./priority";
import { ProjectGroup } from "./project-group";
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
type Project = NavProject & { repo?: string | null; stageNames?: StageNames | null };

const IN_PROGRESS_LIMIT = 5;

function Card({ project, tickets }: { project: Project; tickets: Ticket[] }) {
  const counts = TICKET_STATUSES.map((status) => ({
    status,
    count: tickets.filter((ticket) => ticket.status === status).length,
  }));
  const latest = tickets[0]?.updatedAt; // they arrive newest first

  return (
    <li>
      <Link href={`/projects/${project.key}`} className="project-card" data-hue={project.hue}>
        <span className="top">
          <ProjectTile project={project} large />
          <span className="who">
            <strong title={project.name}>{project.name}</strong>
            <span>{tickets.length === 1 ? "1 ticket" : `${tickets.length} tickets`}</span>
          </span>
          <span className="go">
            Open board
            <ArrowRightIcon size={16} aria-hidden />
          </span>
        </span>
        {tickets.length > 0 && (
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
    </li>
  );
}

/** A card for each project, in its group, then what is being worked on across all of them. */
export function ProjectCards({ projects, tickets }: { projects: Project[]; tickets: Ticket[] }) {
  const working = tickets.filter((ticket) => ticket.status === "growing").slice(0, IN_PROGRESS_LIMIT);

  const { groups, alone } = byGroup(projects);
  const grid = (list: Project[], alone?: boolean) => (
    <ul className={alone ? "project-grid alone" : "project-grid"}>
      {list.map((project) => (
        <Card
          key={project.key}
          project={project}
          tickets={tickets.filter((ticket) => ticket.projectKey === project.key)}
        />
      ))}
    </ul>
  );

  return (
    <>
      {groups.map((group) => (
        <ProjectGroup key={group.name} name={group.name} place="page" count={group.projects.length} className="page-group">
          {grid(group.projects)}
        </ProjectGroup>
      ))}
      {alone.length > 0 && grid(alone, true)}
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
