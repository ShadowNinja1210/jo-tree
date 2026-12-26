import { CheckCircleIcon, CircleNotchIcon, XCircleIcon } from "@phosphor-icons/react/ssr";
import type { Build } from "@/lib/builds";

const SHOWN = {
  passing: { Icon: CheckCircleIcon, word: "Passed" },
  running: { Icon: CircleNotchIcon, word: "Running" },
  failing: { Icon: XCircleIcon, word: "Failed" },
};

/**
 * A pill with the word, or on a card the icon alone, named on hover and for screen readers.
 * Each state has its own shape, so colour is not the only signal.
 */
export function BuildBadge({ state, iconOnly }: { state: Build["state"]; iconOnly?: boolean }) {
  const { Icon, word } = SHOWN[state];
  const name = `Build ${word.toLowerCase()}`;
  const icon = (size: number) => (
    <Icon size={size} className={state === "running" ? "spinning" : undefined} aria-hidden />
  );
  return iconOnly ? (
    <span className={`build-mark ${state}`} role="img" aria-label={name} title={name}>
      {icon(16)}
    </span>
  ) : (
    <span className={`build ${state}`} aria-label={name}>
      {icon(14)}
      {word}
    </span>
  );
}
