// "- [ ] thing" and "- [x] thing" lines in a description.
const ITEM = /^([ \t]*)[-*] \[([ xX])\](?: (.*))?$/;

export type Block =
  | { kind: "text"; text: string }
  | { kind: "item"; line: number; depth: number; done: boolean; text: string };

export const hasChecklist = (source: string) => source.split("\n").some((line) => ITEM.test(line.trimEnd()));

/** The description as runs of plain text and single checklist items. */
export function checklistBlocks(source: string): Block[] {
  const blocks: Block[] = [];
  source.split("\n").forEach((raw, line) => {
    const match = ITEM.exec(raw.trimEnd());
    const last = blocks.at(-1);
    if (match) {
      const [, indent, mark, text = ""] = match;
      const depth = Math.floor(indent.replace(/\t/g, "  ").length / 2);
      blocks.push({ kind: "item", line, depth, done: mark !== " ", text });
    } else if (last?.kind === "text") {
      last.text += "\n" + raw.trimEnd();
    } else {
      blocks.push({ kind: "text", text: raw.trimEnd() });
    }
  });
  return blocks;
}

/** Ticks or unticks the item on one line, leaving every other character as it was. */
export function setItem(source: string, line: number, done: boolean) {
  return source
    .split("\n")
    .map((text, at) => (at === line ? text.replace(/\[[ xX]\]/, done ? "[x]" : "[ ]") : text))
    .join("\n");
}
