"use client";

import { CaretDownIcon, CheckIcon, CopyIcon, DotsThreeIcon } from "@phosphor-icons/react/ssr";
import { type KeyboardEvent, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Dialog } from "@/app/dialog";
import { GrowthMark } from "@/app/growth-mark";
import { stagePaths, type TicketStatus } from "@/lib/ticket-fields";
import { useStages } from "./stages";
import { notify } from "./toast";

type Props = { ticket: string; status: TicketStatus; move: (status: TicketStatus) => void };

/** Moving without dragging: a small menu with a mouse, a sheet from the bottom on a phone. */
export function MoveMenu(props: Props) {
  return (
    <>
      <CardMenu {...props} />
      <span className="on-phone">
        <MoveSheet {...props} />
      </span>
    </>
  );
}

type StagesProps = Pick<Props, "status"> & {
  role?: "menuitem";
  pick: (status: TicketStatus) => void;
};

function Stages({ status, role, pick }: StagesProps) {
  const stages = useStages();
  // Where a ticket is set aside comes last, below a line.
  const { aside } = stagePaths(stages.list);
  const ordered = [...stages.list.filter((target) => !aside.includes(target)), ...aside];
  return ordered.map((target) => (
    <li key={target} role={role && "none"} className={target === aside[0] ? "apart" : undefined}>
      <button
        type="button"
        className="ghost"
        role={role}
        aria-current={target === status ? "true" : undefined}
        onClick={() => pick(target)}
      >
        <GrowthMark status={target} filled={false} decorative />
        <span className="name">{stages.name(target)}</span>
        <span className="hint">{stages.hint(target)}</span>
        {target === status && <CheckIcon size={16} weight="bold" className="chosen" aria-hidden />}
      </button>
    </li>
  ));
}

function MoveSheet({ ticket, status, move }: Props) {
  return (
    <Dialog
      title={`Move ${ticket} to`}
      triggerClass="ghost icon move"
      triggerLabel={`Move ${ticket}`}
      trigger={
        <span>
          Move to <CaretDownIcon size={12} weight="bold" aria-hidden />
        </span>
      }
    >
      {(close) => (
        <ul className="choices">
          <Stages
            status={status}
            pick={(target) => {
              close();
              move(target);
            }}
          />
        </ul>
      )}
    </Dialog>
  );
}

function CardMenu({ ticket, status, move }: Props) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => menu.current?.hidePopover();

  // A popover sits in the top layer, so it is placed against the window, under its button.
  useLayoutEffect(() => {
    const element = menu.current;
    if (!open || !element || !trigger.current) return;
    const button = trigger.current.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = element;
    const below = button.bottom + 4;
    element.style.left = `${Math.max(8, Math.min(button.right - width, window.innerWidth - width - 8))}px`;
    element.style.top = `${below + height > window.innerHeight - 8 ? Math.max(8, button.top - height - 4) : below}px`;
    element.querySelector("button")?.focus();
  }, [open]);

  // It does not follow its card, so scrolling closes it.
  useEffect(() => {
    if (!open) return;
    window.addEventListener("scroll", close, true);
    return () => window.removeEventListener("scroll", close, true);
  }, [open]);

  function arrows(event: KeyboardEvent) {
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const items = [...menu.current!.querySelectorAll("button")];
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    items[(at + step + items.length) % items.length].focus();
  }

  async function copy() {
    close();
    try {
      await navigator.clipboard.writeText(ticket);
    } catch {
      return; // the browser refused; the key is on the card
    }
    notify({ text: `${ticket} copied` });
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="ghost icon move on-desktop"
        aria-label={`Move ${ticket}`}
        aria-haspopup="menu"
        popoverTarget={id}
      >
        <DotsThreeIcon size={16} weight="bold" aria-hidden />
      </button>
      <div
        ref={menu}
        id={id}
        popover="auto"
        role="menu"
        aria-label={`Move ${ticket}`}
        className="card-menu"
        onToggle={(event) => setOpen(event.newState === "open")}
        onKeyDown={arrows}
      >
        {open && (
          <>
            <p role="presentation">Move to</p>
            <ul role="none">
              <Stages
                status={status}
                role="menuitem"
                pick={(target) => {
                  close();
                  move(target);
                }}
              />
            </ul>
            <hr />
            <button type="button" className="ghost" role="menuitem" onClick={copy}>
              <CopyIcon size={16} aria-hidden />
              Copy {ticket}
            </button>
          </>
        )}
      </div>
    </>
  );
}
