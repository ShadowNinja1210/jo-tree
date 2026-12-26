/** A colour per project, to tell them apart at a glance. */
export const HUES = ["green", "indigo", "rust", "plum", "teal", "slate"] as const;
export type Hue = (typeof HUES)[number];

/** The first colour no project has yet, then round again. */
export const nextHue = (used: string[]) =>
  HUES.find((hue) => !used.includes(hue)) ?? HUES[used.length % HUES.length];
