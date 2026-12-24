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
import Link from "next/link";
import { type ReactNode, startTransition, useOptimistic, useState } from "react";
import { moveTicket } from "@/app/actions";
import { TICKET_STATUSES, type TicketPriority, type TicketStatus } from "@/lib/ticket-fields";

type Card = { key: string; title: string; status: TicketStatus; priority: TicketPriority };
type Move = (key: string, status: TicketStatus) => void;

// Drop into the column under the pointer. Keyboard dragging has no pointer, so use overlap.
const underPointer: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return args.pointerCoordinates ? hits : rectIntersection(args);
};

export function Board({ tickets }: { tickets: Card[] }) {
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
                  <TicketCard key={card.key} card={card} move={move} />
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

function TicketCard({ card, move }: { card: Card; move: Move }) {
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
        <strong>{card.key}</strong>
        <span className={`priority ${card.priority}`}>{card.priority}</span>
        {/* Only the handle drags, so swiping the card still scrolls the page. */}
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="handle"
          aria-label={`Drag ${card.key}`}
          {...attributes}
          {...listeners}
        >
          ⠿
        </button>
      </header>
      <p>
        <Link href={`/tickets/${card.key}`}>{card.title}</Link>
      </p>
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
