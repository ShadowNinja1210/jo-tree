"use client";

import {
  type Announcements,
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type KeyboardCoordinateGetter,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  rectIntersection,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { ChatCircleIcon, CheckIcon, GitCommitIcon, MagnifyingGlassIcon, PaperclipIcon, PlusIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { unstable_rethrow, useSearchParams } from "next/navigation";
import {
  type ReactNode,
  Suspense,
  startTransition,
  use,
  useEffect,
  useOptimistic,
  useRef,
  useState,
} from "react";
import { moveTicket } from "@/app/actions";
import { swallowNextClick } from "@/app/swallow-click";
import { BuildBadge } from "@/app/build-badge";
import { GrowthMark } from "@/app/growth-mark";
import { PriorityIcon } from "@/app/priority";
import { TypeIcon, typeName } from "@/app/ticket-type";
import type { Build } from "@/lib/builds";
import { type Card, filterCards, firstColumn, latestCards, sortCards, TREE_LIMIT } from "@/lib/board";
import {
  PRIORITY_NAMES,
  type TicketPriority,
  type TicketStatus,
  type TicketType,
} from "@/lib/ticket-fields";
import { Compose } from "./compose";
import { CreateButton } from "./create-button";
import { MoveMenu } from "./move-menu";
import { useStages } from "./stages";
import { notify, onNotice } from "./toast";
import { clearFilters } from "./toolbar";

type CommitCounts = Promise<Record<string, number>>;
type Builds = Promise<Record<string, Build>>;
type Move = (key: string, status: TicketStatus) => void;

// Drop into the column under the pointer. Keyboard dragging has no pointer, so use overlap.
const underPointer: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return args.pointerCoordinates ? hits : rectIntersection(args);
};

// Left and right arrows jump a whole column.
const byColumn: KeyboardCoordinateGetter = (event, { currentCoordinates }) => {
  const step = (document.querySelector<HTMLElement>(".column")?.offsetWidth ?? 280) + 12;
  const moves: Record<string, [number, number]> = {
    ArrowLeft: [-step, 0],
    ArrowRight: [step, 0],
    ArrowUp: [0, -40],
    ArrowDown: [0, 40],
  };
  const by = moves[event.code];
  if (!by) return;
  event.preventDefault();
  return { x: currentCoordinates.x + by[0], y: currentCoordinates.y + by[1] };
};

const counted = (count: number, one: string) => `${count} ${one}${count === 1 ? "" : "s"}`;

const EMPTY: Record<TicketStatus, string> = {
  seed: "No ideas waiting. A new ticket starts here.",
  sapling: "Nothing to do. Move a ticket here when it is ready.",
  growing: "Nothing in progress. Move a ticket here when you start it.",
  tree: "Nothing done yet. Finished tickets land here.",
  pruning: "Nothing to review.",
  flowering: "Nothing being tested.",
  dormant: "Nothing on hold.",
  fallen: "Nothing dropped.",
};

type BoardProps = {
  projectKey: string;
  projectName: string;
  tickets: Card[];
  commits: CommitCounts;
  builds: Builds;
};

export function Board(props: BoardProps) {
  const stages = useStages();
  // Show the move at once; React falls back to the saved tickets if saving fails.
  const [cards, showMove] = useOptimistic(
    props.tickets,
    (current, move: { key: string; status: TicketStatus }) =>
      current.map((card) => (card.key === move.key ? { ...card, status: move.status } : card)),
  );
  // The column with its create box open, and the card being dragged.
  const [composing, setComposing] = useState<TicketStatus>();
  const [dragged, setDragged] = useState<string>();
  const [showOlder, setShowOlder] = useState(false);
  // Which column a phone shows. A wide screen shows them all.
  const [tab, setTab] = useState<TicketStatus>(() => firstColumn(props.tickets));
  const tabs = useRef<HTMLDivElement>(null);
  const params = useSearchParams();
  const query = params.get("q") ?? "";
  const priority = params.get("priority") ?? "";
  const type = params.get("type") ?? "";
  const filtering = Boolean(query.trim() || priority || type);
  const shown = filterCards(cards, query, priority, type);
  const search = params.size ? `?${params}` : "";
  const floating = cards.find((card) => card.key === dragged);

  // Undo's button goes away with its message, so the focus goes back to the card.
  const refocus = useRef<string>(undefined);
  useEffect(() => {
    if (!refocus.current) return;
    const element = document.querySelector<HTMLElement>(`[data-card][aria-label^="${refocus.current} "]`);
    element?.focus();
    if (element && document.activeElement === element) refocus.current = undefined;
  });

  // With more than four tabs they scroll, so bring the open one into view.
  useEffect(() => {
    const row = tabs.current;
    const open = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && open) row.scrollLeft = open.offsetLeft - (row.clientWidth - open.offsetWidth) / 2;
  }, [tab]);

  // A phone shows one column, so switch to the one a new ticket went to.
  useEffect(() => onNotice((notice) => notice.added && setTab(notice.added)), []);

  const sensors = useSensors(
    // Mouse only: on touch screens a swipe scrolls, and "Move" does the moving.
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      keyboardCodes: { start: ["Space"], end: ["Space"], cancel: ["Escape"] },
      coordinateGetter: byColumn,
    }),
  );

  function save(key: string, from: TicketStatus, to: TicketStatus, undoable: boolean) {
    startTransition(async () => {
      showMove({ key, status: to });
      const error = await moveTicket(key, to).catch((thrown: unknown) => {
        unstable_rethrow(thrown); // an expired session redirects by throwing
        return "offline";
      });
      if (error) {
        notify({
          text: `${key} is back in ${stages.name(from)}. Not saved.`,
          action: "Try again",
          run: () => save(key, from, to, undoable),
        });
      } else if (undoable) {
        notify({
          text: `${key} moved to ${stages.name(to)}`,
          action: "Undo",
          run: () => {
            refocus.current = key;
            setTab(from); // a phone can only focus a card it is showing
            save(key, to, from, false);
          },
        });
      }
    });
  }

  // What a screen reader hears while a card is carried, in the board's own words.
  const column = (id: string | number) => stages.name(id as TicketStatus);
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${active.id}.`,
    onDragOver: ({ active, over }) =>
      over ? `${active.id} is over ${column(over.id)}.` : `${active.id} is not over a column.`,
    onDragEnd: ({ active, over }) =>
      over ? `${active.id} dropped in ${column(over.id)}.` : `${active.id} was not moved.`,
    onDragCancel: ({ active }) => `${active.id} was not moved.`,
  };

  const move: Move = (key, status) => {
    const from = cards.find((card) => card.key === key)?.status;
    if (from && from !== status) save(key, from, status, true);
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    swallowNextClick();
    setDragged(undefined);
    if (over) move(String(active.id), over.id as TicketStatus);
  };

  if (cards.length === 0) {
    return (
      <div className="empty">
        <GrowthMark status="seed" filled={false} />
        <h2>No tickets yet</h2>
        <p>A title is enough. It starts in {stages.name("seed")}.</p>
        <CreateButton projectKey={props.projectKey} projectName={props.projectName} />
      </div>
    );
  }

  // Said once, in place of columns that would each have nothing to show.
  if (filtering && shown.length === 0) {
    const named = priority && (PRIORITY_NAMES[priority as TicketPriority] ?? priority);
    return (
      <div className="blank">
        <MagnifyingGlassIcon size={32} className="hint" aria-hidden />
        <h2>No tickets match</h2>
        <p>
          Nothing in {props.projectName} {query.trim() ? `matches “${query.trim()}”` : "fits"}
          {named && ` with priority ${named}`}
          {type && `${named ? " and" : " with"} type ${typeName(type as TicketType)}`}.
        </p>
        <button type="button" onClick={clearFilters}>
          Clear search and filters
        </button>
      </div>
    );
  }

  return (
    <>
      <DndContext
        id="board"
        accessibility={{ announcements }}
        sensors={sensors}
        collisionDetection={underPointer}
        onDragStart={({ active }) => setDragged(String(active.id))}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          swallowNextClick();
          setDragged(undefined);
        }}
      >
        <div ref={tabs} className="tabs" role="group" aria-label="Status">
          {stages.list.map((status) => (
            <button
              key={status}
              type="button"
              data-stage={status}
              aria-pressed={status === tab}
              onClick={() => setTab(status)}
            >
              <span>
                {stages.name(status)} {shown.filter((card) => card.status === status).length}
              </span>
              <small>{stages.hint(status)}</small>
            </button>
          ))}
        </div>
        <div className="board">
          {stages.list.map((status) => {
            const all = shown.filter((card) => card.status === status);
            // A search shows every match, however old.
            const limited = status === "tree" && !filtering && !showOlder;
            const visible = limited ? latestCards(all) : sortCards(all);
            return (
              <Column key={status} status={status} count={all.length} active={status === tab}>
                {visible.map((card) => (
                  <TicketCard
                    key={card.key}
                    card={card}
                    href={`/projects/${props.projectKey}/tickets/${card.key}${search}`}
                    move={move}
                    commits={props.commits}
                    builds={props.builds}
                  />
                ))}
                {all.length === 0 && (
                  <p className="hint">{filtering ? "No matches here." : EMPTY[status]}</p>
                )}
                {status === "tree" && !filtering && all.length > TREE_LIMIT && (
                  <button type="button" className="ghost" onClick={() => setShowOlder(!showOlder)}>
                    {showOlder ? "Show fewer" : `Show older (${all.length - TREE_LIMIT})`}
                  </button>
                )}
                {/* Work is not created finished or dropped. */}
                {status !== "tree" &&
                  status !== "fallen" &&
                  (composing === status ? (
                    <Compose
                      projectKey={props.projectKey}
                      status={status}
                      close={() => setComposing(undefined)}
                    />
                  ) : (
                    <button
                      type="button"
                      className="ghost column-create on-desktop"
                      aria-label={`Create in ${stages.name(status)}`}
                      onClick={() => setComposing(status)}
                    >
                      <PlusIcon size={16} aria-hidden />
                      Create
                    </button>
                  ))}
              </Column>
            );
          })}
        </div>
        {/* A copy follows the pointer, while the card itself stays faded in its place. */}
        <DragOverlay dropAnimation={null}>
          {floating && (
            <div className={`card ticket floating${floating.status === "tree" ? " done" : ""}`} inert>
              <CardBody
                card={floating}
                title={<span className="title">{floating.title}</span>}
                commits={props.commits}
                builds={props.builds}
              />
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </>
  );
}

type ColumnProps = {
  status: TicketStatus;
  count: number;
  active: boolean;
  children: ReactNode;
};

function Column(props: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: props.status });
  const stages = useStages();

  return (
    <section
      ref={setNodeRef}
      data-stage={props.status}
      className={`column${isOver ? " over" : ""}${props.active ? " active" : ""}`}
    >
      <header>
        <h2>{stages.name(props.status)}</h2>
        <span className="hint">{stages.hint(props.status)}</span>
        {props.status === "tree" && <CheckIcon size={16} weight="bold" aria-hidden />}
        <span className="total">{props.count}</span>
      </header>
      {props.children}
    </section>
  );
}

function CommitCount({ ticket, commits }: { ticket: string; commits: CommitCounts }) {
  const count = use(commits)[ticket];
  if (!count) return null;
  return (
    <span className="count" aria-label={counted(count, "commit")}>
      <GitCommitIcon size={14} aria-hidden />
      {count}
    </span>
  );
}

function CardBuild({ ticket, builds }: { ticket: string; builds: Builds }) {
  const build = use(builds)[ticket];
  return build ? <BuildBadge state={build.state} iconOnly /> : null;
}

function TicketCard({
  card,
  href,
  move,
  commits,
  builds,
}: {
  card: Card;
  href: string;
  move: Move;
  commits: CommitCounts;
  builds: Builds;
}) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, isDragging } =
    useDraggable({ id: card.key, attributes: { role: "group" } });

  return (
    <article
      // Both refs are the card, so Space on the link or menu inside does not pick it up.
      ref={(node) => {
        setNodeRef(node);
        setActivatorNodeRef(node);
      }}
      className={`card ticket${card.status === "tree" ? " done" : ""}${
        card.status === "fallen" ? " dropped" : ""
      }${isDragging ? " dragging" : ""}`}
      {...attributes}
      {...listeners}
      // The icons sit above the title link so their names can show, so they pass clicks on.
      onClick={(event) => {
        if (event.defaultPrevented || !(event.target as Element).closest(".type-mark, .priority-mark, .build-mark")) return;
        event.currentTarget.querySelector<HTMLAnchorElement>("a.title")?.click();
      }}
      aria-label={`${card.key} ${card.title}`}
      data-card
    >
      <CardBody
        card={card}
        title={
          <Link className="title" href={href} scroll={false} draggable={false}>
            {card.title}
          </Link>
        }
        menu={
          // Keep presses on the menu from starting a drag.
          <span className="move-slot" onMouseDown={(event) => event.stopPropagation()}>
            <MoveMenu ticket={card.key} status={card.status} move={(to) => move(card.key, to)} />
          </span>
        }
        commits={commits}
        builds={builds}
      />
    </article>
  );
}

/** What a card shows, both in its column and while it is dragged. */
function CardBody({
  card,
  title,
  menu,
  commits,
  builds,
}: {
  card: Card;
  title: ReactNode;
  menu?: ReactNode;
  commits: CommitCounts;
  builds: Builds;
}) {
  const stages = useStages();

  return (
    <>
      {title}
      <footer>
        <GrowthMark status={card.status} filled={card.comments > 0} label={stages.name(card.status)} />
        <TypeIcon type={card.type} />
        <span className="key mono">{card.key}</span>
        <PriorityIcon priority={card.priority} />
        <Suspense>
          <CardBuild ticket={card.key} builds={builds} />
        </Suspense>
        {card.comments > 0 && (
          <span className="count" aria-label={counted(card.comments, "comment")}>
            <ChatCircleIcon size={14} aria-hidden />
            {card.comments}
          </span>
        )}
        {card.files > 0 && (
          <span className="count" aria-label={counted(card.files, "file")}>
            <PaperclipIcon size={14} aria-hidden />
            {card.files}
          </span>
        )}
        <Suspense>
          <CommitCount ticket={card.key} commits={commits} />
        </Suspense>
        {menu}
      </footer>
    </>
  );
}
