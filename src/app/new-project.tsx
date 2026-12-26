"use client";

import { PlusIcon } from "@phosphor-icons/react/ssr";
import { Dialog } from "./dialog";
import { NewProjectForm } from "./new-project-form";

/** The "New project" button and its dialog. `icon` is the small one beside the sidebar heading. */
export function NewProject({ icon }: { icon?: boolean }) {
  return (
    <Dialog
      title="New project"
      triggerClass={icon ? "add ghost" : "primary"}
      triggerLabel={icon ? "New project" : undefined}
      trigger={
        <>
          <PlusIcon size={16} aria-hidden />
          {!icon && "New project"}
        </>
      }
    >
      <NewProjectForm />
    </Dialog>
  );
}
