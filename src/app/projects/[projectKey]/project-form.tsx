"use client";

import { useActionState, useState } from "react";
import { saveProject, type SettingsState } from "@/app/actions";
import { iconFromName } from "@/lib/project-icon";
import { GroupField } from "../../group-field";

type Props = { projectKey: string; name: string; icon: string; repo: string; group: string; groups: string[] };

export function ProjectForm({ projectKey, name, icon, repo, group, groups }: Props) {
  // An icon of null is the one the name gives, so it follows the name as it is typed.
  const read = (project: { name: string; icon: string; repo: string; group?: string }) => ({
    name: project.name,
    group: project.group ?? "",
    repo: project.repo,
    icon: project.icon === iconFromName(project.name, projectKey) ? null : project.icon,
  });
  const [values, setValues] = useState(() => read({ name, icon, repo, group }));
  const [stored, setStored] = useState(() => read({ name, icon, repo, group }));
  const [state, action, pending] = useActionState(
    async (previous: SettingsState, form: FormData) => {
      const next = await saveProject(projectKey, previous, form);
      // Show what was stored, such as a pasted link trimmed to owner/name.
      if (next.saved) {
        setValues(read(next.saved));
        setStored(read(next.saved));
      }
      return next;
    },
    {},
  );
  const changed = (["name", "repo", "icon", "group"] as const).some((field) => values[field] !== stored[field]);
  const set = (field: "name" | "repo" | "group") => (event: { target: { value: string } }) =>
    setValues((old) => ({ ...old, [field]: event.target.value }));

  return (
    <form action={action} className="panel-form">
      <h2>Project</h2>
      <label>
        Name
        <input name="name" required maxLength={100} autoComplete="off" value={values.name} onChange={set("name")} />
      </label>
      <label>
        Icon
        <input
          name="icon"
          className="mono short"
          maxLength={2}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-describedby="icon-hint"
          value={values.icon ?? iconFromName(values.name, projectKey)}
          onChange={(event) => setValues((old) => ({ ...old, icon: event.target.value.toUpperCase() }))}
          onBlur={() => setValues((old) => ({ ...old, icon: old.icon || null }))}
        />
      </label>
      <p id="icon-hint" className="hint">
        Two letters or numbers on the project’s tile. Leave it empty to follow the name.
      </p>
      <label>
        Key
        <input className="mono short" value={projectKey} disabled aria-describedby="key-fixed" />
      </label>
      <p id="key-fixed" className="hint">
        Every ticket starts with it, so it cannot be changed.
      </p>
      <GroupField groups={groups} hintId="group-hint" value={values.group} onChange={set("group")} />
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
