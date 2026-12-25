"use client";

import { unstable_rethrow } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { changeTicket } from "@/app/actions";
import { TICKET_PRIORITIES, TICKET_STATUSES } from "@/lib/ticket-fields";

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

  // The server has a new value: show it, unless there is unsaved typing here.
  if (value !== seen) {
    setSeen(value);
    setSaved(value);
    if (text === saved) setText(value);
  }

  const save = () => {
    if (text !== saved) state.save(name, text, () => setSaved(text));
  };

  return (
    <div className={`inline ${name}`}>
      <textarea
        aria-label={label}
        rows={name === "title" ? 1 : 3}
        maxLength={name === "title" ? 200 : 20_000}
        placeholder={name === "title" ? "Title" : "Add a description"}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onBlur={save}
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
      <SaveState state={state} retry={save} />
    </div>
  );
}

function Select(props: {
  ticketKey: string;
  name: "status" | "priority";
  label: string;
  value: string;
  options: readonly string[];
}) {
  const [chosen, setChosen] = useState(props.value);
  const [seen, setSeen] = useState(props.value);
  const state = useSave(props.ticketKey);

  if (props.value !== seen) {
    setSeen(props.value);
    setChosen(props.value);
  }

  return (
    <div className="pick">
      <label>
        {props.label}
        <select
          value={chosen}
          onChange={(event) => {
            setChosen(event.target.value);
            state.save(props.name, event.target.value);
          }}
        >
          {props.options.map((option) => (
            <option key={option} value={option}>
              {option[0].toUpperCase() + option.slice(1)}
            </option>
          ))}
        </select>
      </label>
      <SaveState state={state} retry={() => state.save(props.name, chosen)} />
    </div>
  );
}

export function StatusSelect({ ticketKey, value }: { ticketKey: string; value: string }) {
  return (
    <Select ticketKey={ticketKey} name="status" label="Status" value={value} options={TICKET_STATUSES} />
  );
}

export function PrioritySelect({ ticketKey, value }: { ticketKey: string; value: string }) {
  return (
    <Select
      ticketKey={ticketKey}
      name="priority"
      label="Priority"
      value={value}
      options={TICKET_PRIORITIES}
    />
  );
}
