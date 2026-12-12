// =============================================================================
// STARSPIELER-MENGE (Wunsch Pascal 11.12.2026): Beim Spielstart wählt man, ob alle, die
// meisten, manche oder keine Starspieler erscheinen.
// -----------------------------------------------------------------------------
// • Gesteuert werden nur die vorgefertigten Starspieler der Liste/des Editors (`LEGENDS` ohne
//   `squad`). Echte Kaderspieler (`squad: true`) und die zufälligen Stars (`g…`/`c…`/`k…`)
//   bleiben unverändert.
// • Gleiche Weltstärke (Wunsch Pascal 12.12.2026): Für jeden weggelassenen Starspieler entsteht ein
//   erzeugter Star gleicher Stärke (Sterne/Potenzial, Jahrgang, Land, Position; Kennung `r_<id>`,
//   game/starGen.ts `replaceDef`). Am Ende gibt es gleich viele Top- und Mittelklassespieler.
// • Auswahl nach Bedeutung: je Geburtsjahrzehnt nach Sternen (dann Potenzial) geordnet, die
//   besten `STAR_SHARE` bleiben vorgefertigt. So hat jede Epoche ihre größten Namen.
// • Spielstand: `legends2.amount` (optional, fehlt = alle).
// =============================================================================
import { LEGENDS, starsOf, type LegendDef } from '../data/legends';
import type { Game } from './state';

export type StarAmount = 'all' | 'most' | 'some' | 'none';

/** Anteil der Listen-Starspieler je Geburtsjahrzehnt. */
export const STAR_SHARE: Record<StarAmount, number> = { all: 1, most: 0.75, some: 0.35, none: 0 };

/** Wahl im Assistenten (Texte zentral, für die Übersetzung). */
export const STAR_AMOUNTS: { id: StarAmount; label: string; text: string }[] = [
  { id: 'all', label: 'Alle', text: 'Alle Starspieler der Fußballgeschichte wachsen heran.' },
  { id: 'most', label: 'Die meisten', text: 'Drei von vier Starspielern, für die übrigen kommen erfundene Stars gleicher Klasse.' },
  { id: 'some', label: 'Manche', text: 'Nur die größten Namen jeder Epoche, für die übrigen kommen erfundene Stars gleicher Klasse.' },
  { id: 'none', label: 'Keine', text: 'Nur erfundene Stars – genauso viele und genauso stark wie die Starspieler.' },
];

/** Kennung eines erzeugten Ersatz-Stars für einen weggelassenen Listen-Eintrag. */
export const REPL_PREFIX = 'r_';

/** Gewählte Menge eines Spielstands (fehlt = alle). */
export const starAmountOf = (g: Game): StarAmount => g.legends2?.amount ?? 'all';

let rankCache: { n: number; first: LegendDef | undefined; rank: Map<string, number> } | null = null;
/** Rang je Eintrag innerhalb seines Geburtsjahrzehnts als Anteil 0…1 (0 = größter). */
function rankOf(id: string): number {
  if (!rankCache || rankCache.n !== LEGENDS.length || rankCache.first !== LEGENDS[0]) {
    const per = new Map<number, LegendDef[]>();
    for (const d of LEGENDS) {
      if (d.squad) continue;
      const dec = Math.floor(Number(d.birth.slice(0, 4)) / 10);
      (per.get(dec) ?? per.set(dec, []).get(dec)!).push(d);
    }
    const rank = new Map<string, number>();
    for (const list of per.values()) {
      list.sort((a, b) => (b.stars ?? starsOf(b)) - (a.stars ?? starsOf(a)) || b.potential - a.potential || (a.id < b.id ? -1 : 1));
      list.forEach((d, i) => rank.set(d.id, i / list.length));
    }
    rankCache = { n: LEGENDS.length, first: LEGENDS[0], rank };
  }
  return rankCache.rank.get(id) ?? 0;
}

/** Darf dieser Listen-Eintrag erscheinen? Kaderspieler immer. */
export function legendAllowed(amount: StarAmount, def: LegendDef): boolean {
  if (def.squad || amount === 'all') return true;
  if (amount === 'none') return false;
  return rankOf(def.id) < STAR_SHARE[amount] - 1e-9;
}
