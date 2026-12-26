import Link from "next/link";
import type { ReactNode } from "react";
import { GrowthMark } from "./growth-mark";

/** The top bar alone, for screens that cannot or should not load the project list. */
export function PlainFrame({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <header className="topbar plain">
        <Link href="/" className="logo">
          <GrowthMark status="tree" filled decorative />
          JoTree
        </Link>
      </header>
      {children}
    </div>
  );
}
