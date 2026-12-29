import {
  TICKET_PRIORITIES,
  TICKET_TYPES,
  type TicketPriority,
  type TicketStatus,
  type TicketType,
} from "./ticket-fields";

export type Card = {
  key: string;
  number: number; // order of creation, so a lower number is older
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  type: TicketType;
  comments: number;
  files: number;
  updatedAt: number;
};

export const TREE_LIMIT = 10;

/** The column a phone opens on: the work in hand, else what is next, else what is there. */
export function firstColumn(cards: Card[]): TicketStatus {
  const order: TicketStatus[] = ["growing", "pruning", "flowering", "sapling", "seed", "dormant", "tree", "fallen"];
  return order.find((status) => cards.some((card) => card.status === status)) ?? "seed";
}

const rank = (card: Card) => TICKET_PRIORITIES.indexOf(card.priority);

/** Highest priority first, then oldest first. */
export const sortCards = (cards: Card[]) =>
  [...cards].sort((a, b) => rank(b) - rank(a) || a.number - b.number);

/** The most recently changed tickets, so finished work does not pile up. */
export function latestCards(cards: Card[], limit = TREE_LIMIT) {
  return sortCards([...cards].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, limit));
}

/** A value from the address counts only if it is one of the choices. */
const known = (choices: readonly string[], value: string) => (choices.includes(value) ? value : "");

/** Search looks at the key and the title. An unknown priority or type filters nothing. */
export function filterCards(cards: Card[], query: string, priority: string, type = "") {
  const text = query.trim().toLowerCase();
  const wanted = known(TICKET_PRIORITIES, priority);
  const kind = known(TICKET_TYPES, type);
  return cards.filter(
    (card) =>
      (!wanted || card.priority === wanted) &&
      (!kind || card.type === kind) &&
      (!text || `${card.key} ${card.title}`.toLowerCase().includes(text)),
  );
}
