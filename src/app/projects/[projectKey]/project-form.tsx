"use client";

import { useActionState, useState } from "react";
import { saveProject, type SettingsState } from "@/app/actions";

type Props = { projectKey: string; name: string; repo: string };

export function ProjectForm({ projectKey, name, repo }: Props) {
  const [values, setValues] = useState({ name, repo });
  const [stored, setStored] = useState({ name, repo });
  const [state, action, pending] = useActionState(
    async (previous: SettingsState, form: FormData) => {
      const next = await saveProject(projectKey, previous, form);
      // Show what was stored, such as a pasted link trimmed to owner/name.
      if (next.saved) {
        setValues(next.saved);
        setStored(next.saved);
      }
      return next;
    },
    {},
  );
  const changed = values.name !== stored.name || values.repo !== stored.repo;
  const set = (field: "name" | "repo") => (event: { target: { value: string } }) =>
    setValues((old) => ({ ...old, [field]: event.target.value }));

  return (
    <form action={action} className="panel-form">
      <h2>Project</h2>
      <label>
        Name
        <input name="name" required maxLength={100} autoComplete="off" value={values.name} onChange={set("name")} />
      </label>
      <label>
        Key
        <input className="mono short" value={projectKey} disabled aria-describedby="key-fixed" />
      </label>
      <p id="key-fixed" className="hint">
        Every ticket starts with it, so it cannot be changed.
      </p>
      <label>
        GitHub repository
        <input
          name="repo"
          autoComplete="off"
          spellCheck={false}
          placeholder="owner/name"
          aria-describedby="repo-hint"
          value={values.repo}
          onChange={set("repo")}
        />
      </label>
      <p id="repo-hint" className="hint">
        Commits and build status on tickets come from here. Leave it empty for none.
      </p>
      {state.error && <p role="alert" className="down">{state.error}</p>}
      <div className="buttons">
        <span role="status" className="ok">
          {state.saved && !changed && !pending ? "Saved" : ""}
        </span>
        <button className="primary" disabled={pending || !changed}>
          {pending ? "Saving" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
