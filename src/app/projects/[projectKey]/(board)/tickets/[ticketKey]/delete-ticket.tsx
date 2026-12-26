"use client";

import { TrashIcon } from "@phosphor-icons/react/ssr";
import { useActionState } from "react";
import { removeTicket } from "@/app/actions";
import { Dialog } from "@/app/dialog";

export function DeleteTicket({ ticketKey, comments }: { ticketKey: string; comments: number }) {
  const [state, action, pending] = useActionState(removeTicket.bind(null, ticketKey), {});
  const lost = comments === 1 ? " and its 1 comment" : comments ? ` and its ${comments} comments` : "";

  return (
    <Dialog
      title={`Delete ${ticketKey}?`}
      triggerClass="ghost warn delete"
      trigger={
        <>
          <TrashIcon size={18} aria-hidden />
          Delete ticket
        </>
      }
    >
      {(close) => (
        <form action={action} className="form">
          <p>
            This removes the ticket{lost}. It cannot be undone.
          </p>
          {state.error && <p role="alert" className="down">{state.error}</p>}
          <div className="buttons">
            <button type="button" onClick={close}>
              Cancel
            </button>
            <button className="danger" disabled={pending}>
              Delete ticket
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
