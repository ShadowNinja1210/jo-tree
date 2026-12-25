"use client";

import { PlusIcon } from "@phosphor-icons/react/ssr";
import { Dialog } from "@/app/dialog";
import type { TicketStatus } from "@/lib/ticket-fields";
import { NewTicketForm } from "./new-ticket-form";

type Props = {
  projectKey: string;
  projectName: string;
  shortcut?: boolean;
  /** The column the new ticket starts in. */
  status?: TicketStatus;
  /** The quiet button at the foot of a column; wide screens only. */
  inColumn?: boolean;
};

export function CreateButton({ projectKey, projectName, shortcut, status = "seed", inColumn }: Props) {
  return (
    <Dialog
      title={`New ticket in ${projectName}`}
      sheetClass="create-sheet"
      triggerClass={inColumn ? "ghost column-create on-desktop" : "primary"}
      triggerLabel={inColumn ? `Create in ${status}` : undefined}
      shortcut={shortcut ? "create" : undefined}
      trigger={
        <>
          <PlusIcon size={16} aria-hidden />
          Create
        </>
      }
    >
      {(close) => <NewTicketForm projectKey={projectKey} status={status} onDone={close} />}
    </Dialog>
  );
}
