import { ApiError } from "@/lib/errors";
import { getProject } from "@/lib/projects";
import { getTicket } from "@/lib/tickets";

// Only the newest 300 commits on the default branch are searched.
const PAGES = 3;
const PER_PAGE = 100;

type GitHubCommit = {
  sha: string;
  html_url: string;
  commit: { message: string; author: { name: string; date: string } };
};

async function fetchPage(repo: string, page: number): Promise<GitHubCommit[]> {
  const token = process.env.GITHUB_TOKEN;
  const response = await fetch(
    `https://api.github.com/repos/${repo}/commits?per_page=${PER_PAGE}&page=${page}`,
    {
      headers: {
        accept: "application/vnd.github+json",
        "user-agent": "jotree",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      // Reuse answers for a minute. Without a token GitHub allows only 60 requests an hour.
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(8000),
    },
  ).catch(() => {
    throw new ApiError(502, "Could not reach GitHub");
  });

  if (response.status === 409) return []; // empty repository
  if (response.status === 404) {
    throw new ApiError(502, `GitHub has no ${repo}. If it is private, set GITHUB_TOKEN.`);
  }
  if (response.status === 401) throw new ApiError(502, "GitHub rejected GITHUB_TOKEN");
  if (response.status === 403 || response.status === 429) {
    throw new ApiError(502, "GitHub refused the request, possibly its rate limit. Try later.");
  }
  if (!response.ok) throw new ApiError(502, `GitHub answered ${response.status}`);
  return response.json();
}

// JT-1 must not match JT-10 or AJT-1.
const mentions = (key: string) => new RegExp(`(?<![A-Za-z0-9])${key}(?![0-9])`, "i");

/** The newest commits, and whether older ones were left unscanned. */
async function scan(repo: string) {
  const commits: GitHubCommit[] = [];
  for (let page = 1; page <= PAGES; page++) {
    const batch = await fetchPage(repo, page);
    commits.push(...batch);
    if (batch.length < PER_PAGE) return { commits, truncated: false };
  }
  return { commits, truncated: true };
}

/** Commits of the ticket's project repository whose message names the ticket. */
export async function listTicketCommits(ticketKey: string) {
  const { key, projectKey } = await getTicket(ticketKey);
  const { repo } = await getProject(projectKey);
  if (!repo) return { repo: "", commits: [] };

  const named = mentions(key);
  const { commits } = await scan(repo);

  return {
    repo,
    commits: commits
      .filter(({ commit }) => named.test(commit.message))
      .map(({ sha, html_url, commit }) => ({
        sha,
        url: html_url,
        title: commit.message.split("\n")[0],
        author: commit.author.name,
        date: commit.author.date,
      })),
  };
}

/**
 * Commits per ticket, from one scan. A ticket is left out when its count is zero,
 * or when it is older than the scan reaches, because the count could be too low.
 */
export async function commitCounts(
  repo: string,
  tickets: { key: string; createdAt: Date }[],
): Promise<Record<string, number>> {
  if (!repo) return {};
  const { commits, truncated } = await scan(repo);
  const oldest = truncated ? Date.parse(commits[commits.length - 1].commit.author.date) : 0;

  const counts: Record<string, number> = {};
  for (const { key, createdAt } of tickets) {
    if (createdAt.getTime() < oldest) continue;
    const named = mentions(key);
    const count = commits.filter(({ commit }) => named.test(commit.message)).length;
    if (count) counts[key] = count;
  }
  return counts;
}
