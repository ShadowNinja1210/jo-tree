import { describe, expect, it } from "vitest";
import { shortcutFor } from "@/lib/shortcuts";

const on = { enabled: true, typing: false, modified: false };

describe("keyboard shortcuts", () => {
  it("maps single keys, with or without caps lock", () => {
    expect(shortcutFor("c", on)).toBe("create");
    expect(shortcutFor("C", on)).toBe("create");
    expect(shortcutFor("?", on)).toBe("help");
    expect(shortcutFor("x", on)).toBeUndefined();
  });

  it("stays quiet while typing, with Ctrl or Cmd, or when switched off", () => {
    expect(shortcutFor("c", { ...on, typing: true })).toBeUndefined();
    expect(shortcutFor("c", { ...on, modified: true })).toBeUndefined();
    expect(shortcutFor("c", { ...on, enabled: false })).toBeUndefined();
  });
});
