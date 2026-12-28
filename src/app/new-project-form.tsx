"use client";

import { useActionState, useState } from "react";
import { groupNames } from "@/lib/groups";
import { iconFromName } from "@/lib/project-icon";
import { keyProblem, suggestKey } from "@/lib/project-key";
import { addProject } from "./actions";
import { GroupField } from "./group-field";
import type { NavProject } from "./shell";

type Props = { projects: NavProject[]; onCancel: () => void };

/** Name first; the key follows it until the key is typed by hand. */
export function NewProjectForm({ projects, onCancel }: Props) {
  const [state, action, pending] = useActionState(addProject, {});
  const [name, setName] = useState("");
  const [typed, setTyped] = useState("");
  const [repo, setRepo] = useState("");
  const [group, setGroup] = useState("");
  const [chosen, setChosen] = useState<string | null>(null); // null follows the name
  const key = typed || suggestKey(name, projects);
  const icon = chosen ?? iconFromName(name, key);
  // While the server is creating it, the list may already hold the new key.
  const problem = key && !pending ? keyProblem(key, projects) : undefined;

  return (
    <form action={action} className="form">
      <div className="key-preview" aria-live="polite">
        <span className="project-tile large" aria-hidden>
          {icon || "?"}
        </span>
        <span>
          <strong>{name.trim() || "Your project"}</strong>
          <span>{key ? `Tickets will be ${key}-1, ${key}-2 and so on` : "Type a name to get a key"}</span>
        </span>
      </div>
      <label>
        Name
        <input
          name="name"
          required
          maxLength={100}
          autoComplete="off"
          placeholder="Such as Portfolio site"
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoFocus
        />
      </label>
      <label>
        Key
        <input
          name="key"
          className="mono short"
          required
          maxLength={10}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={Boolean(problem)}
          aria-describedby="key-hint key-problem"
          value={key}
          onChange={(event) => setTyped(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
        />
      </label>
      <p id="key-hint" className="hint">
        Starts every ticket number. It cannot be changed later.
      </p>
      <p id="key-problem" role="alert" className="down">
        {problem}
      </p>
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
          value={icon}
          onChange={(event) => setChosen(event.target.value.toUpperCase())}
          onBlur={() => setChosen((value) => value || null)}
        />
      </label>
      <p id="icon-hint" className="hint">
        Two letters or numbers on the project’s tile. You can change it later.
      </p>
      <GroupField
        groups={groupNames(projects)}
        hintId="new-group-hint"
        value={group}
        onChange={(event) => setGroup(event.target.value)}
      />
      <details>
        <summary>Connect a GitHub repository</summary>
        <label>
          Repository
          <input
            name="repo"
            autoComplete="off"
            spellCheck={false}
            placeholder="owner/name"
            value={repo}
            onChange={(event) => setRepo(event.target.value)}
          />
        </label>
        <p className="hint">Shows commits and build status on tickets. You can add it later.</p>
      </details>
      {state.error && <p role="alert" className="down">{state.error}</p>}
      <div className="buttons">
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
        <button className="primary" disabled={pending || Boolean(problem)}>
          Create project
        </button>
      </div>
    </form>
  );
}
