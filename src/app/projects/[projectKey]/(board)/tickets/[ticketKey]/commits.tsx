import { ApiError } from "@/lib/errors";
import { listTicketCommits } from "@/lib/github";
import { LocalTime } from "./local-time";

const SHOWN = 5;

type Commit = Awaited<ReturnType<typeof listTicketCommits>>["commits"][number];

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

export async function Commits({ ticketKey }: { ticketKey: string }) {
  const result = await listTicketCommits(ticketKey).catch((error: unknown) => {
    if (error instanceof ApiError) return error;
    throw error;
  });

  return (
    <section>
      <h2>
        Commits {!(result instanceof ApiError) && <span className="hint">{result.commits.length}</span>}
      </h2>
      {result instanceof ApiError ? (
        <p className="down">{result.message}</p>
      ) : !result.repo ? (
        <p className="hint">Set a GitHub repository on the project to see commits here.</p>
      ) : result.commits.length === 0 ? (
        <p className="hint">No commits mention {ticketKey} yet.</p>
      ) : (
        <>
          <List commits={result.commits.slice(0, SHOWN)} />
          {result.commits.length > SHOWN && (
            <details>
              <summary>Show {result.commits.length - SHOWN} more</summary>
              <List commits={result.commits.slice(SHOWN)} />
            </details>
          )}
        </>
      )}
    </section>
  );
}
