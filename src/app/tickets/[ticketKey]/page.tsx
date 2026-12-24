import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireSession } from "@/lib/auth";
import { listComments } from "@/lib/comments";
import { connectDatabase } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { getTicket } from "@/lib/tickets";
import { Commits } from "./commits";
import { CommentForm, DeleteTicket, EditTicketForm } from "./forms";

export const dynamic = "force-dynamic";

export default async function TicketPage({ params }: { params: Promise<{ ticketKey: string }> }) {
  const { ticketKey } = await params;
  await requireSession();
  await connectDatabase();
  const ticket = await getTicket(ticketKey).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  const comments = await listComments(ticket.key);
  const { key, projectKey, title, description, status, priority } = ticket;

  return (
    <main>
      <p>
        <Link href={`/projects/${projectKey}`}>← {projectKey} board</Link>
      </p>
      <h1>{key}</h1>
      <EditTicketForm
        ticket={{ key, title, description, status, priority }}
        version={ticket.updatedAt.toISOString()}
      />

      <h2>Commits</h2>
      {/* GitHub can be slow, so the rest of the page does not wait for it. */}
      <Suspense fallback={<p>Loading commits…</p>}>
        <Commits ticketKey={key} />
      </Suspense>

      <h2>Comments</h2>
      {comments.length === 0 && <p>No comments yet.</p>}
      <ul className="list">
        {comments.map((comment, index) => (
          <li key={index} className="card">
            <small>{comment.createdAt.toLocaleString()}</small>
            <p className="comment">{comment.body}</p>
          </li>
        ))}
      </ul>
      <CommentForm ticketKey={key} />
      <DeleteTicket ticketKey={key} />
    </main>
  );
}
