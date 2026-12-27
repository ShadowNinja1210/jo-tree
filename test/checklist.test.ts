import { describe, expect, it } from "vitest";
import { checklistBlocks, hasChecklist, setItem } from "../src/lib/checklist";

const source = "## Wanted\r\n\r\n- [ ] one\r\n  - [x] two [x]\r\n- not a box";

describe("checklists", () => {
  it("finds boxes only at the start of a line", () => {
    expect(hasChecklist(source)).toBe(true);
    expect(hasChecklist("a - [ ] b\n- [] c\n- [x]d")).toBe(false);
  });

  it("splits text from items", () => {
    expect(checklistBlocks(source)).toEqual([
      { kind: "text", text: "## Wanted\n" },
      { kind: "item", line: 2, depth: 0, done: false, text: "one" },
      { kind: "item", line: 3, depth: 1, done: true, text: "two [x]" },
      { kind: "text", text: "- not a box" },
    ]);
  });

  it("ticks and unticks one line and keeps the rest", () => {
    expect(setItem(source, 2, true)).toBe(source.replace("- [ ] one", "- [x] one"));
    expect(setItem(source, 3, false)).toBe(source.replace("- [x] two", "- [ ] two"));
  });
});
