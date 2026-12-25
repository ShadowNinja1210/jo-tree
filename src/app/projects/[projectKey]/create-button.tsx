"use client";

import { Dialog } from "@/app/dialog";
import { NewTicketForm } from "./new-ticket-form";

type Props = { projectKey: string; projectName: string; shortcut?: boolean };

export function CreateButton({ projectKey, projectName, shortcut }: Props) {
  return (
    <Dialog
      title={`New ticket in ${projectName}`}
      triggerClass="primary"
      shortcut={shortcut ? "create" : undefined}
      trigger={
        <>
          Create{shortcut && <kbd className="on-desktop">C</kbd>}
        </>
      }
    >
      {(close) => <NewTicketForm projectKey={projectKey} onDone={close} />}
    </Dialog>
  );
}
