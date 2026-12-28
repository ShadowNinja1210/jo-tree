"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { postComment } from "@/app/actions";
import { Markdown } from "@/app/markdown";
import { LocalTime } from "./local-time";

type Props = { ticketKey: string; comments: { body: string; createdAt: string }[] };

/** Newest first, with the field on top. */
export function Comments({ ticketKey, comments }: Props) {
  const [state, action, pending] = useActionState(postComment.bind(null, ticketKey), {});
  const list = useRef<HTMLUListElement>(null);
  const count = useRef(comments.length);
  const field = useRef<HTMLTextAreaElement>(null);
  const [filled, setFilled] = useState(false);

  // Posting empties the field, and a refused post puts the words back.
  useEffect(() => setFilled(Boolean(field.current?.value.trim())), [state, comments.length]);

  // Set when M was pressed on a card.
  useEffect(() => {
    if (!sessionStorage.getItem("jotree-comment")) return;
    // After the panel has opened and taken the focus.
    const timer = setTimeout(() => {
      sessionStorage.removeItem("jotree-comment");
      field.current?.focus();
    });
    return () => clearTimeout(timer);
  }, []);

  // On a phone the keyboard hides the list, so bring the new comment into view.
  useEffect(() => {
    if (comments.length > count.current && window.matchMedia("(max-width: 47.99rem)").matches) {
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      list.current?.firstElementChild?.scrollIntoView({
        block: "center",
        behavior: still ? "auto" : "smooth",
      });
    }
    count.current = comments.length;
  }, [comments.length]);

  return (
    <section>
      <form action={action} className="form comment-form">
        <textarea
          ref={field}
          name="body"
          rows={2}
          required
          aria-label="Add a comment"
          placeholder="Add a comment"
          defaultValue={state.values?.body}
          onChange={(event) => setFilled(Boolean(event.target.value.trim()))}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
        {state.error && <p role="alert" className="down">{state.error}</p>}
        <button className="primary" disabled={pending || !filled}>
          {pending ? "Saving" : "Comment"}
        </button>
      </form>
      <ul ref={list}>
        {comments.map((comment) => (
          <li key={comment.createdAt}>
            <small className="hint">
              <LocalTime iso={comment.createdAt} />
            </small>
            <div className="md">
              <Markdown source={comment.body} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
