"use client";

import { useActionState } from "react";
import { saveRepo } from "@/app/actions";

export function RepoForm({ projectKey, repo }: { projectKey: string; repo: string }) {
  const [state, action, pending] = useActionState(saveRepo.bind(null, projectKey), {});

  return (
    <form action={action} className="form">
      <label>
        Repository (owner/name)
        <input
          name="repo"
          key={repo}
          defaultValue={state.values?.repo ?? repo}
          placeholder="me/app"
        />
      </label>
      {state.error && <p role="alert" className="down">{state.error}</p>}
      <button className="primary" disabled={pending}>
        {pending ? "Saving" : "Save repository"}
      </button>
    </form>
  );
}
