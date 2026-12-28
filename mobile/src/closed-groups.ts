import * as SecureStore from "expo-secure-store";
import { useCallback, useEffect, useState } from "react";

const KEY = "jotree_closed_groups";

/** Which project groups are closed, remembered on this phone. Every group starts open. */
export function useClosedGroups() {
  const [closed, setClosed] = useState<string[]>([]);

  useEffect(() => {
    SecureStore.getItemAsync(KEY)
      .then((saved) => saved && setClosed(JSON.parse(saved)))
      .catch(() => {}); // unreadable: they all stay open
  }, []);

  const toggle = useCallback((name: string) => {
    setClosed((old) => {
      const next = old.includes(name) ? old.filter((each) => each !== name) : [...old, name];
      SecureStore.setItemAsync(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  return [closed, toggle] as const;
}
