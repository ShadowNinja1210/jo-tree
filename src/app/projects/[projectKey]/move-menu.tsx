"use client";

import { CaretDownIcon, CheckIcon, DotsThreeIcon } from "@phosphor-icons/react/ssr";
import { Dialog } from "@/app/dialog";
import { GrowthMark } from "@/app/growth-mark";
import { STATUS_HINTS, TICKET_STATUSES, type TicketStatus } from "@/lib/ticket-fields";

type Props = { ticket: string; status: TicketStatus; move: (status: TicketStatus) => void };

/** Moving without dragging, for touch and keyboard. */
export function MoveMenu({ ticket, status, move }: Props) {
  return (
    <Dialog
      title={`Move ${ticket} to`}
      triggerClass="ghost icon move"
      triggerLabel={`Move ${ticket}`}
      trigger={
        <>
          <DotsThreeIcon size={16} weight="bold" className="on-desktop" aria-hidden />
          <span className="on-phone">
            Move to <CaretDownIcon size={12} weight="bold" aria-hidden />
          </span>
        </>
      }
    >
      {(close) => (
        <ul className="choices">
          {TICKET_STATUSES.map((target) => (
            <li key={target}>
              <button
                type="button"
                className="ghost"
                aria-current={target === status ? "true" : undefined}
                onClick={() => {
                  close();
                  move(target);
                }}
              >
                <GrowthMark status={target} filled={false} />
                <span className="name">{target}</span>
                <span className="hint">{STATUS_HINTS[target]}</span>
                {target === status && <CheckIcon size={18} weight="bold" className="chosen" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
