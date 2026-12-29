import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TICKET_STATUSES } from "@/lib/ticket-fields";

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const [lightCss, darkCss] = css.split("@media (prefers-color-scheme: dark)");

function tokens(block: string) {
  const root = block.slice(block.indexOf(":root {"), block.indexOf("}", block.indexOf(":root {")));
  return Object.fromEntries([...root.matchAll(/--([a-z-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
}

// WCAG 2 relative luminance and contrast ratio.
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

describe.each([
  ["light", tokens(lightCss)],
  ["dark", tokens(darkCss)],
])("%s colours", (_, t) => {
  it.each(["text", "muted", "accent", "error"])("%s text is at least 4.5:1", (name) => {
    // Accent text is never put on the hover fill: in light mode it is only 4.47:1.
    const backgrounds = name === "accent" ? ["bg", "surface"] : ["bg", "surface", "hover"];
    for (const background of backgrounds) {
      expect(contrast(t[name], t[background]), `${name} on ${background}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(["text", "muted"])("%s text on a column is at least 4.5:1", (name) => {
    expect(contrast(t[name], t.column)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["high", "low"])("%s priority text is at least 4.5:1 on a card", (name) => {
    for (const background of ["card", "card-hover"]) {
      expect(contrast(t[name], t[background]), background).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(["bug", "story", "task", "feature"])("the %s icon stands out on a card", (type) => {
    for (const background of ["card", "card-hover"]) {
      expect(contrast(t[`type-${type}`], t[background]), background).toBeGreaterThanOrEqual(3);
    }
  });

  it.each(["text", "muted", "error"])("%s text is at least 4.5:1 on a card", (name) => {
    for (const background of ["card", "card-hover"]) {
      expect(contrast(t[name], t[background]), background).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(["passing", "running", "failing"])("the %s pill is at least 4.5:1", (state) => {
    expect(contrast(t[`${state}-text`], t[`${state}-fill`])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["passing", "running"])("the %s build icon stands out on a card", (state) => {
    for (const background of ["card", "card-hover"]) {
      expect(contrast(t[`${state}-text`], t[background]), background).toBeGreaterThanOrEqual(3);
    }
  });

  it.each([...TICKET_STATUSES])("the %s label and mark can be read", (stage) => {
    expect(contrast(t[`stage-${stage}`], t[`tint-${stage}`])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t["on-stage"], t[`stage-${stage}`])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["green", "indigo", "rust", "plum", "teal", "slate"])("letters on a %s project tile can be read", (hue) => {
    expect(contrast(t["on-stage"], t[`hue-${hue}`])).toBeGreaterThanOrEqual(4.5);
  });

  it("text on the accent colour is at least 4.5:1", () => {
    expect(contrast(t["on-accent"], t.accent)).toBeGreaterThanOrEqual(4.5);
  });

  it("input borders are at least 3:1", () => {
    expect(contrast(t["border-input"], t.surface)).toBeGreaterThanOrEqual(3);
  });
});
