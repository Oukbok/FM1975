// Stapelhöhe für Profile, die von überall geöffnet werden (Spieler über <PlayerLink>/Rechtsklick,
// Vereine über <ClubLink>/Wappen, Länder über Flaggen): das zuletzt geöffnete liegt immer oben.
// Früher fester Bereich 1201–1900 – Fenster darüber (Verhandlung 1500, Scouting 2100, Rechtsklick-
// Ebene 2000) oder ein Umlauf auf 1201 ließen ein neues Profil unsichtbar hinter dem offenen Fenster
// aufgehen (Fehler „Klick auf Nation/Vereinsprofil im Spielerprofil tut nichts“, 12/2026).
// Jetzt: höchste Ebene im Fenster-Ziel (ui/modalHost.ts, der DisplayFrame) + 1, mindestens 1201.
// Schwebende Hinweise (Tooltips, Zieh-Geister ab 5000) zählen nicht mit.
import { modalHost } from './modalHost';

const BASE = 1200;
const CAP = 5000;
let last = BASE;
let sameTick = false;

/** Höchster z-index der Ebenen direkt im Stapel des Fenster-Ziels (nur sichtbare, klickbare Ebenen unter CAP). */
function rootLayerZ(): number {
  if (typeof document === 'undefined' || !document.body) return 0;
  let max = 0;
  const walk = (el: Element) => {
    for (const c of Array.from(el.children)) {
      const cs = getComputedStyle(c);
      if (cs.display === 'none') continue;
      const z = parseInt(cs.zIndex, 10);
      if (!Number.isNaN(z) && cs.position !== 'static') {
        if (z < CAP && z > max && cs.pointerEvents !== 'none' && cs.visibility !== 'hidden') max = z;
        continue; // eigener Stapel: Inneres liegt mit dieser Höhe im Wurzel-Stapel
      }
      walk(c);
    }
  };
  walk(modalHost());
  return max;
}

export const nextProfileZ = (): number => {
  let z = Math.max(rootLayerZ(), BASE) + 1;
  // Mehrere Öffnungen im selben Durchlauf (noch nicht gerendert): trotzdem aufsteigend.
  if (sameTick && z <= last) z = last + 1;
  last = z;
  if (!sameTick) { sameTick = true; queueMicrotask(() => { sameTick = false; }); }
  return z;
};
