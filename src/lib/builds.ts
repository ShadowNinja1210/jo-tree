import { github, mentions, scan } from "@/lib/github";
import { getProject } from "@/lib/projects";
import { getTicket } from "@/lib/tickets";
import type { BuildState } from "@/lib/shapes";

export type Build = { state: BuildState; url: string };

// Commit statuses cost one request per commit, so only the newest tickets get one.
const MAX_STATUS_REQUESTS = 30;

type Run = {
  workflow_id: number;
  head_branch: string | null;
  head_commit: { message: string } | null;
  status: string;
  conclusion: string | null;
  html_url: string;
};

type CommitStatus = {
  state: "success" | "failure" | "error" | "pending";
  total_count: number;
  statuses: { target_url: string | null }[];
};

const FAILED = ["failure", "timed_out", "startup_failure"];

function fromRun(run: Run): Build | undefined {
  const url = run.html_url;
  if (run.status !== "completed") return { state: "running", url };
  if (FAILED.includes(run.conclusion ?? "")) return { state: "failing", url };
  // Skipped and cancelled runs say nothing about the code.
  if (run.conclusion === "success") return { state: "passing", url };
}

function fromStatus(status: CommitStatus, fallback: string): Build | undefined {
  // GitHub says "pending" for a commit nothing has reported on.
  if (!status.total_count) return;
  const target = status.statuses.find((s) => s.target_url?.startsWith("https://"))?.target_url;
  const url = target ?? fallback;
  if (status.state === "success") return { state: "passing", url };
  return { state: status.state === "pending" ? "running" : "failing", url };
}

/** The worst news wins. */
function worst(builds: (Build | undefined)[]) {
  for (const state of ["failing", "running", "passing"] as const) {
    const found = builds.find((build) => build?.state === state);
    if (found) return found;
  }
}

/**
 * Build state per ticket. Only reads from GitHub, and never touches a ticket.
 * Any failed request fails the whole call: a partial answer could say "passing"
 * about a build that is broken.
 */
export async function buildStatuses(repo: string, keys: string[]): Promise<Record<string, Build>> {
  if (!repo || keys.length === 0) return {};
  const [{ commits }, actions] = await Promise.all([
    scan(repo),
    github<{ workflow_runs: Run[] }>(repo, "actions/runs?per_page=100"),
  ]);
  const runs = actions?.workflow_runs ?? [];

  const tickets = keys.map((key) => {
    const named = mentions(key);
    // Runs come newest first, so the first of each workflow is its current state.
    const latest = new Map<number, Run>();
    for (const run of runs) {
      const about = named.test(run.head_branch ?? "") || named.test(run.head_commit?.message ?? "");
      if (about && !latest.has(run.workflow_id)) latest.set(run.workflow_id, run);
    }
    const commit = commits.find(({ commit }) => named.test(commit.message));
    return { key, runs: [...latest.values()], commit };
  });

  // Several tickets can share a commit. Ask once, newest commits first.
  const asked = commits
    .filter((commit) => tickets.some((ticket) => ticket.commit === commit))
    .slice(0, MAX_STATUS_REQUESTS);
  const statuses = new Map(
    await Promise.all(
      asked.map(async (commit) => {
        const status = await github<CommitStatus>(repo, `commits/${commit.sha}/status`);
        return [commit.sha, status && fromStatus(status, commit.html_url)] as const;
      }),
    ),
  );

  const result: Record<string, Build> = {};
  for (const { key, runs, commit } of tickets) {
    // Over the limit: show nothing rather than half the picture.
    if (commit && !statuses.has(commit.sha)) continue;
    const build = worst([...runs.map(fromRun), commit && statuses.get(commit.sha)]);
    if (build) result[key] = build;
  }
  return result;
}

export async function ticketBuild(ticketKey: string): Promise<Build | undefined> {
  const { key, projectKey } = await getTicket(ticketKey);
  const { repo } = await getProject(projectKey);
  return (await buildStatuses(repo ?? "", [key]))[key];
}
