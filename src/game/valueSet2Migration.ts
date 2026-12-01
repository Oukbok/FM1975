// =============================================================================
// Spielerwerte 2.0 (12/2026, docs/systems/players.md): ältere Spielstände auf das neue Werteset heben.
//  - Laufwege (`offTheBall`) neu: Mittelstürmer übernehmen ihr bisheriges Stellungsspiel (das bisher
//    für sie zählte), alle anderen 0,4 × Abschluss + 0,3 × Entscheidungen + 0,3 × Antritt.
//  - Ablaufen (`rushingOut`) neu: Torhüter 0,5 × Eins-gegen-Eins + 0,3 × Antritt + 0,2 × Entscheidungen,
//    Feldspieler ein niedriger fester Wert.
//  - Ballkontrolle geht zu je einem Drittel in Ballannahme und Dribbling auf.
//  - Danach Stärke und Positionswerte neu (die Gewichte der Positionen haben sich geändert).
// Idempotent: Spieler mit Laufwegen werden übersprungen.
// =============================================================================
import type { Player } from '../types';
import type { Game } from './state';
import { refreshOverall } from '../engine/development';
import { bumpSkillRev, weightsFor } from '../engine/positions';

const clamp = (v: number) => Math.max(1, Math.min(99, Math.round(v)));

function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

/** Einen Spieler umstellen; true = geändert. */
export function migratePlayerValueSet2(p: Player): boolean {
  const a = p.attributes as Player['attributes'] & { offTheBall?: number; rushingOut?: number };
  if (!a || typeof a.offTheBall === 'number') return false;
  const gk = p.naturalPosition === 'TW';
  const n = (v: number | undefined, d = 50) => (typeof v === 'number' ? v : d);
  a.offTheBall = gk ? clamp(10 + hash01(`otb|${p.id}`) * 20)
    : p.naturalPosition === 'MS' ? clamp(n(a.positioning))
    : clamp(0.4 * n(a.shooting) + 0.3 * n(a.decisions) + 0.3 * n(a.acceleration));
  a.rushingOut = gk ? clamp(0.5 * n(a.oneOnOnes) + 0.3 * n(a.acceleration) + 0.2 * n(a.decisions))
    : clamp(5 + hash01(`ro|${p.id}`) * 14);
  // Zählt der neue Wert für seine Position, liegt er – wie bei der Erzeugung – nahe seinen übrigen
  // Positionswerten (sonst verlöre z. B. jeder Flügelspieler beim Laden grundlos Stärke).
  const w = weightsFor(p.naturalPosition) as Partial<Record<keyof Player['attributes'], number>>;
  const keys = (Object.keys(w) as (keyof Player['attributes'])[]).filter((k) => k !== 'offTheBall' && k !== 'rushingOut' && k !== 'ballControl');
  const posAvg = keys.length ? keys.reduce((s, k) => s + n(a[k] as number), 0) / keys.length : 50;
  if (!gk && (w.offTheBall ?? 0) > 0 && p.naturalPosition !== 'MS') a.offTheBall = clamp(0.4 * a.offTheBall + 0.6 * posAvg);
  if (gk) a.rushingOut = clamp(0.4 * a.rushingOut + 0.6 * posAvg);
  if (typeof a.ballControl === 'number') {
    a.firstTouch = clamp((2 * n(a.firstTouch) + a.ballControl) / 3);
    a.dribbling = clamp((2 * n(a.dribbling) + a.ballControl) / 3);
    a.ballControl = a.firstTouch;
  }
  if (!p.isYouth && p.development) refreshOverall(p);
  return true;
}

export function migrateValueSet2(g: Game): number {
  let n = 0;
  for (const p of Object.values(g.players)) if (migratePlayerValueSet2(p)) n++;
  for (const p of Object.values(g.youthPlayers ?? {})) if (migratePlayerValueSet2(p)) n++;
  if (n) bumpSkillRev();
  return n;
}
