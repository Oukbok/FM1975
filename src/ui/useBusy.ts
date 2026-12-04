import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Sperre für Aktionen, die etwas dauern (z. B. Spielstand laden, Wunsch Pascal 12/2026: der
 * Laden-Knopf darf nicht wieder anklickbar werden, bevor das Spiel wirklich geladen ist).
 * `run(key, fn)` sperrt sofort (auch gegen Doppelklicks im selben Takt) und gibt erst frei,
 * wenn `fn` fertig ist oder scheitert. `busy` = Schlüssel der laufenden Aktion.
 */
export function useBusy(): [string | null, (key: string, fn: () => unknown) => Promise<void>] {
  const [busy, setBusy] = useState<string | null>(null);
  const lock = useRef<string | null>(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const run = useCallback(async (key: string, fn: () => unknown) => {
    if (lock.current) return;
    lock.current = key;
    setBusy(key);
    try { await fn(); } finally {
      lock.current = null;
      if (alive.current) setBusy(null);
    }
  }, []);
  return [busy, run];
}
