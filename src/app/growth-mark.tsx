import type { ReactNode } from "react";
import { TREE_CROWN, TREE_FRUIT } from "@/lib/shapes";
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

// The petals of the Flowering mark, around its middle.
const BLOOM = [
  [12, 4.2],
  [15.6, 6.8],
  [14.2, 11.1],
  [9.8, 11.1],
  [8.4, 6.8],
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
    // Open shears.
    pruning: (
      <>
        <path d="M17 3 9.400 13.200M7 3l7.600 10.200" />
        <circle cx={7.6} cy={15.6} r={2.7} fill={filled ? ink : "none"} />
        <circle cx={16.4} cy={15.6} r={2.7} fill={filled ? ink : "none"} />
      </>
    ),
    // A bloom on a stem.
    flowering: (
      <>
        <path d="M12 20.500v-7M12 17c-2.600 0-4.200-1.300-4.600-3.600 2.800 0 4.600 1.300 4.600 3.600Z" />
        <circle cx={12} cy={8} r={1.6} />
        {BLOOM.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={2.1} fill={filled ? ink : "none"} />
        ))}
      </>
    ),
    // A bare tree.
    dormant: (
      <>
        <path d="M12 20.500V4M12 14 6.500 9.500M9 11.600 8.800 7.500M12 11l5.200-4.200M15 8.600l3.800.6M12 7 9.500 4.200" />
        {filled && <circle cx={12} cy={4} r={1.9} fill={ink} stroke="none" />}
      </>
    ),
    // A leaf lying on the ground.
    fallen: (
      <>
        <path d="M5 18.500c1-6.500 6.500-9 15-8-1.500 6.500-7.500 9.500-15 8Z" fill={filled ? ink : "none"} />
        <path d="M3.500 19.500l10-6M15 3.500l-2 2.500M19.500 5l-2 2.500" />
      </>
    ),
    tree: (
      <>
        <path d="M12 19.500v-3" strokeWidth={2.5} />
        <path d={TREE_CROWN} />
        {filled && TREE_FRUIT.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={1.9} fill={ink} stroke="none" />)}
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
