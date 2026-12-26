"use client";

import { TrashIcon } from "@phosphor-icons/react/ssr";
import { useActionState, useState } from "react";
import { removeProject } from "@/app/actions";
import { Dialog } from "@/app/dialog";

type Props = { projectKey: string; name: string; tickets: number };

function Confirm({ projectKey, tickets, onCancel }: Omit<Props, "name"> & { onCancel: () => void }) {
  const [state, action, pending] = useActionState(removeProject.bind(null, projectKey), {});
  const [typed, setTyped] = useState("");
  const what = tickets === 1 ? "its 1 ticket" : `its ${tickets} tickets`;

  return (
    <form action={action} className="form">
      <p>
        This removes the board{tickets > 0 && ` and ${what}, with their comments`}. It cannot be undone.
      </p>
      <label>
        Type {projectKey} to confirm
        <input
          name="confirm"
          className="mono short"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          autoFocus
          value={typed}
          onChange={(event) => setTyped(event.target.value.toUpperCase())}
        />
      </label>
      {state.error && <p role="alert" className="down">{state.error}</p>}
      <div className="buttons">
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
        <button className="danger" disabled={pending || typed.trim() !== projectKey}>
          Delete project
        </button>
      </div>
    </form>
  );
}

export function DeleteProject({ name, ...props }: Props) {
  return (
    <Dialog
      title={`Delete ${name}?`}
      triggerClass="warn"
      trigger={
        <>
          <TrashIcon size={16} aria-hidden />
          Delete {name}
        </>
      }
    >
      {(close) => <Confirm {...props} onCancel={close} />}
    </Dialog>
  );
}
