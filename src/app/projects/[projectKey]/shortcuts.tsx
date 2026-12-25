"use client";

import { KeyboardIcon } from "@phosphor-icons/react/ssr";
import { useEffect, useSyncExternalStore } from "react";
import { Dialog } from "@/app/dialog";
import { SHORTCUTS, shortcutFor } from "@/lib/shortcuts";

const STORED = "jotree-single-keys";
const CHANGED = "jotree-single-keys-changed";

function subscribe(changed: () => void) {
  window.addEventListener(CHANGED, changed);
  return () => window.removeEventListener(CHANGED, changed);
}

// Private browsing can refuse storage; the shortcuts then stay on.
function enabled() {
  try {
    return localStorage.getItem(STORED) !== "off";
  } catch {
    return true;
  }
}

const find = (selector: string) => document.querySelector<HTMLElement>(selector);

/** J and K walk down a column, N and P step between columns that have cards. */
function moveFocus(across: number, down: number) {
  const columns = [...document.querySelectorAll(".column")]
    .map((column) => [...column.querySelectorAll<HTMLElement>("[data-card]")])
    .filter((cards) => cards.length > 0);
  if (columns.length === 0) return;

  const at = columns.findIndex((cards) => cards.includes(document.activeElement as HTMLElement));
  if (at < 0) return columns[0][0].focus();

  const row = columns[at].indexOf(document.activeElement as HTMLElement);
  const column = columns[Math.min(Math.max(at + across, 0), columns.length - 1)];
  column[Math.min(Math.max(row + down, 0), column.length - 1)].focus();
}

/** The one key handler. Rendered once per page. */
export function ShortcutKeys() {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement;

      // Enter on a focused card opens it.
      if (event.key === "Enter" && target.matches("[data-card]") && !event.defaultPrevented) {
        target.querySelector<HTMLAnchorElement>("a.title")?.click();
        return;
      }

      const action = shortcutFor(event.key, {
        enabled: enabled(),
        typing: target.matches("input, textarea, select, [contenteditable]"),
        modified: event.ctrlKey || event.metaKey || event.altKey,
      });
      // While another dialog is open, the board behind it is out of reach.
      if (!action || find("dialog.sheet[open]") || find("[data-card][aria-pressed='true']")) return;

      const comment = find("dialog.panel[open] textarea[name='body']");
      if (find("dialog.panel[open]") && action !== "comment" && action !== "help") return;

      event.preventDefault();
      if (action === "create") find("[data-shortcut='create']")?.click();
      if (action === "search") find("[data-shortcut='search']")?.focus();
      if (action === "help") find("[data-shortcut='help']")?.click();
      if (action === "next-card") moveFocus(0, 1);
      if (action === "previous-card") moveFocus(0, -1);
      if (action === "next-column") moveFocus(1, 0);
      if (action === "previous-column") moveFocus(-1, 0);
      if (action === "comment") {
        if (comment) {
          find("[data-shortcut='comments-tab']")?.click();
          setTimeout(() => comment.focus()); // once the list is showing
        }
        else if (target.matches("[data-card]")) {
          // Open the ticket with the comment field ready.
          sessionStorage.setItem("jotree-comment", "1");
          target.querySelector<HTMLAnchorElement>("a.title")?.click();
        }
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return null;
}

/** In the shortcut list and on the settings. Remembered by this browser. */
export function KeySwitch() {
  const on = useSyncExternalStore(subscribe, enabled, () => true);

  return (
    <label className="switch">
      <input
        type="checkbox"
        checked={on}
        onChange={(event) => {
          try {
            localStorage.setItem(STORED, event.target.checked ? "on" : "off");
          } catch {}
          window.dispatchEvent(new Event(CHANGED));
        }}
      />
      Use single-key shortcuts
    </label>
  );
}

function List() {
  return (
    <>
      <ul className="keys">
        {SHORTCUTS.map((shortcut) => (
          <li key={shortcut.does}>
            <span>
              {shortcut.keys.map((key) => (
                <kbd key={key}>{key}</kbd>
              ))}
            </span>
            {shortcut.does}
          </li>
        ))}
      </ul>
      <KeySwitch />
    </>
  );
}

export function ShortcutsButton() {
  return (
    <Dialog
      title="Keyboard shortcuts"
      triggerClass="ghost icon"
      triggerLabel="Shortcuts"
      shortcut="help"
      trigger={<KeyboardIcon size={20} aria-hidden />}
    >
      <List />
    </Dialog>
  );
}
