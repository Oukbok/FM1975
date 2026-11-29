// Vorauswahl einer Person auf den Seiten Training › Trainerteam / Verein › Mitarbeiter
// (Suche in der Kopfleiste): wird beim nächsten Öffnen der Seite verbraucht – oder sofort,
// wenn die Seite schon offen ist (Hörer). Kein Spielstand-Zustand.
export interface StaffSel { id: string; own: boolean }
let pending: StaffSel | null = null;
const listeners = new Set<(s: StaffSel) => void>();

export function presetStaffSelection(id: string, own: boolean): void {
  pending = { id, own };
  const ls = [...listeners];
  if (ls.length) { pending = null; ls[ls.length - 1]({ id, own }); }
}
/** Vorauswahl abholen (einmal). */
export function takeStaffPreset(): StaffSel | null {
  const p = pending;
  pending = null;
  return p;
}
export function onStaffPreset(f: (s: StaffSel) => void): () => void {
  listeners.add(f);
  return () => { listeners.delete(f); };
}
