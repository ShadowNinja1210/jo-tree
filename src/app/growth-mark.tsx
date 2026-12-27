import type { ReactNode } from "react";
import type { TicketStatus } from "@/lib/ticket-fields";

// Shapes from the JT-11 wireframes. The shape is the status; filled means it has comments.
const SEED =
  "M12 6.800c3.200 2.300 4.800 4.800 4.800 7.300a4.800 4.800 0 0 1-9.600 0c0-2.500 1.600-5 4.800-7.300Z";
const SEED_CORE =
  "M12 10.300c1.400 1.300 2.100 2.500 2.100 3.800a2.100 2.100 0 0 1-4.200 0c0-1.300.7-2.500 2.100-3.800Z";
const SAPLING_LEAVES = [
  "M12 15c-4.700 0-7.600-2.600-7.800-7.600 5 0 7.800 2.600 7.800 7.600Z",
  "M12 11.500c0-4.700 2.600-7.300 7.800-7.500 0 5-2.900 7.500-7.800 7.500Z",
];
const GROWING_LEAVES = [
  "M11.500 17.300c-3.700.3-6.200-1.200-7.300-4.500 3.900-.5 6.500 1.100 7.300 4.500Z",
  "M12.500 17.300c3.700.3 6.200-1.200 7.300-4.500-3.900-.5-6.500 1.100-7.300 4.500Z",
  "M11.500 10.600c-3.200.2-5.300-1.100-6.200-4 3.400-.4 5.500 1 6.200 4Z",
  "M12.500 10.600c3.200.2 5.300-1.100 6.200-4-3.400-.4-5.500 1-6.200 4Z",
];
const CROWN =
  "M12 1.800c3.400 0 5.900 2 6.400 4.800 2.100.6 3.400 2.400 3.400 4.500 0 2.900-2.200 4.900-5.100 4.900H7.300c-2.900 0-5.100-2-5.100-4.900 0-2.100 1.300-3.900 3.400-4.500C6.100 3.800 8.600 1.800 12 1.800Z";
const FRUIT = [
  [7.4, 11.2],
  [16.6, 11.2],
  [12, 11.7],
  [9.6, 6.9],
  [14.4, 6.9],
];

// The svg takes its stage colour from the stylesheet.
const ink = "currentColor";

function leaves(paths: string[], filled: boolean) {
  return paths.map((d) => (
    <path
      key={d}
      d={d}
      fill={filled ? ink : "none"}
      stroke={ink}
      strokeWidth={filled ? 1 : 1.25}
    />
  ));
}

type Props = {
  status: TicketStatus;
  filled: boolean;
  /** For the logo, which says nothing about a ticket. */
  decorative?: boolean;
  /** The project's own name for the stage, for screen readers. */
  label?: string;
};

export function GrowthMark({ status, filled, decorative, label = status }: Props) {
  const shape: Record<TicketStatus, ReactNode> = {
    seed: (
      <g transform="rotate(38 12 14)">
        <path d={SEED} />
        {filled && <path d={SEED_CORE} fill={ink} stroke="none" />}
      </g>
    ),
    sapling: (
      <>
        <path d="M12 20.500V11.500" />
        {leaves(SAPLING_LEAVES, filled)}
      </>
    ),
    growing: (
      <>
        <path d="M12 20.500V3" />
        {leaves(GROWING_LEAVES, filled)}
      </>
    ),
    tree: (
      <>
        <path d="M12 19.500v-3" strokeWidth={2.5} />
        <path d={CROWN} />
        {filled && FRUIT.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={1.9} fill={ink} stroke="none" />)}
      </>
    ),
  };

  return (
    <span className="tile" data-stage={status}>
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        role={decorative ? undefined : "img"}
      aria-hidden={decorative}
        aria-label={decorative ? undefined : `${label}, ${filled ? "has comments" : "no comments"}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4.500 20.750h15" />
        {shape[status]}
      </svg>
    </span>
  );
}
