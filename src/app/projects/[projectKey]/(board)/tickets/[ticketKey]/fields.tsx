"use client";

import { PencilSimpleIcon } from "@phosphor-icons/react/ssr";
import { unstable_rethrow } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { changeTicket } from "@/app/actions";
import { GrowthMark } from "@/app/growth-mark";
import { PriorityIcon, priorityOptions } from "@/app/priority";
import { TypeIcon } from "@/app/ticket-type";
import {
  TICKET_STATUSES,
  TICKET_TYPES,
  type TicketPriority,
  type TicketStatus,
  type TicketType,
} from "@/lib/ticket-fields";
import { checklistBlocks, hasChecklist, setItem } from "@/lib/checklist";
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

  // A description with a checklist reads as one until it is being edited.
  if (name === "description" && !editing && hasChecklist(text)) {
    return (
      <div className={`inline ${name}`}>
        <Checklist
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
          autoFocus={editing} // opened from the checklist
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

type ChecklistProps = { source: string; edit: () => void; change: (next: string) => void };

/** Boxes that can be ticked. A click on the other words, or the pencil, edits the text. */
function Checklist({ source, edit, change }: ChecklistProps) {
  return (
    <div className="checklist">
      <button type="button" className="ghost icon" aria-label="Edit description" title="Edit" onClick={edit}>
        <PencilSimpleIcon size={16} aria-hidden />
      </button>
      {checklistBlocks(source).map((block, index) =>
        block.kind === "text" ? (
          <p key={index} onClick={() => !window.getSelection()?.toString() && edit()}>
            {block.text}
          </p>
        ) : (
          <label key={index} style={{ marginLeft: `${block.depth * 1.5}rem` }}>
            <input
              type="checkbox"
              checked={block.done}
              onChange={(event) => change(setItem(source, block.line, event.target.checked))}
            />
            <span>{block.text}</span>
          </label>
        ),
      )}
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

/** The status, as the four stages a ticket grows through. */
export function StatusSteps({ ticketKey, value, filled }: StepsProps) {
  const { chosen, choose, state } = useChoice(ticketKey, "status", value);
  const at = TICKET_STATUSES.indexOf(chosen);
  const stages = useStages();

  return (
    <div className="status-steps">
      <ol aria-label="Status">
        {TICKET_STATUSES.map((status, index) => (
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
