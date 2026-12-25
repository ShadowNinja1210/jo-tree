"use client";

import {
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  rectIntersection,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { ChatCircleIcon, DotsSixVerticalIcon, GitCommitIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { type ReactNode, Suspense, startTransition, use, useOptimistic, useState } from "react";
import { moveTicket } from "@/app/actions";
import { GrowthMark } from "@/app/growth-mark";
import { Priority } from "@/app/priority";
import { TICKET_STATUSES, type TicketPriority, type TicketStatus } from "@/lib/ticket-fields";

type Card = {
  key: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  comments: number;
};
type CommitCounts = Promise<Record<string, number>>;
type Move = (key: string, status: TicketStatus) => void;

// Drop into the column under the pointer. Keyboard dragging has no pointer, so use overlap.
const underPointer: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return args.pointerCoordinates ? hits : rectIntersection(args);
};

export function Board({ tickets, commits }: { tickets: Card[]; commits: CommitCounts }) {
  // Show the move at once; React falls back to the saved tickets if saving fails.
  const [cards, showMove] = useOptimistic(
    tickets,
    (current, move: { key: string; status: TicketStatus }) =>
      current.map((card) => (card.key === move.key ? { ...card, status: move.status } : card)),
  );
  const [error, setError] = useState<string>();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );

  const move: Move = (key, status) => {
    if (cards.find((card) => card.key === key)?.status === status) return;
    startTransition(async () => {
      showMove({ key, status });
      setError(await moveTicket(key, status));
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over) move(String(active.id), over.id as TicketStatus);
  };

  return (
    <>
      {error && <p role="alert" className="down">{error}</p>}
      <DndContext
        id="board"
        sensors={sensors}
        collisionDetection={underPointer}
        onDragEnd={onDragEnd}
      >
        <div className="board">
          {TICKET_STATUSES.map((status) => {
            const inColumn = cards.filter((card) => card.status === status);
            return (
              <Column key={status} status={status} count={inColumn.length}>
                {inColumn.map((card) => (
                  <TicketCard key={card.key} card={card} move={move} commits={commits} />
                ))}
              </Column>
            );
          })}
        </div>
      </DndContext>
    </>
  );
}

function Column(props: { status: TicketStatus; count: number; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: props.status });

  return (
    <section ref={setNodeRef} className={isOver ? "column over" : "column"}>
      <h2>
        {props.status} <span>{props.count}</span>
      </h2>
      {props.children}
    </section>
  );
}

function CommitCount({ ticket, commits }: { ticket: string; commits: CommitCounts }) {
  const count = use(commits)[ticket];
  if (!count) return null;
  return (
    <span className="count" aria-label={`${count} commits`}>
      <GitCommitIcon size={14} aria-hidden />
      {count}
    </span>
  );
}

function TicketCard({ card, move, commits }: { card: Card; move: Move; commits: CommitCounts }) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, isDragging } =
    useDraggable({ id: card.key });

  return (
    <article
      ref={setNodeRef}
      className={isDragging ? "card ticket dragging" : "card ticket"}
      style={
        transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined
      }
    >
      <header>
        <GrowthMark status={card.status} filled={card.comments > 0} />
        <span className="key mono">{card.key}</span>
        {/* Only the handle drags, so swiping the card still scrolls the page. */}
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="handle"
          aria-label={`Drag ${card.key}`}
          {...attributes}
          {...listeners}
        >
          <DotsSixVerticalIcon size={16} aria-hidden />
        </button>
      </header>
      <Link className="title" href={`/tickets/${card.key}`}>
        {card.title}
      </Link>
      <footer>
        <Priority priority={card.priority} />
        {card.comments > 0 && (
          <span className="count" aria-label={`${card.comments} comments`}>
            <ChatCircleIcon size={14} aria-hidden />
            {card.comments}
          </span>
        )}
        <Suspense>
          <CommitCount ticket={card.key} commits={commits} />
        </Suspense>
      </footer>
      <select
        aria-label={`Status of ${card.key}`}
        value={card.status}
        onChange={(event) => move(card.key, event.target.value as TicketStatus)}
      >
        {TICKET_STATUSES.map((status) => (
          <option key={status}>{status}</option>
        ))}
      </select>
    </article>
  );
}
