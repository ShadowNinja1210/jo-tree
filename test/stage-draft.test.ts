import { describe, expect, it } from "vitest";
import { arriving, place, sameSettings, type StageDraft, turnOff, turnOn, usualOrder, waiting } from "@/lib/stage-draft";
import { DEFAULT_STAGES } from "@/lib/ticket-fields";

const four: StageDraft = { stages: [...DEFAULT_STAGES], names: {}, treeNames: true, moves: {} };

describe("the stage settings draft", () => {
  it("turns a stage on in its usual place", () => {
    expect(turnOn(four, "dormant").stages).toEqual(["seed", "sapling", "dormant", "growing", "tree"]);
    expect(turnOn(four, "flowering").stages).toEqual(["seed", "sapling", "growing", "flowering", "tree"]);
    expect(turnOn(four, "fallen").stages.at(-1)).toBe("fallen");
  });

  it("sends tickets on when the stage they were moving to is turned off too", () => {
    const counts = { pruning: 2, dormant: 1 };
    const both = turnOn(turnOn(four, "dormant"), "pruning");
    const one = turnOff(both, "pruning", "dormant");
    expect(arriving(one, counts, "dormant")).toBe(2);
    expect(waiting(one, counts, "dormant")).toBe(3);

    const none = turnOff(one, "dormant", "sapling");
    expect(none.moves).toEqual({ pruning: "sapling", dormant: "sapling" });
    // Turned back on, its own tickets stay where they are.
    expect(turnOn(none, "dormant").moves).toEqual({ pruning: "sapling" });
  });

  it("orders stages, and goes back to the usual order", () => {
    const moved = place(four, "tree", 0).stages;
    expect(moved).toEqual(["tree", "seed", "sapling", "growing"]);
    expect(usualOrder(moved)).toEqual([...DEFAULT_STAGES]);
  });

  it("counts only real differences as unsaved", () => {
    expect(sameSettings(four, { ...four, names: { seed: "  " } })).toBe(true);
    expect(sameSettings(four, { ...four, names: { seed: "Backlog" } })).toBe(false);
    expect(sameSettings(four, place(four, "tree", 0))).toBe(false);
  });
});
