"use client";

import { PlusIcon } from "@phosphor-icons/react/ssr";
import { Dialog } from "@/app/dialog";
import { NewTicketForm } from "./new-ticket-form";

type Props = { projectKey: string; projectName: string; shortcut?: boolean };

export function CreateButton({ projectKey, projectName, shortcut }: Props) {
  return (
    <Dialog
      title={`New ticket in ${projectName}`}
      sheetClass="create-sheet"
      triggerClass="primary"
      shortcut={shortcut ? "create" : undefined}
      trigger={
        <>
          <PlusIcon size={16} aria-hidden />
          Create
        </>
      }
    >
      {(close) => <NewTicketForm projectKey={projectKey} onDone={close} />}
    </Dialog>
  );
}
