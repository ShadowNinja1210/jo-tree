export const SHORTCUTS = [
  { keys: ["C"], does: "Create a ticket" },
  { keys: ["/"], does: "Search" },
  { keys: ["J", "K"], does: "Next or previous card" },
  { keys: ["N", "P"], does: "Next or previous column" },
  { keys: ["Enter"], does: "Open the ticket" },
  { keys: ["Space"], does: "Pick up the card, arrows to move, Space to drop" },
  { keys: ["M"], does: "Comment on the ticket" },
  { keys: ["Esc"], does: "Close or cancel" },
  { keys: ["?"], does: "Show this list" },
];

const ACTIONS = {
  c: "create",
  "/": "search",
  j: "next-card",
  k: "previous-card",
  n: "next-column",
  p: "previous-column",
  m: "comment",
  "?": "help",
} as const;

export type ShortcutAction = (typeof ACTIONS)[keyof typeof ACTIONS];

type Context = { enabled: boolean; typing: boolean; modified: boolean };

/** What a single key should do, if anything. Enter, Space and Esc are left to the browser. */
export function shortcutFor(key: string, { enabled, typing, modified }: Context) {
  if (!enabled || typing || modified) return;
  return ACTIONS[key.toLowerCase() as keyof typeof ACTIONS] as ShortcutAction | undefined;
}
