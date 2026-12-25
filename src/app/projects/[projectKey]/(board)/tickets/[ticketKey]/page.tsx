import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BuildBadge } from "@/app/build-badge";
import { GrowthMark } from "@/app/growth-mark";
import { requireSession } from "@/lib/auth";
import { ticketBuild } from "@/lib/builds";
import { listComments } from "@/lib/comments";
import { connectDatabase } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { getTicket } from "@/lib/tickets";
import { Comments } from "./comments";
import { Commits } from "./commits";
import { DeleteTicket } from "./delete-ticket";
import { InlineField, PrioritySelect, StatusSelect } from "./fields";
import { LocalTime } from "./local-time";
import { TicketPanel } from "./panel";

export const dynamic = "force-dynamic";

type Params = { projectKey: string; ticketKey: string };

// No build, or GitHub unavailable: show nothing.
async function TicketBuild({ ticketKey }: { ticketKey: string }) {
  const build = await ticketBuild(ticketKey).catch(() => undefined);
  if (!build) return null;
  return (
    <a className="build-link" href={build.url} target="_blank" rel="noreferrer">
      <BuildBadge state={build.state} />
    </a>
  );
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
  const comments = await listComments(ticket.key);
  const { key, title, description, status, priority } = ticket;

  return (
    // A new panel for each ticket, so no typed text carries over.
    <TicketPanel key={key} projectKey={ticket.projectKey} label={`${key} ${title}`}>
      <header className="panel-head">
        <GrowthMark status={status} filled={comments.length > 0} />
        <span className="mono">{key}</span>
        <DeleteTicket ticketKey={key} comments={comments.length} />
      </header>
      <div className="panel-body">
        <div className="panel-main">
          <InlineField ticketKey={key} name="title" label="Title" value={title} />
          <InlineField ticketKey={key} name="description" label="Description" value={description} />
          <Comments
            ticketKey={key}
            comments={comments
              .map(({ body, createdAt }) => ({ body, createdAt: createdAt.toISOString() }))
              .reverse()}
          />
          {/* GitHub can be slow, so the rest of the ticket does not wait for it. */}
          <Suspense fallback={<p className="hint">Loading commits…</p>}>
            <Commits ticketKey={key} />
          </Suspense>
        </div>
        <div className="panel-side">
          <StatusSelect ticketKey={key} value={status} />
          <PrioritySelect ticketKey={key} value={priority} />
          <Suspense>
            <TicketBuild ticketKey={key} />
          </Suspense>
          <dl>
            <dt>Created</dt>
            <dd>
              <LocalTime iso={ticket.createdAt.toISOString()} />
            </dd>
            <dt>Updated</dt>
            <dd>
              <LocalTime iso={ticket.updatedAt.toISOString()} />
            </dd>
          </dl>
        </div>
      </div>
    </TicketPanel>
  );
}
