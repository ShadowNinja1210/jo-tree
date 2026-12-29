"use client";

import {
  type Announcements,
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  KeyboardSensor,
  type KeyboardCoordinateGetter,
  MouseSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { type ReactNode, startTransition, useEffect, useId, useOptimistic, useRef, useState } from "react";
import { byGroup } from "@/lib/groups";
import { moveToGroup } from "./actions";
import { ProjectGroup } from "./project-group";
import { notify } from "./projects/[projectKey]/toast";
import { swallowNextClick } from "./swallow-click";

/** `node` is what the list shows for the project; dragging only moves it between groups. */
export type DragItem = { key: string; name: string; group?: string | null; node: ReactNode };

/** The ids of the places a project can be dropped. */
const ALONE = "alone";
const inGroup = (name: string) => `group:${name}`;
const onProject = (key: string) => `project:${key}`;

/**
 * A mouse drops on what is under the pointer. The keyboard moves the carried project from one
 * place to the next, so it drops on the place it is lined up with, if any.
 */
const whereItIs: CollisionDetection = (args) => {
  if (args.pointerCoordinates) return pointerWithin(args);
  return args.droppableContainers.flatMap((container) => {
    const rect = args.droppableRects.get(container.id);
    const near =
      rect && Math.abs(rect.left - args.collisionRect.left) < 8 && Math.abs(rect.top - args.collisionRect.top) < 8;
    return near ? [{ id: container.id }] : [];
  });
};

// Arrows step through the places in the order they are read.
const byPlace: KeyboardCoordinateGetter = (event, { currentCoordinates, context }) => {
  const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.code];
  const from = context.collisionRect;
  if (!step || !from) return;
  event.preventDefault();
  const places = context.droppableContainers
    .getEnabled()
    .flatMap((container) => context.droppableRects.get(container.id) ?? [])
    .sort((a, b) => a.top - b.top || a.left - b.left);
  const after = (rect: { top: number; left: number }) =>
    rect.top - from.top > 7 || (Math.abs(rect.top - from.top) <= 7 && rect.left - from.left > 7);
  const before = (rect: { top: number; left: number }) =>
    from.top - rect.top > 7 || (Math.abs(rect.top - from.top) <= 7 && from.left - rect.left > 7);
  const next = step > 0 ? places.find(after) : places.findLast(before);
  if (!next) return;
  return { x: currentCoordinates.x + next.left - from.left, y: currentCoordinates.y + next.top - from.top };
};

type Props = {
  items: DragItem[];
  /** The sidebar is a plain list; the projects page is a grid of cards. */
  place: "nav" | "page";
  /** The open project's key, so a closed group can show it holds it. */
  current?: string;
};

/**
 * The projects in their groups. Drag one onto a group to add it, out to the others to take it
 * out, or onto another that has no group to start a new group with both.
 */
export function ProjectDrag({ items, place, current }: Props) {
  const id = useId();
  // Show the move at once; React falls back to the saved groups if saving fails.
  const [shown, showMove] = useOptimistic(items, (old, move: { keys: string[]; group: string }) =>
    old.map((item) => (move.keys.includes(item.key) ? { ...item, group: move.group } : item)),
  );
  const [dragged, setDragged] = useState<string>();
  // Two projects waiting for the name of the group they are about to start.
  const [pair, setPair] = useState<string[]>();
  const sensors = useSensors(
    // Mouse only, as on the board: on touch screens a swipe scrolls.
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      // Space picks up, so Enter still opens the project.
      keyboardCodes: { start: ["Space"], end: ["Space"], cancel: ["Escape"] },
      coordinateGetter: byPlace,
    }),
  );

  // A moved project is drawn again in its new place, so the focus has to follow it there.
  const refocus = useRef<string>(undefined);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!refocus.current) return;
    const link = root.current?.querySelector<HTMLElement>(`[data-drag="${refocus.current}"] a`);
    link?.focus();
    if (link && document.activeElement === link) refocus.current = undefined;
  });

  const { groups, alone } = byGroup(shown);
  const carried = shown.find((item) => item.key === dragged);
  const nameOf = (key: string | number) => shown.find((item) => item.key === key)?.name ?? String(key);
  const spoken = (target: string | number) => {
    const [kind, value] = String(target).split(":");
    if (kind === "group") return `the ${value} group`;
    if (kind === "project") return `${nameOf(value)}, to make a new group`;
    return "the projects with no group";
  };
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${nameOf(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${nameOf(active.id)} is over ${spoken(over.id)}.` : `${nameOf(active.id)} is not over a group.`,
    onDragEnd: ({ active, over }) =>
      over ? `${nameOf(active.id)} dropped on ${spoken(over.id)}.` : `${nameOf(active.id)} was not moved.`,
    onDragCancel: ({ active }) => `${nameOf(active.id)} was not moved.`,
  };

  function save(keys: string[], group: string) {
    startTransition(async () => {
      showMove({ keys, group });
      const error = await moveToGroup(keys, group).catch(() => "Not saved. Check your connection.");
      if (error) notify({ text: error, action: "Try again", run: () => save(keys, group) });
    });
  }

  function onDragEnd({ active, over, activatorEvent }: DragEndEvent) {
    swallowNextClick();
    setDragged(undefined);
    if (!over) return;
    const key = String(active.id);
    const [kind, value] = String(over.id).split(":");
    if (kind === "project") return setPair([value, key]);
    if (activatorEvent instanceof KeyboardEvent) refocus.current = key;
    save([key], kind === "group" ? value : "");
  }

  const list = (projects: DragItem[], lone: boolean) => {
    const contents = projects.map((item) => (
      <Draggable
        key={item.key}
        item={item}
        as={place === "page" ? "li" : "div"}
        // Only two projects with no group can start one.
        target={lone && carried !== undefined && !carried.group && carried.key !== item.key}
      />
    ));
    // The sidebar is already a column, so it needs no list around its links.
    if (place === "nav") return contents;
    return <ul className={lone ? "project-grid alone" : "project-grid"}>{contents}</ul>;
  };

  return (
    <div ref={root} className={`project-drag ${place}`}>
      <DndContext
        id={id}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable:
              "To move a project to another group, press Space, then the arrow keys. Space drops it and Escape cancels.",
          },
        }}
        sensors={sensors}
        collisionDetection={whereItIs}
        onDragStart={({ active }) => setDragged(String(active.id))}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          swallowNextClick();
          setDragged(undefined);
        }}
      >
        {groups.map((group) => (
          <Drop key={group.name} id={inGroup(group.name)} off={carried?.group === group.name} className="group-drop">
            <ProjectGroup
              name={group.name}
              place={place}
              count={group.projects.length}
              className={[
                `${place}-group`,
                group.projects.some((item) => item.key === current) && "holds-current",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              {list(group.projects, false)}
            </ProjectGroup>
          </Drop>
        ))}
        <Drop id={ALONE} off={!carried?.group} className="alone-drop">
          {alone.length > 0 && list(alone, true)}
          {carried?.group && <p className="drop-hint">Drop here to take it out of its group</p>}
        </Drop>
        <DragOverlay dropAnimation={null}>
          {carried && <div className="drag-chip">{carried.name}</div>}
        </DragOverlay>
      </DndContext>
      {pair && <NewGroup names={pair.map(nameOf)} save={(name) => save(pair, name)} close={() => setPair(undefined)} />}
    </div>
  );
}

function Drop({ id, off, className, children }: { id: string; off: boolean; className: string; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id, disabled: off });

  return (
    <div ref={setNodeRef} className={isOver ? `${className} drop-over` : className}>
      {children}
    </div>
  );
}

/** A project that can be picked up, and, with `target`, be dropped on. */
function Draggable({ item, as: Element, target }: { item: DragItem; as: "li" | "div"; target?: boolean }) {
  const drag = useDraggable({ id: item.key });
  const drop = useDroppable({ id: onProject(item.key), disabled: !target });

  return (
    <Element
      // The link inside takes the focus, so no activator is set and its key presses count.
      ref={(node: HTMLElement | null) => {
        drag.setNodeRef(node);
        drop.setNodeRef(node);
      }}
      className={`drag-item${drag.isDragging ? " dragging" : ""}${drop.isOver ? " drop-over" : ""}`}
      data-drag={item.key}
      role={Element === "div" ? "group" : undefined}
      aria-describedby={drag.attributes["aria-describedby"]}
      // Without this the browser drags the link's address instead.
      onDragStart={(event) => event.preventDefault()}
      {...drag.listeners}
    >
      {item.node}
    </Element>
  );
}

/** Asks what to call the group two projects were just dropped into. */
function NewGroup({ names, save, close }: { names: string[]; save: (name: string) => void; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => ref.current?.showModal(), []);

  return (
    <dialog ref={ref} className="sheet" aria-labelledby={titleId} onClose={close}>
      <div className="sheet-body">
        <header>
          <h2 id={titleId}>New group</h2>
        </header>
        <form
          className="form"
          onSubmit={(event) => {
            event.preventDefault();
            const name = String(new FormData(event.currentTarget).get("group")).trim();
            if (!name) return;
            save(name);
            ref.current?.close();
          }}
        >
          <label>
            Name
            <input name="group" required maxLength={40} autoComplete="off" placeholder="Such as IOT" autoFocus />
          </label>
          <p className="hint">{names.join(" and ")} will be in it.</p>
          <div className="buttons">
            <button type="button" onClick={() => ref.current?.close()}>
              Cancel
            </button>
            <button className="primary">Create group</button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
