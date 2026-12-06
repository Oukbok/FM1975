// =============================================================================
// Profile als eigene Seite (Wunsch Pascal 6.12.2026, Mockup „profile-page-mockups/01“ + „10“):
// Spieler-, Vereins- und Länderprofil öffnen nicht mehr als Popup über abgedunkeltem Spiel, sondern
// füllen die Seitenfläche zwischen Bereichskopf und Fußleiste (Holz-Tischplatte, Papierblatt darauf).
// Die Seite darunter bleibt stehen (Filter, Bildlauf, Auswahl bleiben erhalten); der Bereichskopf
// zeigt „Spielerprofil · aus Kader › Kader“, sein Zurück-Pfeil schließt das oberste Profil.
// Aus dem Verhandlungstisch heraus (Modus „talk“): der Tisch tritt zur Seite, das Profil steht als
// gestauchte Seite mit der Leiste „Verhandlung läuft · Zurück zum Verhandlungstisch“ darüber.
// Liegt beim Öffnen ein anderes Vollbild-Fenster offen (Spielbericht, Textmodus, Pausen-Fenster),
// bleibt das Profil ein Fenster wie bisher (Modus „popup“).
// Profile melden sich hier an (useProfilePage); AreaHead/NegFrame lesen den Stapel (useProfileStack).
// CSS: styles/28-profile-page.css.
// =============================================================================
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type RefObject } from 'react';

export type ProfileKind = 'player' | 'club' | 'country';
export type ProfileMode = 'page' | 'talk' | 'popup';

export interface ProfileEntry {
  id: number;
  kind: ProfileKind;
  name: string;
  mode: Exclude<ProfileMode, 'popup'>;
  /** Zurück: vorheriger Verein/vorheriges Land im selben Profil, sonst Schließen. */
  back: () => void;
}

export const PROFILE_LABEL: Record<ProfileKind, string> = { player: 'Spielerprofil', club: 'Vereinsprofil', country: 'Länderprofil' };

let stack: ProfileEntry[] = [];
let seq = 0;
const subs = new Set<() => void>();
const emit = () => {
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.classList.toggle('prof-open', stack.length > 0);
    root.classList.toggle('prof-talk', stack.some((e) => e.mode === 'talk'));
  }
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const snapshot = () => stack;

/** Offene Profil-Seiten, zuletzt geöffnete zuletzt. */
export const useProfileStack = (): ProfileEntry[] => useSyncExternalStore(subscribe, snapshot, snapshot);
/** Liegt gerade ein Profil als Seite offen? (ohne Abo, z. B. in Tastatur-Hörern) */
export const profilePageOpen = (): boolean => stack.length > 0;
/** Zurück im obersten Profil (Bereichskopf, Leiste der Verhandlung). */
export const backTopProfile = (): void => { stack[stack.length - 1]?.back(); };

/** Liegt ein anderes Vollbild-Fenster offen, über dem das Profil ein Fenster bleiben muss? */
function blockingLayer(): boolean {
  if (typeof document === 'undefined') return false;
  const vw = window.innerWidth, vh = window.innerHeight;
  const cand = document.querySelectorAll<HTMLElement>('.modal-overlay, [role="dialog"], [aria-modal="true"], [class$="-root"], [class*="-root "]');
  for (const el of Array.from(cand)) {
    if (el.closest('.prof-page, .vt-root')) continue;
    const cs = getComputedStyle(el);
    if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (r.width * r.height >= vw * vh * 0.5) return true;
  }
  return false;
}

function detectMode(): ProfileMode {
  if (typeof document === 'undefined') return 'popup';
  if (document.querySelector('.vt-root')) return 'talk';
  if (!document.querySelector('.app-shell .area-head')) return 'popup';
  return blockingLayer() ? 'popup' : 'page';
}

/**
 * Meldet ein Profil an und liefert seinen Modus samt Lage der Seite.
 * `overlay` = das `.modal-overlay` des Profils (wird auf die Seitenfläche gesetzt).
 */
export function useProfilePage(kind: ProfileKind, name: string, back: () => void, overlay: RefObject<HTMLElement>): {
  mode: ProfileMode; cls: string; style: CSSProperties; talkLabel: string;
  /** Oberstes Profil? (Esc schließt nur das oberste; als Fenster immer ja) */
  isTop: () => boolean;
} {
  const [mode] = useState<ProfileMode>(detectMode);
  const [talkLabel] = useState(() => (mode === 'talk' ? document.querySelector('.vt-root .vt-ctx')?.textContent?.trim() ?? '' : ''));
  const backRef = useRef(back);
  backRef.current = back;
  const entry = useRef<ProfileEntry | null>(null);

  useLayoutEffect(() => {
    if (mode === 'popup') return;
    const e: ProfileEntry = { id: ++seq, kind, name, mode, back: () => backRef.current() };
    entry.current = e;
    stack = [...stack, e];
    emit();
    return () => { stack = stack.filter((x) => x.id !== e.id); entry.current = null; emit(); };
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const e = entry.current;
    if (!e || e.name === name) return;
    stack = stack.map((x) => (x.id === e.id ? (entry.current = { ...x, name }) : x));
    emit();
  }, [name]);

  // Lage: oben an der Unterkante des Bereichskopfs, unten an der Fußleiste (Bildschirm-px → CSS-px der Skalierung).
  const [pos, setPos] = useState<{ top: number; bottom: number } | null>(null);
  useLayoutEffect(() => {
    if (mode === 'popup') return;
    const measure = () => {
      const el = overlay.current;
      if (!el || !el.offsetHeight) return;
      const r = el.getBoundingClientRect();
      const sc = r.height / el.offsetHeight || 1;
      const cs = getComputedStyle(el);
      const curTop = parseFloat(cs.top) || 0, curBottom = parseFloat(cs.bottom) || 0;
      const head = document.querySelector('.app-shell .area-head') ?? document.querySelector('.app-shell .hd-bar');
      const foot = document.querySelector('.app-shell .dashx-foot');
      const top = head ? Math.max(0, curTop + (head.getBoundingClientRect().bottom - r.top) / sc) : curTop;
      const bottom = foot ? Math.max(0, curBottom + (r.bottom - foot.getBoundingClientRect().top) / sc) : curBottom;
      setPos((p) => (p && Math.abs(p.top - top) < 0.5 && Math.abs(p.bottom - bottom) < 0.5 ? p : { top, bottom }));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [mode, overlay]);

  const isTop = () => mode === 'popup' || !entry.current || stack[stack.length - 1]?.id === entry.current.id;
  if (mode === 'popup') return { mode, cls: '', style: {}, talkLabel, isTop };
  return {
    mode, isTop,
    cls: ` prof-page${mode === 'talk' ? ' prof-page-talk' : ''}`,
    style: pos ? { top: pos.top, bottom: pos.bottom } : { visibility: 'hidden' },
    talkLabel,
  };
}
