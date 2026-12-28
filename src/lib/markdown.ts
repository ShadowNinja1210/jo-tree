// The formatting descriptions and comments understand: headings, bold, lists, tick boxes,
// tables, code and links. Anything else, HTML included, stays as typed. The web app and the
// phone app both draw what this returns, so neither ever builds HTML from the words.

export type Inline =
  | { kind: "text"; text: string }
  | { kind: "code"; text: string }
  | { kind: "bold"; parts: Inline[] }
  | { kind: "link"; href: string; parts: Inline[] };

export type Item = {
  parts: Inline[];
  depth: number;
  /** Where it is in the source, so a tick can change that line and no other. */
  line: number;
  done?: boolean;
};

export type Block =
  | { kind: "heading"; parts: Inline[] }
  | { kind: "paragraph"; parts: Inline[] }
  | { kind: "list"; list: "bullet" | "number" | "check"; start: number; items: Item[] }
  | { kind: "table"; head: Inline[][]; rows: Inline[][][] }
  | { kind: "code"; text: string };

const FENCE = /^\s*(```|~~~)/;
const HEADING = /^#{1,6} +(.*)$/;
const CHECK = /^([ \t]*)[-*] \[([ xX])\](?: (.*))?$/;
const BULLET = /^([ \t]*)[-*] +(.*)$/;
const NUMBER = /^([ \t]*)(\d{1,9})[.)] +(.*)$/;
const ROW = /^\s*\|/;
const RULE = /^\s*\|(\s*:?-+:?\s*\|)+\s*$/;

// Code, bold, [words](address), then a bare address. Only http and https make a link.
const INLINE =
  /`([^`\n]+)`|\*\*(?=\S)([^]*?\S)\*\*|\[([^\]\n]+)\]\((https?:\/\/(?:[^\s()]|\([^\s()]*\))+)\)|\b(https?:\/\/[^\s<>"`*]+)/g;

/** A full stop or bracket after an address belongs to the sentence, not to the address. */
function address(found: string) {
  const count = (mark: string) => href.split(mark).length;
  let href = found;
  while (/[.,:;!?'\]]$/.test(href) || (href.endsWith(")") && count(")") > count("("))) href = href.slice(0, -1);
  return href;
}

export function inline(source: string): Inline[] {
  const parts: Inline[] = [];
  let from = 0;
  const text = (to: number) => to > from && parts.push({ kind: "text", text: source.slice(from, to) });

  for (const match of source.matchAll(INLINE)) {
    const [all, code, bold, label, target, bare] = match;
    text(match.index);
    let used = all.length;
    if (code !== undefined) parts.push({ kind: "code", text: code });
    else if (bold !== undefined) parts.push({ kind: "bold", parts: inline(bold) });
    else if (target !== undefined) parts.push({ kind: "link", href: target, parts: inline(label) });
    else {
      const href = address(bare);
      parts.push({ kind: "link", href, parts: [{ kind: "text", text: href }] });
      used = href.length;
    }
    from = match.index + used;
  }
  text(source.length);
  return parts;
}

const depth = (indent: string) => Math.floor(indent.replace(/\t/g, "  ").length / 2);

const cells = (row: string) =>
  row
    .trim()
    .replace(/^\||\|$/g, "")
    .split(/(?<!\\)\|/)
    .map((cell) => inline(cell.trim().replaceAll("\\|", "|")));

export function markdown(source: string): Block[] {
  const blocks: Block[] = [];
  const lines = source.split("\n").map((line) => line.trimEnd());
  // Plain lines that follow each other are one paragraph, and keep their line breaks.
  let plain: string[] = [];
  const close = () => {
    if (plain.length) blocks.push({ kind: "paragraph", parts: inline(plain.join("\n")) });
    plain = [];
  };

  const add = (list: "bullet" | "number" | "check", item: Item, start = 1) => {
    const last = blocks.at(-1);
    if (!plain.length && last?.kind === "list" && last.list === list) last.items.push(item);
    else {
      close();
      blocks.push({ kind: "list", list, start, items: [item] });
    }
  };

  for (let at = 0; at < lines.length; at++) {
    const line = lines[at];
    let match: RegExpExecArray | null;

    if ((match = FENCE.exec(line))) {
      close();
      const code: string[] = [];
      while (++at < lines.length && !lines[at].trimStart().startsWith(match[1])) code.push(lines[at]);
      blocks.push({ kind: "code", text: code.join("\n") });
    } else if ((match = HEADING.exec(line))) {
      close();
      blocks.push({ kind: "heading", parts: inline(match[1]) });
    } else if ((match = CHECK.exec(line))) {
      const [, indent, mark, words = ""] = match;
      add("check", { parts: inline(words), depth: depth(indent), line: at, done: mark !== " " });
    } else if ((match = BULLET.exec(line))) {
      add("bullet", { parts: inline(match[2]), depth: depth(match[1]), line: at });
    } else if ((match = NUMBER.exec(line))) {
      add("number", { parts: inline(match[3]), depth: depth(match[1]), line: at }, Number(match[2]));
    } else if (ROW.test(line) && RULE.test(lines[at + 1] ?? "")) {
      close();
      const head = cells(line);
      const rows: Inline[][][] = [];
      for (at += 2; at < lines.length && ROW.test(lines[at]); at++) rows.push(cells(lines[at]));
      at--;
      blocks.push({ kind: "table", head, rows });
    } else if (line) {
      plain.push(line);
    } else close();
  }
  close();
  return blocks;
}

/** Ticks or unticks the item on one line, leaving every other character as it was. */
export function setItem(source: string, line: number, done: boolean) {
  return source
    .split("\n")
    .map((text, at) => (at === line ? text.replace(/\[[ xX]\]/, done ? "[x]" : "[ ]") : text))
    .join("\n");
}
