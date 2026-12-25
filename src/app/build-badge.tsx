import { CheckCircleIcon, CircleNotchIcon, XCircleIcon } from "@phosphor-icons/react/ssr";
import type { Build } from "@/lib/builds";

const SHOWN = {
  passing: { Icon: CheckCircleIcon, word: "Passing" },
  running: { Icon: CircleNotchIcon, word: "Running" },
  failing: { Icon: XCircleIcon, word: "Failing" },
};

export function BuildBadge({ state }: { state: Build["state"] }) {
  const { Icon, word } = SHOWN[state];
  return (
    <span className={`build ${state}`} aria-label={`Build ${word.toLowerCase()}`}>
      <Icon size={14} aria-hidden />
      {word}
    </span>
  );
}
