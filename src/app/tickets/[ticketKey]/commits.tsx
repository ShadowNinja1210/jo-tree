import { ApiError } from "@/lib/errors";
import { listTicketCommits } from "@/lib/github";

export async function Commits({ ticketKey }: { ticketKey: string }) {
  const result = await listTicketCommits(ticketKey).catch((error: unknown) => {
    if (error instanceof ApiError) return error;
    throw error;
  });
  if (result instanceof ApiError) return <p className="down">{result.message}</p>;
  if (!result.repo) return <p>Set a GitHub repository on the project board to see commits here.</p>;
  if (result.commits.length === 0) return <p>No commits mention {ticketKey} yet.</p>;

  return (
    <ul className="list">
      {result.commits.map((commit) => (
        <li key={commit.sha}>
          <a href={commit.url} className="card" target="_blank" rel="noreferrer">
            {commit.title}
            <br />
            <small>
              {commit.sha.slice(0, 7)} · {commit.author} · {new Date(commit.date).toLocaleString()}
            </small>
          </a>
        </li>
      ))}
    </ul>
  );
}
