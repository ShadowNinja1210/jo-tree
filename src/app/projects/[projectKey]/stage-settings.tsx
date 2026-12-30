"use client";

import { ArrowDownIcon, ArrowUpIcon, DotsSixVerticalIcon } from "@phosphor-icons/react/ssr";
import { type PointerEvent, useEffect, useId, useRef, useState, useTransition } from "react";
import { saveStages } from "@/app/actions";
import { GrowthMark } from "@/app/growth-mark";
import {
  arriving,
  FALLBACK,
  place,
  sameSettings,
  type StageDraft,
  type TicketCounts,
  turnOff,
  turnOn,
  usualOrder,
  waiting,
} from "@/lib/stage-draft";
import {
  DEFAULT_STAGES,
  defaultStageName,
  shownStageName,
  STAGE_NAME_LIMIT,
  type StageNames,
  STATUS_HINTS,
  TICKET_STATUSES,
  type TicketStatus,
} from "@/lib/ticket-fields";

type Props = {
  projectKey: string;
  stages: TicketStatus[];
  names: StageNames;
  treeNames: boolean;
  /** How many tickets are in each stage. */
  counts: TicketCounts;
};

const counted = (count: number) => `${count} ${count === 1 ? "ticket" : "tickets"}`;

/** Which stages the project uses, in what order, and what they are called. */
export function StageSettings({ projectKey, counts, ...stored }: Props) {
  const [saved, setSaved] = useState<StageDraft>({ ...stored, moves: {} });
  const [draft, setDraft] = useState(saved);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);
  const [asking, setAsking] = useState<TicketStatus>();
  const [said, setSaid] = useState("");
  const [drag, setDrag] = useState<{ status: TicketStatus; to: number }>();
  const [pending, start] = useTransition();
  const list = useRef<HTMLUListElement>(null);
  // What to focus once the list has been drawn again, since a row moves or changes list.
  const focus = useRef<string>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!focus.current) return;
    panel.current?.querySelector<HTMLElement>(focus.current)?.focus();
    focus.current = null;
  });

  const changed = !sameSettings(draft, saved);
  const label = (status: TicketStatus) => shownStageName(status, draft.names, draft.treeNames);
  /** Another stage that is on and shown under the same name. */
  const twin = (status: TicketStatus) =>
    draft.stages.find((each) => each !== status && label(each).toLowerCase() === label(status).toLowerCase());
  const clash = draft.stages.some(twin);
  const off = TICKET_STATUSES.filter((status) => !draft.stages.includes(status));

  function change(next: StageDraft) {
    setDraft(next);
    setDone(false);
    setError(undefined);
  }

  function reorder(status: TicketStatus, to: number) {
    change(place(draft, status, to));
    setSaid(`${label(status)} is now ${to + 1} of ${draft.stages.length}`);
  }

  function step(status: TicketStatus, by: 1 | -1) {
    const to = draft.stages.indexOf(status) + by;
    reorder(status, to);
    // Stay on the same arrow, or on its partner at the end of the list.
    const atEnd = to === (by === -1 ? 0 : draft.stages.length - 1);
    const [same, partner] = by === -1 ? ["up", "down"] : ["down", "up"];
    focus.current = `[data-${atEnd ? partner : same}="${status}"]`;
  }

  function toggle(status: TicketStatus, on: boolean) {
    focus.current = `[data-on="${status}"]`;
    if (on) return change(turnOn(draft, status));
    if (waiting(draft, counts, status)) return setAsking(status);
    change(turnOff(draft, status));
  }

  function save() {
    start(async () => {
      const result = await saveStages(projectKey, {
        stages: draft.stages,
        stageNames: draft.names,
        treeNames: draft.treeNames,
        moveTickets: draft.moves,
      });
      if (!result.saved) return setError(result.error);
      const next = { ...result.saved, moves: {} };
      setSaved(next);
      setDraft(next);
      setError(undefined);
      setDone(true);
    });
  }

  // Dragging, with a mouse or a finger. A line shows where the stage will land.
  function lift(event: PointerEvent, status: TicketStatus) {
    if (event.button) return;
    event.preventDefault();
    list.current!.setPointerCapture(event.pointerId);
    setDrag({ status, to: draft.stages.indexOf(status) });
  }

  function over(event: PointerEvent) {
    if (!drag) return;
    const rows = [...list.current!.children];
    const to = rows.findIndex((row) => {
      const box = row.getBoundingClientRect();
      return event.clientY >= box.top && event.clientY < box.bottom;
    });
    if (to >= 0 && to !== drag.to) setDrag({ ...drag, to });
  }

  function drop() {
    if (drag && drag.to !== draft.stages.indexOf(drag.status)) reorder(drag.status, drag.to);
    setDrag(undefined);
  }

  useEffect(() => {
    if (!drag) return;
    const escape = (event: KeyboardEvent) => event.key === "Escape" && setDrag(undefined);
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [drag]);

  const rowClass = (status: TicketStatus, index: number) => {
    if (!drag) return "stage-row";
    if (status === drag.status) return "stage-row lifted";
    if (index !== drag.to) return "stage-row";
    return `stage-row ${drag.to < draft.stages.indexOf(drag.status) ? "above" : "below"}`;
  };

  // The tree name or the plain one, whatever the project has typed over it.
  const usual = (status: TicketStatus) => (draft.treeNames ? defaultStageName(status) : STATUS_HINTS[status]);

  return (
    <div className="panel-form stage-settings" ref={panel}>
      <div className="stage-head">
        <h2>Stages</h2>
        <label className="check">
          <input
            type="checkbox"
            checked={draft.treeNames}
            onChange={(event) => change({ ...draft, treeNames: event.target.checked })}
          />
          Use tree names
        </label>
      </div>
      <p className="hint">Drag, or use the arrows, to order them. Type a name to replace either set.</p>

      <ul ref={list} onPointerMove={over} onPointerUp={drop} onPointerCancel={() => setDrag(undefined)}>
        {draft.stages.map((status, index) => {
          const fixed = DEFAULT_STAGES.includes(status);
          const about = [draft.treeNames && STATUS_HINTS[status], fixed && "always on"].filter(Boolean).join(", ");
          const coming = arriving(draft, counts, status);
          const shared = draft.names[status]?.trim() ? twin(status) : undefined;
          return (
            <li key={status} className={rowClass(status, index)}>
              {/* The arrows do the same from the keyboard. */}
              <span className="grip" title="Drag to reorder" aria-hidden onPointerDown={(event) => lift(event, status)}>
                <DotsSixVerticalIcon size={18} />
              </span>
              <label className="tick">
                <input
                  type="checkbox"
                  checked
                  disabled={fixed}
                  data-on={status}
                  aria-label={`Use ${usual(status)}`}
                  onChange={() => toggle(status, false)}
                />
              </label>
              <GrowthMark status={status} filled={false} decorative />
              <span className="stage-about">
                <b>{usual(status)}</b>
                <small>{about.charAt(0).toUpperCase() + about.slice(1)}</small>
                {coming > 0 && <small className="coming">{counted(coming)} will move here</small>}
              </span>
              <input
                type="text"
                maxLength={STAGE_NAME_LIMIT}
                autoComplete="off"
                value={draft.names[status] ?? ""}
                placeholder={usual(status)}
                aria-label={`Your own name for ${usual(status)}`}
                aria-invalid={shared ? true : undefined}
                aria-describedby={shared ? `${id}-${status}` : undefined}
                onChange={(event) => change({ ...draft, names: { ...draft.names, [status]: event.target.value } })}
              />
              <span className="arrows">
                <button
                  type="button"
                  data-up={status}
                  disabled={index === 0}
                  aria-label={`Move ${label(status)} up`}
                  onClick={() => step(status, -1)}
                >
                  <ArrowUpIcon size={16} aria-hidden />
                </button>
                <button
                  type="button"
                  data-down={status}
                  disabled={index === draft.stages.length - 1}
                  aria-label={`Move ${label(status)} down`}
                  onClick={() => step(status, 1)}
                >
                  <ArrowDownIcon size={16} aria-hidden />
                </button>
              </span>
              {shared && (
                <span className="down clash" id={`${id}-${status}`} role="alert">
                  Another stage is already called {label(shared)}.
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {off.length > 0 && (
        <>
          <h3>Add a stage</h3>
          <ul>
            {off.map((status) => (
              <li key={status} className="stage-row extra">
                <label className="tick">
                  <input
                    type="checkbox"
                    checked={false}
                    data-on={status}
                    aria-label={`Use ${usual(status)}`}
                    onChange={() => toggle(status, true)}
                  />
                </label>
                <GrowthMark status={status} filled={false} decorative />
                <span className="stage-about">
                  <b>{usual(status)}</b>
                  {draft.treeNames && <small>{STATUS_HINTS[status]}</small>}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <h3>{changed ? "Columns after you save" : "Columns, in order"}</h3>
      <ol className="stage-preview">
        {draft.stages.map((status) => (
          <li key={status} data-stage={status}>
            <GrowthMark status={status} filled={false} decorative />
            {label(status)}
          </li>
        ))}
      </ol>

      {error && <p role="alert" className="down">{error}</p>}
      <div className="buttons">
        <button
          type="button"
          className="ghost"
          disabled={draft.stages.join() === usualOrder(draft.stages).join()}
          onClick={() => change({ ...draft, stages: usualOrder(draft.stages) })}
        >
          Reset order
        </button>
        <span role="status" className="ok">
          {changed ? "Not saved yet" : done ? "Saved" : ""}
        </span>
        {changed && (
          <button type="button" className="ghost" disabled={pending} onClick={() => change(saved)}>
            Discard changes
          </button>
        )}
        <button type="button" className="primary" disabled={pending || !changed || clash} onClick={save}>
          {pending ? "Saving" : "Save stages"}
        </button>
      </div>
      <p className="sr-only" role="status">
        {said}
      </p>

      {asking && (
        <AskWhere
          count={waiting(draft, counts, asking)}
          name={label(asking)}
          choices={draft.stages.filter((each) => each !== asking).map((each) => [each, label(each)])}
          first={FALLBACK[asking]!}
          move={(to) => change(turnOff(draft, asking, to))}
          close={() => {
            focus.current = `[data-on="${asking}"]`;
            setAsking(undefined);
          }}
        />
      )}
    </div>
  );
}

type AskProps = {
  count: number;
  name: string;
  choices: [TicketStatus, string][];
  first: TicketStatus;
  move: (to: TicketStatus) => void;
  close: () => void;
};

/** A stage with tickets cannot be turned off until they have somewhere to go. */
function AskWhere({ count, name, choices, first, move, close }: AskProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [to, setTo] = useState(first);
  useEffect(() => ref.current?.showModal(), []);

  return (
    <dialog ref={ref} className="sheet" aria-labelledby={titleId} onClose={close}>
      <div className="sheet-body">
        <header>
          <h2 id={titleId}>
            {counted(count)} {count === 1 ? "is" : "are"} in {name}
          </h2>
        </header>
        <div className="form">
          <label>
            {count === 1 ? "Move it to" : "Move them to"}
            <select value={to} onChange={(event) => setTo(event.target.value as TicketStatus)}>
              {choices.map(([status, shown]) => (
                <option key={status} value={status}>
                  {shown}
                </option>
              ))}
            </select>
          </label>
          <p className="hint">Nothing moves until you save.</p>
          <div className="buttons">
            <button type="button" onClick={() => ref.current?.close()}>
              Cancel
            </button>
            <button
              type="button"
              className="primary"
              onClick={() => {
                move(to);
                ref.current?.close();
              }}
            >
              Turn off
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
