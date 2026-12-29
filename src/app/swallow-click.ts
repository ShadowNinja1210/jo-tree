/** Releasing something dragged over its own link must not also open it. */
export function swallowNextClick() {
  const swallow = (event: Event) => event.preventDefault();
  window.addEventListener("click", swallow, { capture: true, once: true });
  setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 100);
}
