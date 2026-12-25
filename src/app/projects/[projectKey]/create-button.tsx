"use client";

import { Dialog } from "@/app/dialog";
import { NewTicketForm } from "./new-ticket-form";

export function CreateButton({ projectKey }: { projectKey: string }) {
  return (
    <Dialog title="New ticket" trigger="Create" triggerClass="primary">
      {(close) => <NewTicketForm projectKey={projectKey} onDone={close} />}
    </Dialog>
  );
}
