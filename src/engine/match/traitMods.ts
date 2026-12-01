// =============================================================================
// Merkmale im Spiel (engine/playerTraits.ts; Doku docs/systems/players.md › Teil 4a)
// -----------------------------------------------------------------------------
// Wirken als Faktor auf die Tagesleistung `m.day` (alle Duelle), je Minute neu bestimmt:
//  - Schönwetterfußballer: bei Regen/Schnee oder Rückstand −3 %
//  - Edeljoker: in der Startelf −2 %, die ersten 20 Minuten nach der Einwechslung +5 %
//  - Kämpfer: bei Rückstand ab der 70. Minute +3 %
//  - Mentalitätsmonster auf dem Platz: bei Rückstand alle Mitspieler +1 %
// Trainingsweltmeister (unter Druck −3 %) steckt in skills.ts `nerveF`, Hitzkopf in actions.ts `card`.
// =============================================================================
import { traitsOf } from '../playerTraits';
import type { MatchSim } from './sim';
import type { MPlayer } from './types';
import { onPitch, type TeamState } from './state';
import { refreshSkills } from './skills';

/** Merkmale einmal je Spiel an die Spieler hängen. */
export function initTraits(ps: MPlayer[]): void {
  for (const m of ps) { m.trt = new Set(traitsOf(m.p)); m.trf = 1; }
}

function traitFactor(sim: MatchSim, m: MPlayer, behind: boolean, monster: boolean): number {
  const tr = m.trt;
  let f = 1;
  if (tr?.size) {
    if (tr.has('schoenwetter') && (behind || sim.weather === 'regen' || sim.weather === 'schnee')) f *= 0.97;
    if (tr.has('edeljoker')) f *= m.started ? 0.98 : sim.minute - m.minuteIn < 20 ? 1.05 : 1;
    if (tr.has('kaempfer') && behind && sim.minute >= 70) f *= 1.03;
  }
  if (monster && behind && !tr?.has('mentalitaetsmonster')) f *= 1.01;
  return f;
}

/** Je Minute: Faktoren der Spieler auf dem Platz nachführen (nur bei Änderung neu rechnen). */
export function applyTraitMinute(sim: MatchSim, t: TeamState): void {
  const on = onPitch(t);
  const behind = sim.effDiff(t.side) < 0;
  const monster = behind && on.some((m) => m.trt?.has('mentalitaetsmonster'));
  let changed = false;
  for (const m of on) {
    if (!m.trt) continue;
    const f = traitFactor(sim, m, behind, monster), old = m.trf ?? 1;
    if (f === old) continue;
    m.day = (m.day ?? 1) * f / old;
    m.trf = f;
    changed = true;
  }
  if (changed) { refreshSkills(); t.dirty = true; }
}
