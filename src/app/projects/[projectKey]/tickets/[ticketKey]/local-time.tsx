"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};
const format = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** The server does not know your time zone, so it sends the date and the browser finishes. */
export function LocalTime({ iso }: { iso: string }) {
  const text = useSyncExternalStore(
    never,
    () => format.format(new Date(iso)),
    () => iso.slice(0, 10),
  );
  return <time dateTime={iso}>{text}</time>;
}
