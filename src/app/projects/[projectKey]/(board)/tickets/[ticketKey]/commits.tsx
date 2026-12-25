import { cache } from "react";
import { ApiError } from "@/lib/errors";
import { listTicketCommits } from "@/lib/github";
import { LocalTime } from "./local-time";

const SHOWN = 5;

type Commit = Awaited<ReturnType<typeof listTicketCommits>>["commits"][number];

// The tab, the details and the list all need these; `cache` asks once per request.
const load = cache((ticketKey: string) =>
  listTicketCommits(ticketKey).catch((error: unknown) => {
    if (error instanceof ApiError) return error;
    throw error;
  }),
);

function List({ commits }: { commits: Commit[] }) {
  return (
    <ul>
      {commits.map((commit) => (
        <li key={commit.sha}>
          <a href={commit.url} target="_blank" rel="noreferrer" className="commit">
            <code>{commit.sha.slice(0, 7)}</code>
            <span>{commit.title}</span>
            <small className="hint">
              <LocalTime iso={commit.date} />
            </small>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** The count, for the tab and the details. */
export async function CommitSummary({ ticketKey, as }: { ticketKey: string; as: "tab" | "detail" }) {
  const result = await load(ticketKey);
  const count = result instanceof ApiError || !result.repo ? undefined : result.commits.length;
  if (as === "tab") return <>Commits {count}</>;
  return <>{count === undefined ? "Unavailable" : count || "None yet"}</>;
}

export async function Commits({ ticketKey }: { ticketKey: string }) {
  const result = await load(ticketKey);

  if (result instanceof ApiError) return <p className="down">{result.message}</p>;
  if (!result.repo) {
    return <p className="hint">Set a GitHub repository on the project to see commits here.</p>;
  }
  if (result.commits.length === 0) return <p className="hint">No commits mention {ticketKey} yet.</p>;
  return (
    <>
      <List commits={result.commits.slice(0, SHOWN)} />
      {result.commits.length > SHOWN && (
        <details>
          <summary>Show {result.commits.length - SHOWN} more</summary>
          <List commits={result.commits.slice(SHOWN)} />
        </details>
      )}
    </>
  );
}
