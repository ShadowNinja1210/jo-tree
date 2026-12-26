"use client";

import { CaretDownIcon, KeyboardIcon, SignOutIcon, UserCircleIcon } from "@phosphor-icons/react/ssr";
import { useRef } from "react";
import { signOut } from "./login/actions";
import { ShortcutsButton } from "./projects/[projectKey]/shortcuts";

/** The top bar's menu on a wide screen. A native popover closes on Esc and on a click outside. */
export function AccountMenu() {
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  const shortcuts = () => {
    menu.current?.hidePopover();
    trigger.current?.focus(); // where the focus returns when the list closes
    document.querySelector<HTMLElement>("[data-shortcut='help']")?.click();
  };

  return (
    <div className="account on-desktop">
      <button ref={trigger} type="button" className="ghost account-button" popoverTarget="account-menu">
        <UserCircleIcon size={22} aria-hidden />
        Account
        <CaretDownIcon size={12} aria-hidden />
      </button>
      <div ref={menu} id="account-menu" popover="auto" className="account-menu">
        <button type="button" className="ghost row" onClick={shortcuts}>
          <KeyboardIcon size={18} aria-hidden />
          Keyboard shortcuts
          <kbd>?</kbd>
        </button>
        <form action={signOut}>
          <button className="ghost row">
            <SignOutIcon size={18} aria-hidden />
            Sign out
          </button>
        </form>
      </div>
      <ShortcutsButton />
    </div>
  );
}
