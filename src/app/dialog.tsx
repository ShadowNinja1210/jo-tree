"use client";

import { XIcon } from "@phosphor-icons/react/ssr";
import { type ReactNode, useId, useRef, useState } from "react";

type Props = {
  trigger: ReactNode;
  triggerClass?: string;
  triggerLabel?: string;
  title: string;
  /** An extra class for this dialog. */
  sheetClass?: string;
  /** Lets a keyboard shortcut find the button. */
  shortcut?: string;
  children: ReactNode | ((close: () => void) => ReactNode);
};

/** A button that opens a native dialog. On a phone it rises from the bottom. */
export function Dialog(props: Props) {
  const { trigger, triggerClass, triggerLabel, sheetClass, title, shortcut, children } = props;
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // The contents only exist while open, so every opening starts fresh.
  const [open, setOpen] = useState(false);
  const close = () => ref.current?.close();

  return (
    <>
      <button
        type="button"
        className={triggerClass}
        aria-label={triggerLabel}
        data-shortcut={shortcut}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
          ref.current?.showModal();
        }}
      >
        {trigger}
      </button>
      <dialog
        ref={ref}
        className={sheetClass ? `sheet ${sheetClass}` : "sheet"}
        aria-labelledby={titleId}
        // A dialog inside this one also reports closing; only our own counts.
        onClose={(event) => event.target === ref.current && setOpen(false)}
        // A click on the dialog itself, not its contents, is a click on the backdrop.
        onClick={(event) => event.target === ref.current && close()}
      >
        {open && (
          <div className="sheet-body">
            <header>
              <h2 id={titleId}>{title}</h2>
              <button type="button" className="ghost icon" aria-label="Close" onClick={close}>
                <XIcon size={16} aria-hidden />
              </button>
            </header>
            {typeof children === "function" ? children(close) : children}
          </div>
        )}
      </dialog>
    </>
  );
}
