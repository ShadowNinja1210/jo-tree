import { describe, expect, it } from "vitest";
import { type Card, filterCards, firstColumn, latestCards, sortCards } from "@/lib/board";
import { stagePaths } from "@/lib/ticket-fields";

const card = (number: number, extra: Partial<Card> = {}): Card => ({
  key: `JT-${number}`,
  number,
  title: `Ticket ${number}`,
  status: "tree",
  priority: "medium",
  type: "task",
  comments: 0,
  files: 0,
  updatedAt: number,
  ...extra,
});
const keys = (cards: Card[]) => cards.map((c) => c.key);

describe("board order and filters", () => {
  it("opens a phone on the work in hand, then what is next", () => {
    const at = (...statuses: Card["status"][]) =>
      firstColumn(statuses.map((status, i) => card(i + 1, { status })));
    expect(at("seed", "growing", "sapling")).toBe("growing");
    expect(at("tree", "seed", "sapling")).toBe("sapling");
    expect(at("tree", "seed")).toBe("seed");
    expect(at("tree")).toBe("tree");
    expect(at()).toBe("seed");
  });

  it("opens a phone on review or testing before what is only waiting", () => {
    const at = (...statuses: Card["status"][]) =>
      firstColumn(statuses.map((status, i) => card(i + 1, { status })));
    expect(at("sapling", "flowering", "pruning")).toBe("pruning");
    expect(at("fallen", "dormant")).toBe("dormant");
    expect(at("fallen")).toBe("fallen");
  });

  it("ends a ticket's steps at Tree, and keeps the places to set it aside apart", () => {
    expect(stagePaths(["tree", "seed", "dormant", "growing", "pruning", "sapling", "fallen"])).toEqual({
      steps: ["seed", "growing", "pruning", "sapling", "tree"],
      aside: ["dormant", "fallen"],
    });
  });

  it("filters by type, and ignores a type that does not exist", () => {
    const cards = [card(1), card(2, { type: "bug" })];
    expect(keys(filterCards(cards, "", "", "bug"))).toEqual(["JT-2"]);
    expect(keys(filterCards(cards, "", "", "chore"))).toEqual(["JT-1", "JT-2"]);
  });

  it("sorts by priority, then oldest first", () => {
    const cards = [card(3), card(2, { priority: "low" }), card(4, { priority: "highest" }), card(1)];
    expect(keys(sortCards(cards))).toEqual(["JT-4", "JT-1", "JT-3", "JT-2"]);
  });

  it("keeps the most recently changed, still in board order", () => {
    const cards = [card(1, { updatedAt: 100 }), card(2), card(3), card(4)];
    expect(keys(latestCards(cards, 2))).toEqual(["JT-1", "JT-4"]);
  });

  it("searches key and title, and filters by priority", () => {
    const cards = [card(1, { title: "Login page" }), card(2, { priority: "high" }), card(12)];
    expect(keys(filterCards(cards, " LOGIN ", ""))).toEqual(["JT-1"]);
    expect(keys(filterCards(cards, "jt-1", ""))).toEqual(["JT-1", "JT-12"]);
    expect(keys(filterCards(cards, "", "high"))).toEqual(["JT-2"]);
    expect(filterCards(cards, "", "nonsense")).toHaveLength(3);
  });
});
