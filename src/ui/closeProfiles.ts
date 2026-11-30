// =============================================================================
// Fenster schließen, wenn eine Aktion eine neue Ansicht öffnet (Wunsch Pascal 11/2026):
// Spielergespräch, Verhandlungstisch (Vertrag, Transfer, Leihe, Mitarbeiter, Sponsor)
// aus einem Spieler-/Vereins-/Länderprofil heraus → die Profile gehen zu, die neue
// Ansicht steht vorn (früher lag das Gesprächsbuch hinter dem Profil: „nichts passiert“).
// Jedes Profil hört über `useCloseOnAction` auf das Ereignis.
// =============================================================================
import { useEffect, useRef } from 'react';

export const CLOSE_PROFILES_EVENT = 'fm:close-profiles';

/** Schließt alle offenen Profile (Spieler, Verein, Land). */
export function closeAllProfiles(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(CLOSE_PROFILES_EVENT));
}

/** Ruft `onClose`, sobald eine Aktion eine neue Ansicht öffnet. */
export function useCloseOnAction(onClose: () => void): void {
  const ref = useRef(onClose);
  ref.current = onClose;
  useEffect(() => {
    const on = () => ref.current();
    window.addEventListener(CLOSE_PROFILES_EVENT, on);
    return () => window.removeEventListener(CLOSE_PROFILES_EVENT, on);
  }, []);
}
