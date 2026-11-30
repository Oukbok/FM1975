// =============================================================================
// Presse: rechte Seitenleiste wechselnd belegt (Wunsch Pascal: nicht in jeder Ausgabe
// „Top Talente“). Mögliche Kästen:
//   • Top Talente der eigenen Liga (game/press/international.ts `pressTalents`),
//   • Torjäger international – erste Ligen der besten Länder der Fünfjahreswertung,
//     Stand der Ausgabe (nur Spiele vor dem Erscheinungstag, game/worldScorers.ts),
//   • Fünfjahreswertung – nur in Wochen mit Europapokal und nur, wenn sich Plätze
//     gegenüber der amtlichen Reihung verschoben haben (game/coefBoard.ts); in älteren
//     Ausgaben nur, solange seitdem kein Europapokalspiel mehr lief (sonst stimmte der
//     Stand nicht mehr – die Zeitung wird ja aus dem heutigen Spielstand rekonstruiert),
//   • Weltrangliste – nur in der Woche, in der eine neue Ausgabe erschienen ist (Monats-
//     erster), und nur bei nennenswerten Verschiebungen (game/national/ranking.ts).
// Reihenfolge: Weltrangliste bzw. Fünfjahreswertung haben Vorrang (seltene Anlässe), sonst
// wechseln Talente und Torjäger nach der Ausgabe-Nummer (Talente nur in jeder zweiten Ausgabe).
// Unter einem kurzen Hauptkasten folgt in der Leiste ein zweiter; der nächste Kasten steht breit
// unten auf der rechten Seite (die Oberfläche kürzt ihn bei Platzmangel zuerst).
// Nur lesen – nichts wird am Spielstand geändert.
// =============================================================================
import { COUNTRY_BY_KEY } from '../../data/world/countries';
import { countryRanking } from '../../engine/world';
import { coefBoard } from '../coefBoard';
import { fmtCoef } from '../coefficients';
import { natName } from '../national/nationalGame';
import { rankingOf, rankingRows } from '../national/ranking';
import { homeNat } from '../registrationGame';
import { homeCountryKey } from '../state';
import { leanDivKey } from '../worldLeagues';
import { leanScorersUntil } from '../worldScorers';
import type { PressCtx } from './context';
import { pressTalents } from './international';
import type { PressIntl, PressSideBox, PressSideRow } from './types';

/** Lief seit `iso` (einschließlich) ein Europapokalspiel? */
function euroPlayedSince(c: PressCtx, iso: string): boolean {
  const cups = c.g.euroCups;
  if (!cups) return false;
  const played = (d: string | undefined, hg: number | null | undefined) => !!d && d >= iso && hg != null;
  for (const k of ['ec', 'cwc', 'uefa'] as const) {
    const cup = cups[k];
    if (!cup) continue;
    for (const rd of cup.rounds) {
      for (const t of rd.ties) {
        if (t.legs?.some((l) => played(l.date, l.homeGoals))) return true;
        if (!t.legs?.length && t.played && played(t.date, t.homeGoals)) return true;
      }
      for (const gr of rd.groups ?? []) if (gr.matches.some((m) => played(m.date, m.hg))) return true;
    }
  }
  return false;
}

/** Torjäger der ersten Ligen der besten Auslandsländer (Stand: vor dem Erscheinungstag). */
function intlScorers(c: PressCtx, max: number): PressSideBox | null {
  const g = c.g, w = g.world;
  const live = w?.live?.season === g.season ? w.live : null;
  if (!w || !live) return null;
  const home = homeCountryKey(g);
  const rows: (PressSideRow & { v: number })[] = [];
  let leagues = 0;
  for (const x of countryRanking(w, c.year).filter((k) => k.name !== home).slice(0, 8)) {
    const d = live.divs[leanDivKey(x.name, 0)];
    if (!d || d.md < 4) continue;
    leagues++;
    const country = COUNTRY_BY_KEY[x.name]?.name ?? x.name;
    for (const r of leanScorersUntil(g, d, live.season, c.date, 4)) {
      rows.push({ id: r.pid, name: r.name, clubId: r.clubId, sub: country, value: String(r.value), v: r.value });
    }
  }
  if (leagues < 3 || !rows.length) return null;
  rows.sort((a, b) => b.v - a.v || a.name.localeCompare(b.name, 'de'));
  return {
    kind: 'scorers', title: 'Torjäger international', note: `Erste Ligen der ${leagues} besten Länder Europas.`,
    rows: rows.slice(0, max).map(({ v: _v, ...r }) => r),
  };
}

/** Fünfjahreswertung mit Verschiebungen gegenüber der amtlichen Reihung (nur Europapokalwochen). */
function coefBox(c: PressCtx, intl: PressIntl | null | undefined): PressSideBox | null {
  if (!intl?.cups.length || euroPlayedSince(c, c.date)) return null;
  const b = coefBoard(c.g);
  if (!b) return null;
  const moved = (r: (typeof b.rows)[number]) => r.prev != null && r.prev !== r.rank;
  const top = b.rows.slice(0, 10);
  const own = b.rows.find((r) => r.home);
  // Nennenswert: Bewegung unter den ersten zehn oder beim eigenen Land.
  if (!top.some(moved) && !(own && moved(own))) return null;
  const list = own && own.rank > 10 ? [...top.slice(0, 9), own] : top;
  return {
    kind: 'coef', title: 'Fünfjahreswertung', note: `Stand nach dem Europapokal · Pfeil = Plätze gegenüber ${b.lastDone}.`,
    rows: list.map((r) => ({
      id: r.key, name: r.name, rank: r.rank, value: fmtCoef(r.total), own: r.home,
      delta: r.prev != null ? r.prev - r.rank : null,
    })),
  };
}

/** Neue Ausgabe der Weltrangliste im Berichtszeitraum mit nennenswerten Verschiebungen. */
function rankingBox(c: PressCtx): PressSideBox | null {
  const R = rankingOf(c.g);
  if (!R || !c.inWindow(R.ed)) return null;
  const rows = rankingRows(c.g);
  if (!rows.length) return null;
  const home = homeNat(c.g);
  const top = rows.slice(0, 10);
  const own = rows.find((r) => r.code === home);
  const big = rows.slice(0, 30).some((r) => Math.abs(r.delta ?? 0) >= 4);
  if (!top.some((r) => r.delta) && !(own && Math.abs(own.delta ?? 0) >= 2) && !big) return null;
  const list = own && own.rank > 10 ? [...top.slice(0, 9), own] : top;
  const m = Number(R.ed.slice(5, 7));
  const MONTH = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'][m - 1];
  return {
    kind: 'ranking', title: 'Weltrangliste', note: `Ausgabe ${MONTH} ${R.ed.slice(0, 4)} · Pfeil = Plätze gegenüber dem Vormonat.`,
    rows: list.map((r) => ({ id: r.code, name: natName(r.code), rank: r.rank, value: String(Math.round(r.pts)), own: r.code === home, delta: r.delta })),
  };
}

/**
 * Kästen der Seitenleiste (`side`: erster = Hauptkasten, ein zweiter nur unter einem kurzen Hauptkasten)
 * und ein breiter Kasten unten auf der rechten Seite (`extra`, füllt den freien Platz unter den Torjägern).
 * Top Talente nur in jeder zweiten Ausgabe (gerade Nummer), sonst Torjäger international.
 */
export function pressSidebar(c: PressCtx, number: number, clubIds: string[], intl: PressIntl | null | undefined): { side: PressSideBox[]; extra: PressSideBox | null } {
  const talentList = pressTalents(c.g, clubIds);
  const talents: PressSideBox | null = talentList.length ? { kind: 'talents', title: 'Top Talente', note: 'Sterne = Einschätzung unserer Redaktion (Spanne).', league: c.league, talents: talentList, rows: [] } : null;
  const scorers = intlScorers(c, 10);
  const special = rankingBox(c) ?? coefBox(c, intl);
  const turn = number % 2 === 0 ? [talents, scorers] : [scorers ?? talents];
  const order = [special, ...turn].filter((x): x is PressSideBox => !!x);
  const side = order.slice(0, order[0] && (order[0].kind === 'coef' || order[0].kind === 'ranking') ? 2 : 1);
  return { side, extra: order[side.length] ?? null };
}
