"use client";

import { useActionState } from "react";
import { saveRepo } from "@/app/actions";

export function RepoForm({ projectKey, repo }: { projectKey: string; repo: string }) {
  const [state, action, pending] = useActionState(saveRepo.bind(null, projectKey), {});

  return (
    <form action={action} className="repo-form">
      <label>
        <span className="hint">Owner and name</span>
        <input
          name="repo"
          key={repo}
          defaultValue={state.values?.repo ?? repo}
          placeholder="me/app"
        />
      </label>
      <button disabled={pending}>{pending ? "Saving" : "Save"}</button>
      {state.error && <p role="alert" className="down">{state.error}</p>}
    </form>
  );
}
