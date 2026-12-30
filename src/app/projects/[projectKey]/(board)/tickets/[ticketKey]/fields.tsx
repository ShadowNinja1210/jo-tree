"use client";

import { PencilSimpleIcon } from "@phosphor-icons/react/ssr";
import { unstable_rethrow } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { changeTicket } from "@/app/actions";
import { GrowthMark } from "@/app/growth-mark";
import { Markdown } from "@/app/markdown";
import { PriorityIcon, priorityOptions } from "@/app/priority";
import { TypeIcon } from "@/app/ticket-type";
import {
  stagePaths,
  TICKET_TYPES,
  type TicketPriority,
  type TicketStatus,
  type TicketType,
} from "@/lib/ticket-fields";
import { setItem } from "@/lib/markdown";
import { useStages } from "../../../stages";

/** Saves one field and remembers how it went. */
function useSave(ticketKey: string) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ error?: string; saved?: boolean }>({});

  // "Saved" goes away again after a moment.
  useEffect(() => {
    if (!result.saved) return;
    const timer = setTimeout(() => setResult({}), 2000);
    return () => clearTimeout(timer);
  }, [result]);

  const save = (name: string, value: string, done?: () => void) =>
    start(async () => {
      try {
        const error = await changeTicket(ticketKey, { [name]: value });
        setResult(error ? { error } : { saved: true });
        if (!error) done?.();
      } catch (error) {
        unstable_rethrow(error); // an expired session redirects by throwing
        setResult({ error: "Not saved. Check your connection." });
      }
    });

  return { save, pending, ...result };
}

function SaveState({ state, retry }: { state: ReturnType<typeof useSave>; retry: () => void }) {
  if (state.error) {
    return (
      <span className="save-state down" role="alert">
        {state.error}{" "}
        <button type="button" onClick={retry}>
          Try again
        </button>
      </span>
    );
  }
  return (
    <span className="save-state hint" role="status">
      {state.pending ? "Saving" : state.saved ? "Saved" : ""}
    </span>
  );
}

type FieldProps = { ticketKey: string; name: "title" | "description"; label: string; value: string };

export function InlineField({ ticketKey, name, label, value }: FieldProps) {
  const [text, setText] = useState(value);
  const [saved, setSaved] = useState(value);
  const [seen, setSeen] = useState(value);
  const state = useSave(ticketKey);
  const [editing, setEditing] = useState(false);

  // The server has a new value: show it, unless there is unsaved typing here.
  if (value !== seen) {
    setSeen(value);
    setSaved(value);
    if (text === saved) setText(value);
  }

  const store = (next: string) => {
    if (next !== saved) state.save(name, next, () => setSaved(next));
  };
  const save = () => store(text);

  // A description reads formatted until it is being edited.
  if (name === "description" && !editing && text.trim()) {
    return (
      <div className={`inline ${name}`}>
        <Reading
          source={text}
          edit={() => setEditing(true)}
          change={(next) => {
            setText(next);
            store(next);
          }}
        />
        <SaveState state={state} retry={save} />
      </div>
    );
  }

  return (
    <div className={`inline ${name}`}>
      <div className="editable">
        <textarea
          aria-label={label}
          rows={name === "title" ? 1 : 3}
          maxLength={name === "title" ? 200 : 20_000}
          placeholder={name === "title" ? "Title" : "Add a description"}
          value={text}
          autoFocus={editing} // opened from the formatted text
          onFocus={() => setEditing(true)}
          onChange={(event) => setText(event.target.value)}
          onBlur={() => {
            setEditing(false);
            save();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault(); // undo the typing, and keep the panel open
              setText(saved);
            } else if (event.key === "Enter" && (name === "title" || event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
        />
        <PencilSimpleIcon size={16} aria-hidden />
      </div>
      <SaveState state={state} retry={save} />
    </div>
  );
}

type ReadingProps = { source: string; edit: () => void; change: (next: string) => void };

/** Links open and boxes tick. A click on the other words, or the pencil, edits the text. */
function Reading({ source, edit, change }: ReadingProps) {
  return (
    <div
      className="md reading"
      onClick={(event) => {
        // Not a click on a link or a box, or the end of a selection.
        if ((event.target as Element).closest("a, button, label")) return;
        if (!window.getSelection()?.toString()) edit();
      }}
    >
      <button type="button" className="ghost icon pen" aria-label="Edit description" title="Edit" onClick={edit}>
        <PencilSimpleIcon size={16} aria-hidden />
      </button>
      <Markdown source={source} tick={(line, done) => change(setItem(source, line, done))} />
    </div>
  );
}

/** Shows the saved value at once, and follows the server when it changes. */
function useChoice<T extends string>(ticketKey: string, name: "status" | "priority" | "type", value: T) {
  const [chosen, setChosen] = useState(value);
  const [seen, setSeen] = useState(value);
  const state = useSave(ticketKey);

  if (value !== seen) {
    setSeen(value);
    setChosen(value);
  }

  const choose = (next: T) => {
    setChosen(next);
    state.save(name, next);
  };
  return { chosen, choose, state };
}

const title = (word: string) => word[0].toUpperCase() + word.slice(1);

type StepsProps = { ticketKey: string; value: TicketStatus; filled: boolean };

/** The status, as the stages a ticket grows through, and the places it can be set aside. */
export function StatusSteps({ ticketKey, value, filled }: StepsProps) {
  const { chosen, choose, state } = useChoice(ticketKey, "status", value);
  const stages = useStages();
  const { steps, aside } = stagePaths(stages.list);
  const at = steps.indexOf(chosen); // -1 while it is set aside
  const row = useRef<HTMLOListElement>(null);

  // More steps than fit scroll sideways, so start at the current one.
  useEffect(() => {
    const list = row.current;
    const current = list?.querySelector<HTMLElement>(".current");
    if (list && current) list.scrollLeft = current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
  }, [chosen]);

  return (
    <div className="status-steps">
      <ol ref={row} aria-label="Status">
        {steps.map((status, index) => (
          <li
            key={status}
            data-stage={status}
            className={index === at ? "current" : index < at ? "passed" : "ahead"}
          >
            <button
              type="button"
              className="ghost"
              aria-current={index === at ? "step" : undefined}
              onClick={() => index !== at && choose(status)}
            >
              <GrowthMark status={status} filled={filled} decorative />
              <span className="name">{stages.name(status)}</span>
              <small>{stages.hint(status)}</small>
            </button>
          </li>
        ))}
      </ol>
      {at < 0 && <p className="hint">This ticket is in {stages.name(chosen)}. Choose a step to bring it back.</p>}
      {aside.length > 0 && (
        <div className="set-aside" role="group" aria-label="Set aside">
          <span className="hint">Set aside</span>
          {aside.map((status) => (
            <button
              key={status}
              type="button"
              data-stage={status}
              aria-pressed={status === chosen}
              onClick={() => status !== chosen && choose(status)}
            >
              <GrowthMark status={status} filled={filled} decorative />
              <span className="name">{stages.name(status)}</span>
              <small>{stages.hint(status)}</small>
            </button>
          ))}
        </div>
      )}
      <SaveState state={state} retry={() => state.save("status", chosen)} />
    </div>
  );
}

export function TypeSelect({ ticketKey, value }: { ticketKey: string; value: TicketType }) {
  const { chosen, choose, state } = useChoice(ticketKey, "type", value);

  return (
    <div className="pick type-pick">
      <span className="pick-box">
        <TypeIcon type={chosen} decorative />
        <select
          aria-label="Type"
          value={chosen}
          onChange={(event) => choose(event.target.value as TicketType)}
        >
          {TICKET_TYPES.map((type) => (
            <option key={type} value={type}>
              {title(type)}
            </option>
          ))}
        </select>
      </span>
      <SaveState state={state} retry={() => state.save("type", chosen)} />
    </div>
  );
}

export function PrioritySelect({ ticketKey, value }: { ticketKey: string; value: TicketPriority }) {
  const { chosen, choose, state } = useChoice(ticketKey, "priority", value);

  return (
    <div className={`pick priority-pick ${chosen}`}>
      <span className="pick-box">
        <PriorityIcon priority={chosen} decorative />
        <select
          aria-label="Priority"
          value={chosen}
          onChange={(event) => choose(event.target.value as TicketPriority)}
        >
          {priorityOptions}
        </select>
      </span>
      <SaveState state={state} retry={() => state.save("priority", chosen)} />
    </div>
  );
}
