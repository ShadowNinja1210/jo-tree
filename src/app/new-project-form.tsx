"use client";

import { useActionState } from "react";
import { addProject } from "./actions";

export function NewProjectForm() {
  const [state, action, pending] = useActionState(addProject, {});

  return (
    <form action={action} className="card form">
      <h2>New project</h2>
      <label>
        Key
        <input name="key" required maxLength={10} placeholder="JT" defaultValue={state.values?.key} />
      </label>
      <label>
        Name
        <input name="name" required maxLength={100} defaultValue={state.values?.name} />
      </label>
      {state.error && <p role="alert" className="down">{state.error}</p>}
      <button disabled={pending}>Create project</button>
    </form>
  );
}
