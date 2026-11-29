// =============================================================================
// PFLICHTLÄNDERSPIELE DER LETZTEN ZWEI JAHRE (Arbeitserlaubnis, engine/workPermit.ts)
// -----------------------------------------------------------------------------
// `Player.intl` zählt nur Länderspiele voller Spieler und nur gesamt. Die Arbeitserlaubnis
// fragt aber nach dem Anteil an den Pflichtländerspielen der Nation in den 24 (bzw. 12)
// Monaten vor dem Antrag – auch für Weltspieler. Speicherschonend je Nation: Termine der
// Pflichtspiele (Zahl JJJJMMTT, höchstens 30, älter als zwei Jahre fällt weg) und je
// Spieler eine Bitmaske (Bit i = beim i-ten Termin eingesetzt, Startelf + 3 Wechsel).
// Pflichtspiel = WM/EM, Qualifikation, Nations League; außerhalb Europas stehen die
// EM-/Nations-League-Fenster für die Kontinental-Qualifikationen, die das Spiel nicht
// eigens austrägt (Freundschaftsspiele zählen nie).
// Nur mitgeführt, wenn das Heimatland eine Arbeitserlaubnis kennt (England, Schottland,
// Niederlande, Belgien); optionales `game.permitIntl` (≈ 20–40 KB).
// =============================================================================
import type { Game } from '../state';
import { homeCountryOf } from '../state';
import { domesticRuleRows } from '../../data/registrationRules';
import { candidatesByNation, startingXI, type Cand } from './pool';
import type { NtMatch, Tournament } from './tournament';
import { hashStr } from '../../engine/leagues';
import type { Position } from '../../types';

export interface IntlRec {
  v: 1;
  /** Erster aufgezeichneter Tag (JJJJMMTT). */
  since: number;
  n: Record<string, { d: number[]; p: Record<string, number> }>;
}
type G = Game & { permitIntl?: IntlRec };

const MAX = 30;
export const dnum = (iso: string) => Number(iso.slice(0, 4)) * 10000 + Number(iso.slice(5, 7)) * 100 + Number(iso.slice(8, 10));
const dayOf = (n: number) => Date.UTC(Math.floor(n / 10000), Math.floor(n / 100) % 100 - 1, n % 100) / 864e5;
/** Tage zwischen zwei JJJJMMTT-Zahlen. */
export const daysBetween = (a: number, b: number) => Math.round(dayOf(b) - dayOf(a));

/** Kennt das Heimatland (in irgendeiner Epoche) eine Arbeitserlaubnis? */
export function permitTracked(g: Game): boolean {
  return domesticRuleRows(homeCountryOf(g)).some((r) => !!r.workPermit);
}
export const intlRecordOf = (g: Game): IntlRec | undefined => (g as G).permitIntl;

/** Zählt die Spielart als Pflichtländerspiel? */
export const isCompetitive = (stage: string) => !/Freundschaft/.test(stage);

/** Ein Pflichtspiel einer Nation mit den eingesetzten Spielern verbuchen. */
export function noteIntlMatch(g: Game, nat: string, date: string, ids: string[]): void {
  const gg = g as G;
  const d = dnum(date);
  const R = (gg.permitIntl ??= { v: 1, since: d, n: {} });
  const e = (R.n[nat] ??= { d: [], p: {} });
  let i = e.d.indexOf(d);
  if (i < 0) {
    e.d.push(d);
    i = e.d.length - 1;
    // Alte Termine (über zwei Jahre bzw. über MAX) vorne abschneiden, Masken verschieben.
    let cut = 0;
    while (cut < e.d.length && (daysBetween(e.d[cut], d) > 731 || e.d.length - cut > MAX)) cut++;
    if (cut) {
      e.d.splice(0, cut);
      i -= cut;
      for (const [id, m] of Object.entries(e.p)) { const v = m >>> cut; if (v) e.p[id] = v; else delete e.p[id]; }
    }
  }
  for (const id of ids) e.p[id] = ((e.p[id] ?? 0) | (1 << i)) >>> 0;
}

/** Eingesetzte Spieler: Startelf + drei Wechsel (fest aus ID und Tag). */
function appearing(cands: Cand[], date: string): string[] {
  const xi = startingXI(cands);
  const set = new Set(xi.map((c) => c.id));
  const bench = cands.filter((c) => !set.has(c.id)).sort((a, b) => hashStr(`${a.id}|${date}|b`) - hashStr(`${b.id}|${date}|b`)).slice(0, 3);
  return [...xi, ...bench].map((c) => c.id);
}

/** Länderspielfenster: gestern gespielte Pflichtspiele (aus nationalGame.ts `bookMatches`). */
export function recordWindowMatches(g: Game, matches: NtMatch[], squads: Record<string, string[]>): void {
  if (!permitTracked(g)) return;
  for (const m of matches) {
    if (!isCompetitive(m.stage)) continue;
    const by = candidatesByNation(g, m.date);
    for (const nat of [m.a, m.b]) {
      const ids = new Set(squads[nat] ?? []);
      if (!ids.size) continue;
      const cands = (by.get(nat) ?? []).filter((c) => ids.has(c.id));
      noteIntlMatch(g, nat, m.date, appearing(cands, m.date));
    }
  }
}

/** Turnier vorbei (WM/EM): Startelf in jedem Spiel, die übrigen in jedem dritten. */
export function recordTournament(g: Game, t: Tournament): void {
  if (!permitTracked(g)) return;
  for (const [nat, ids] of Object.entries(t.squads)) {
    const cands: Cand[] = ids.map((id) => { const n = t.names[id]; return { id, name: n?.[0] ?? '', nat, pos: (n?.[1] ?? 'ZM') as Position, ov: n?.[2] ?? 0, age: 0, clubId: n?.[3] ?? '', full: false }; });
    const xi = new Set(startingXI(cands).map((c) => c.id));
    const ms = t.matches.filter((m) => (m.a === nat || m.b === nat) && m.date <= t.end).sort((a, b) => a.date.localeCompare(b.date));
    ms.forEach((m, k) => noteIntlMatch(g, nat, m.date, ids.filter((id) => xi.has(id) || (k % 3 === 0 && hashStr(`${id}|t`) % 2 === 0))));
  }
}

/** Pflichtspiele der Nation in den `months` Monaten vor `today` und Einsätze des Spielers; `covered` = aufgezeichnete Tage davon. */
export function intlShare(g: Game, nat: string, id: string, today: string, months: number): { comp: number; apps: number; covered: number } {
  const R = intlRecordOf(g);
  const t = dnum(today);
  const span = Math.round(months * 30.44);
  if (!R) return { comp: 0, apps: 0, covered: 0 };
  const covered = Math.max(0, Math.min(span, daysBetween(R.since, t)));
  const e = R.n[nat];
  if (!e) return { comp: 0, apps: 0, covered };
  const m = e.p[id] ?? 0;
  let comp = 0, apps = 0;
  e.d.forEach((d, i) => { const age = daysBetween(d, t); if (age >= 0 && age <= span) { comp++; if (m & (1 << i)) apps++; } });
  return { comp, apps, covered };
}
