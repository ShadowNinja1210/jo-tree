import { describe, expect, it } from "vitest";
import { inline, markdown, setItem } from "../src/lib/markdown";

const text = (words: string) => [{ kind: "text", text: words }];

describe("formatted text", () => {
  it("reads headings, bold and code", () => {
    expect(markdown("## Wanted")).toEqual([{ kind: "heading", parts: text("Wanted") }]);
    expect(inline("a **b `c`** `**d**`")).toEqual([
      ...text("a "),
      { kind: "bold", parts: [...text("b "), { kind: "code", text: "c" }] },
      ...text(" "),
      { kind: "code", text: "**d**" },
    ]);
    expect(inline("2 ** 3 and a lone ` mark")).toEqual(text("2 ** 3 and a lone ` mark"));
  });

  it("makes links of http and https addresses only", () => {
    const link = (href: string, words = href) => ({ kind: "link", href, parts: text(words) });
    expect(inline("see https://a.dev/x?q=1#y.")).toEqual([...text("see "), link("https://a.dev/x?q=1#y"), ...text(".")]);
    expect(inline("(http://a.dev)")).toEqual([...text("("), link("http://a.dev"), ...text(")")]);
    expect(inline("https://a.dev/wiki/Tree_(data)")).toEqual([link("https://a.dev/wiki/Tree_(data)")]);
    expect(inline("[the docs](https://a.dev/b_(c))")).toEqual([link("https://a.dev/b_(c)", "the docs")]);
    expect(inline("**https://a.dev**")).toEqual([{ kind: "bold", parts: [link("https://a.dev")] }]);
    for (const plain of ["[x](javascript:alert(1))", "ftp://a.dev", "www.a.dev", "data:text/html,a"]) {
      expect(inline(plain), plain).toEqual(text(plain));
    }
    expect(inline("`https://a.dev`")).toEqual([{ kind: "code", text: "https://a.dev" }]);
  });

  it("keeps the line breaks of plain text, and splits paragraphs at empty lines", () => {
    expect(markdown("one\r\ntwo\r\n\r\nthree")).toEqual([
      { kind: "paragraph", parts: text("one\ntwo") },
      { kind: "paragraph", parts: text("three") },
    ]);
  });

  it("reads the three kinds of list", () => {
    expect(markdown("- a\n  * b\n3. c\n4) d\n- [x] e")).toEqual([
      {
        kind: "list",
        list: "bullet",
        start: 1,
        items: [
          { parts: text("a"), depth: 0, line: 0 },
          { parts: text("b"), depth: 1, line: 1 },
        ],
      },
      {
        kind: "list",
        list: "number",
        start: 3,
        items: [
          { parts: text("c"), depth: 0, line: 2 },
          { parts: text("d"), depth: 0, line: 3 },
        ],
      },
      { kind: "list", list: "check", start: 1, items: [{ parts: text("e"), depth: 0, line: 4, done: true }] },
    ]);
  });

  it("finds tick boxes only at the start of a line", () => {
    expect(markdown("a - [ ] b")).toEqual([{ kind: "paragraph", parts: text("a - [ ] b") }]);
    expect(markdown("- [x]d")[0]).toMatchObject({ list: "bullet" });
  });

  it("reads a table, and leaves a lone pipe line as text", () => {
    expect(markdown("| A | B |\n|---|:-:|\n| 1 | x \\| y |\nafter")).toEqual([
      { kind: "table", head: [text("A"), text("B")], rows: [[text("1"), text("x | y")]] },
      { kind: "paragraph", parts: text("after") },
    ]);
    expect(markdown("| not a table |")).toEqual([{ kind: "paragraph", parts: text("| not a table |") }]);
  });

  it("leaves what is inside a code block alone", () => {
    expect(markdown("```js\n- [ ] **a**\n\n  b\n```\nc")).toEqual([
      { kind: "code", text: "- [ ] **a**\n\n  b" },
      { kind: "paragraph", parts: text("c") },
    ]);
    expect(markdown("```\nnever closed")).toEqual([{ kind: "code", text: "never closed" }]);
  });

  it("keeps HTML as the words that were typed", () => {
    const source = '<script>alert(1)</script> <img src=x onerror="alert(1)"> <a href="https://a.dev">no</a>';
    const [block] = markdown(source);
    expect(block.kind).toBe("paragraph");
    // Only the address inside it is a link; every other character is still text.
    const parts = block.kind === "paragraph" ? block.parts : [];
    expect(parts.map((part) => part.kind)).toEqual(["text", "link", "text"]);
    expect(parts.map((part) => (part.kind === "link" ? part.href : part.kind === "text" ? part.text : "")).join("")).toBe(source);
  });

  it("ticks and unticks one line and keeps the rest", () => {
    const source = "## Wanted\r\n\r\n- [ ] one\r\n  - [x] two [x]\r\n- not a box";
    expect(setItem(source, 2, true)).toBe(source.replace("- [ ] one", "- [x] one"));
    expect(setItem(source, 3, false)).toBe(source.replace("- [x] two", "- [ ] two"));
  });
});
