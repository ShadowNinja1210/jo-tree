import { TICKET_PRIORITIES, type TicketPriority, type TicketStatus } from "@/lib/ticket-fields";

export type Card = {
  key: string;
  number: number; // order of creation, so a lower number is older
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  comments: number;
  updatedAt: number;
};

export const TREE_LIMIT = 10;

const rank = (card: Card) => TICKET_PRIORITIES.indexOf(card.priority);

/** Highest priority first, then oldest first. */
export const sortCards = (cards: Card[]) =>
  [...cards].sort((a, b) => rank(b) - rank(a) || a.number - b.number);

/** The most recently changed tickets, so finished work does not pile up. */
export function latestCards(cards: Card[], limit = TREE_LIMIT) {
  return sortCards([...cards].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, limit));
}

/** Search looks at the key and the title. An unknown priority filters nothing. */
export function filterCards(cards: Card[], query: string, priority: string) {
  const text = query.trim().toLowerCase();
  const wanted = (TICKET_PRIORITIES as readonly string[]).includes(priority) ? priority : "";
  return cards.filter(
    (card) =>
      (!wanted || card.priority === wanted) &&
      (!text || `${card.key} ${card.title}`.toLowerCase().includes(text)),
  );
}
