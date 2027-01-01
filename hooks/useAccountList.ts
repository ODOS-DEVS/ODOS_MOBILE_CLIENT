import { useAuth } from "@/context/AuthContext";
import { useCallback, useEffect } from "react";
import { create } from "zustand";

type Held<T> = { owner: string | null; items: T[] | null; problem: unknown; readAt: number };

const FRESH_MS = 60_000;

/**
 * Something ODOS keeps for a signed-in shopper, such as their saved shops. Every
 * screen that shows it shares one copy, so saving a shop on its page is already
 * true in the list. A different person signing in starts from nothing.
 */
export function createAccountList<T>(read: (accessToken: string) => Promise<T[]>) {
  const useHeld = create<Held<T>>(() => ({ owner: null, items: null, problem: null, readAt: 0 }));
  let run = 0;

  async function ask(owner: string, accessToken: string) {
    const mine = ++run;
    const now = useHeld.getState();
    useHeld.setState(
      now.owner === owner ? { problem: null, readAt: Date.now() } : { owner, items: null, problem: null, readAt: Date.now() },
    );
    try {
      const items = await read(accessToken);
      if (mine === run) useHeld.setState({ items, problem: null });
      return true;
    } catch (problem) {
      if (mine === run) useHeld.setState({ problem, readAt: 0 });
      return false;
    }
  }

  return function useAccountList() {
    const { user, accessToken } = useAuth();
    const owner = user && accessToken ? user.id : null;
    const held = useHeld();
    const mine = owner !== null && held.owner === owner;

    useEffect(() => {
      if (!owner || !accessToken) return;
      const now = useHeld.getState();
      if (now.owner === owner && Date.now() - now.readAt < FRESH_MS) return;
      void ask(owner, accessToken);
    }, [accessToken, owner]);

    const refresh = useCallback(async () => (owner && accessToken ? ask(owner, accessToken) : true), [accessToken, owner]);

    /** Shows a change at once. The caller puts it back if the server refuses. */
    const change = useCallback((next: (items: T[]) => T[]) => {
      // A read already on its way would undo it.
      run += 1;
      useHeld.setState((state) => ({ items: next(state.items ?? []) }));
    }, []);

    const items = mine ? held.items : null;
    return {
      items: items ?? [],
      accessToken: owner ? accessToken : null,
      isLoading: owner !== null && items === null && !(mine && held.problem),
      problem: mine && items === null ? held.problem : null,
      refresh,
      change,
    };
  };
}
