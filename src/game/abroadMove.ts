// =============================================================================
// VERKAUF „INS AUSLAND“ / „UNTERKLASSIG“ = WEITERSPIELEN IN DER WELT
// (Wunsch Pascal: nichts wird gelöscht – gilt für alle Spieler, nicht nur Stars)
// -----------------------------------------------------------------------------
// Gibt ein Verein der Spielerliga einen Spieler ins Ausland ab (aiOffers.ts
// `sellAbroad`: Angebote aus dem Ausland, Überzählige, Ausländerregel, Bosman-
// Wechsel, Routiniers), spielt er als Weltspieler bei einem echten Verein weiter:
//  • ins Ausland: Verein ohne vollen Kader außerhalb des Heimatlandes mit passender
//    Stärke (Eiserner Vorhang und Italiens Ausländersperre bis 1980 beachtet),
//    ein genannter Käufer hat Vorrang;
//  • unterklassig: simulierter Verein des Heimatlandes (2. Liga abwärts).
// Wer 35 oder älter ist oder keinen Verein findet, beendet die Karriere (Archiv).
// =============================================================================
import type { Club, Player } from '../types';
import type { Game } from './state';
import { homeCountryKey } from './state';
import { isDdrClub } from './ddrHome';
import { addSoldAbroad, countryName, worldClubs, type WorldClubInfo } from './worldPool';
import { renameStar } from './starIds';
import { closedForForeigners, eastClosed } from '../data/starRules';

const seasonYear = (g: Game) => Number((g.season ?? '1975').slice(0, 4)) || Number(g.calendar.currentDate.slice(0, 4));

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Zielverein in der Welt (undefined = Karriereende). `buyer` = Verein des Angebots (Euro-Kennung), falls bekannt. */
export function abroadDestination(g: Game, p: Player, from: Club, lower: boolean, buyer?: string): WorldClubInfo | undefined {
  if (p.age >= 35 || !g.worldPool) return undefined;
  const clubs = worldClubs(g);
  if (buyer && clubs.has(buyer)) return clubs.get(buyer);
  const year = seasonYear(g);
  const home = homeCountryKey(g);
  const fromLand = g.ddrHome && isDdrClub(g, from.id) ? 'DDR' : home;
  const want = p.overall - 1;
  const list = [...clubs.values()].filter((c) => {
    const sim = g.simClubs?.[c.id];
    if (lower) return !!sim && sim.tier < 100;
    return !sim && !eastClosed(fromLand, c.country, year) && !closedForForeigners(c.country, year);
  });
  if (!list.length) return undefined;
  // Die fünf Vereine mit der passendsten Stärke, fest aus Spieler + Datum gewählt.
  const best = list.map((c) => ({ c, d: Math.abs(c.strength - want) + (c.level - 1) * (p.overall >= 75 ? 2 : 0) })).sort((a, b) => a.d - b.d || a.c.id.localeCompare(b.c.id)).slice(0, 5);
  if (best[0].d > 14) return undefined;
  return best[hash(`${p.id}|${g.calendar.currentDate}`) % best.length].c;
}

/** Anzeigename des Zielvereins mit Land (Transferhistorie). */
export function destName(g: Game, c: WorldClubInfo): string {
  return g.simClubs?.[c.id] ? c.name : `${c.name} (${countryName(c.country)})`;
}

/** Spieler als Weltspieler bei einem passenden Verein weiterführen (Kennung des Starspielers nachgeführt). Rückgabe: neue ID oder null. */
export function keepInWorld(g: Game, p: Player, from: Club, lower: boolean, buyer?: string): string | null {
  const dest = abroadDestination(g, p, from, lower, buyer);
  const nid = dest ? addSoldAbroad(g, p, dest.id) : null;
  if (nid) renameStar(g, p.id, nid);
  return nid;
}
