import * as SecureStore from "expo-secure-store";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ApiError, request } from "./api";

// Kept in Android's encrypted storage. The password itself is never saved.
const KEY = "jotree_session";

type Session = {
  /** null when signed out, undefined while the phone is still being asked. */
  token: string | null | undefined;
  signIn: (password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const Context = createContext<Session | undefined>(undefined);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>();

  useEffect(() => {
    SecureStore.getItemAsync(KEY)
      .catch(() => null) // unreadable, for example after a restore: sign in again
      .then(setToken);
  }, []);

  const signIn = useCallback(async (password: string) => {
    const session = await request<{ token: string }>("/session", { body: { password } });
    await SecureStore.setItemAsync(KEY, session.token);
    setToken(session.token);
  }, []);

  const signOut = useCallback(async () => {
    await SecureStore.deleteItemAsync(KEY);
    setToken(null);
  }, []);

  const value = useMemo(() => ({ token, signIn, signOut }), [token, signIn, signOut]);
  return <Context value={value}>{children}</Context>;
}

/** What went wrong, in words. A session that ran out goes back to the sign-in screen instead. */
export function useProblemText() {
  const { signOut } = useSession();

  return useCallback(
    (problem: unknown) => {
      if (problem instanceof ApiError && problem.status === 401) signOut();
      return problem instanceof Error ? problem.message : "Something went wrong.";
    },
    [signOut],
  );
}

export function useSession() {
  const session = useContext(Context);
  if (!session) throw new Error("useSession needs a SessionProvider");
  return session;
}
