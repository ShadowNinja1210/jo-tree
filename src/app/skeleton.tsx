import type { CSSProperties, ReactNode } from "react";

// Placeholders (JT-48). Words that never change are written out; only what has to be fetched
// is a grey block, inside the same boxes as the real thing so nothing moves when it arrives.

type Size = number | string;

/** One grey block. */
export function Sk({ w, h = 12, r }: { w: Size; h?: Size; r?: number }) {
  return <span className="sk" style={{ width: w, height: h, borderRadius: r } as CSSProperties} />;
}

/** A block that takes the height of a line of text. */
export function SkLine({ w, line = 20, h }: { w: Size; line?: number; h?: number }) {
  return (
    <span className="sk-line" style={{ height: line }}>
      <Sk w={w} h={h} />
    </span>
  );
}

/** Says "Loading …" once to a screen reader, and hides every block from it. */
export function Loading({ what, children }: { what: string; children: ReactNode }) {
  return (
    <>
      <span className="sr-only" role="status">
        Loading {what}
      </span>
      <div className="sk-group" aria-hidden inert>
        {children}
      </div>
    </>
  );
}
