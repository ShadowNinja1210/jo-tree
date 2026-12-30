import { ArrowSquareOutIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BuildBadge } from "@/app/build-badge";
import { GrowthMark } from "@/app/growth-mark";
import { Loading, Sk, SkLine } from "@/app/skeleton";
import { ProjectTile } from "@/app/shell";
import { listAttachments } from "@/lib/attachments";
import { requireSession } from "@/lib/auth";
import { ticketBuild } from "@/lib/builds";
import { listComments } from "@/lib/comments";
import { connectDatabase } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { shownStageName, type StageNames } from "@/lib/ticket-fields";
import { getTicket } from "@/lib/tickets";
import { loadProjects } from "../../../data";
import { Activity } from "./activity";
import { Attachments } from "./attachments";
import { Comments } from "./comments";
import { CommitSummary, Commits } from "./commits";
import { CopyKey } from "./copy-key";
import { DeleteTicket } from "./delete-ticket";
import { InlineField, PrioritySelect, StatusSteps, TypeSelect } from "./fields";
import { LocalTime } from "./local-time";
import { TicketPanel } from "./panel";

export const dynamic = "force-dynamic";

type Params = { projectKey: string; ticketKey: string };

// No build, or GitHub unavailable: no row.
async function BuildRow({ ticketKey }: { ticketKey: string }) {
  const build = await ticketBuild(ticketKey).catch(() => undefined);
  if (!build) return null;
  return (
    <div className="detail build-row">
      <dt>Build</dt>
      <dd>
        <a className="build-link" href={build.url} target="_blank" rel="noreferrer">
          <BuildBadge state={build.state} />
          <ArrowSquareOutIcon size={14} aria-hidden />
        </a>
      </dd>
    </div>
  );
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { ticketKey } = await params;
  await requireSession(); // the title is the ticket's
  await connectDatabase();
  // A ticket that does not exist has no title of its own; the page says so.
  const ticket = await getTicket(ticketKey).catch(() => undefined);
  return ticket ? { title: `${ticket.key} ${ticket.title}` } : {};
}

export default async function TicketPage({ params }: { params: Promise<Params> }) {
  const { projectKey, ticketKey } = await params;
  await requireSession();
  await connectDatabase();
  const ticket = await getTicket(ticketKey).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  // /projects/AB/tickets/JT-1 is not an address.
  if (ticket.projectKey !== projectKey.toUpperCase()) notFound();
  const [projects, comments, attachments] = await Promise.all([
    loadProjects(),
    listComments(ticket.key),
    listAttachments(ticket.key),
  ]);
  const project = projects.find((each) => each.key === ticket.projectKey)!;
  const { key, title, description, status, priority, type } = ticket;

  return (
    // A new panel for each ticket, so no typed text carries over.
    <TicketPanel key={key} projectKey={ticket.projectKey} label={`${key} ${title}`}>
      <header className="panel-head">
        <span className="crumb on-desktop">
          <ProjectTile project={project} />
          <span className="name" title={project.name}>
            {project.name}
          </span>
          <span aria-hidden>/</span>
        </span>
        <GrowthMark status={status} filled={comments.length > 0} label={shownStageName(status, project.stageNames as StageNames | undefined, project.treeNames)} />
        <span className="mono">{key}</span>
        <CopyKey ticketKey={key} />
      </header>
      {/* Takes the focus when the ticket opens, so no button is picked out. */}
      <div className="panel-body" tabIndex={-1}>
        <div className="panel-main">
          <InlineField ticketKey={key} name="title" label="Title" value={title} />
          <StatusSteps ticketKey={key} value={status} filled={comments.length > 0} />
          <div className="description-block">
            <h3>Description</h3>
            <InlineField ticketKey={key} name="description" label="Description" value={description} />
          </div>
          <Attachments
            ticketKey={key}
            attachments={attachments.map(({ id, name, type, size }) => ({ id, name, type, size }))}
          />
          <Activity
            commentCount={comments.length}
            // GitHub can be slow, so the rest of the ticket does not wait for it.
            commitsLabel={
              <Suspense fallback="Commits">
                <CommitSummary ticketKey={key} />
              </Suspense>
            }
            comments={
              <Comments
                ticketKey={key}
                comments={comments
                  .map(({ body, createdAt }) => ({ body, createdAt: createdAt.toISOString() }))
                  .reverse()}
              />
            }
            commits={
              <Suspense
                fallback={
                  <Loading what="commits">
                    {["85%", "60%"].map((width) => (
                      <SkLine key={width} w={width} line={28} />
                    ))}
                  </Loading>
                }
              >
                <Commits ticketKey={key} />
              </Suspense>
            }
          />
        </div>
        <aside className="panel-side">
          <h3>Details</h3>
          <dl>
            <div className="detail priority-row">
              <dt>Type</dt>
              <dd>
                <TypeSelect ticketKey={key} value={type} />
              </dd>
            </div>
            <div className="detail priority-row">
              <dt>Priority</dt>
              <dd>
                <PrioritySelect ticketKey={key} value={priority} />
              </dd>
            </div>
            <Suspense
              // Without a repository there is never a build, so no place is held for one.
              fallback={
                project.repo ? (
                  <div className="detail build-row">
                    <dt>Build</dt>
                    <dd>
                      <Sk w={72} h={22} />
                    </dd>
                  </div>
                ) : null
              }
            >
              <BuildRow ticketKey={key} />
            </Suspense>
            <div className="detail">
              <dt>Created</dt>
              <dd>
                <LocalTime iso={ticket.createdAt.toISOString()} />
              </dd>
            </div>
            <div className="detail">
              <dt>Updated</dt>
              <dd>
                <LocalTime iso={ticket.updatedAt.toISOString()} />
              </dd>
            </div>
          </dl>
          <div className="panel-side-foot">
            <DeleteTicket ticketKey={key} comments={comments.length} files={attachments.length} />
          </div>
        </aside>
      </div>
    </TicketPanel>
  );
}
