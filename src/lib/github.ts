import { ApiError } from "@/lib/errors";
import { getProject } from "@/lib/projects";
import { getTicket } from "@/lib/tickets";

// Only the newest 300 commits on the default branch are searched.
const PAGES = 3;
const PER_PAGE = 100;

export type GitHubCommit = {
  sha: string;
  html_url: string;
  commit: { message: string; author: { name: string; date: string } };
};

/**
 * Each account has its own read-only token: GITHUB_TOKEN_<OWNER>, or GITHUB_TOKEN.
 * The value only ever goes into a request header.
 */
function tokenFor(repo: string) {
  const owner = repo.split("/")[0].toUpperCase().replace(/[^A-Z0-9]/g, "_");
  const own = `GITHUB_TOKEN_${owner}`;
  return process.env[own]
    ? { name: own, value: process.env[own] }
    : { name: "GITHUB_TOKEN", value: process.env.GITHUB_TOKEN, own };
}

/** Reads from one repository. Returns undefined for an empty one. */
export async function github<T>(repo: string, path: string): Promise<T | undefined> {
  const token = tokenFor(repo);
  const response = await fetch(`https://api.github.com/repos/${repo}/${path}`, {
    headers: {
      accept: "application/vnd.github+json",
      "user-agent": "jotree",
      ...(token.value ? { authorization: `Bearer ${token.value}` } : {}),
    },
    // Reuse answers for a minute. Without a token GitHub allows only 60 requests an hour.
    next: { revalidate: 60 },
    signal: AbortSignal.timeout(8000),
  }).catch(() => {
    throw new ApiError(502, "Could not reach GitHub");
  });

  if (response.status === 409) return; // empty repository
  if (response.status === 404) {
    const set = token.own ? `${token.own} (or GITHUB_TOKEN)` : token.name;
    throw new ApiError(502, `GitHub has no ${repo}. If it is private, set ${set}.`);
  }
  if (response.status === 401) throw new ApiError(502, `GitHub rejected ${token.name}`);
  if (response.status === 403 || response.status === 429) {
    throw new ApiError(502, "GitHub refused the request, possibly its rate limit. Try later.");
  }
  if (!response.ok) throw new ApiError(502, `GitHub answered ${response.status}`);
  return response.json();
}

// JT-1 must not match JT-10 or AJT-1.
export const mentions = (key: string) => new RegExp(`(?<![A-Za-z0-9])${key}(?![0-9])`, "i");

/** The newest commits, and whether older ones were left unscanned. */
export async function scan(repo: string) {
  const commits: GitHubCommit[] = [];
  for (let page = 1; page <= PAGES; page++) {
    const batch =
      (await github<GitHubCommit[]>(repo, `commits?per_page=${PER_PAGE}&page=${page}`)) ?? [];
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
