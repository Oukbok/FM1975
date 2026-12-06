// =============================================================================
// LANDESPOKALE IM AUSLAND MIT ECHTEN RUNDEN (Wunsch Pascal) – schlanke Fassung
// -----------------------------------------------------------------------------
// Jedes Land außer dem Heimatland spielt seinen Pokal Runde für Runde im Modus seines
// Landes und seiner Zeit (data/nationalCups, Wunsch Pascal 12/2026: „Landespokale sind
// individuell pro Land unterschiedlich“): Teilnehmerfeld (Profi-Ebenen, Unterbau/Amateure,
// höchstens CUP_FIELD_CAP Vereine = die späteren Runden großer Pokale), gesetzte Vereine
// mit späterem Einstieg, Runden mit Hin- und Rückspiel, Wiederholungsspiele (England bis
// zur Entscheidung), sonst Verlängerung und Elfmeterschießen. Länder ohne Landespokal in
// der Zeit (z. B. Brasilien vor 1989) spielen keinen.
// Jede Runde wird neu gelost; die erste Runde (bzw. die Runden vor dem Einstieg der
// Gesetzten) bringt das Feld auf die passende Größe – wer nicht gezogen wird, hat ein Freilos.
// Vereinfacht wie die Auslandsligen (game/worldLeagues.ts): keine Kader, Ergebnis aus der
// Vereinsstärke (`worldMatchGoals`), gespeichert werden nur die Teilnehmer, das Format
// (`LeanCup.f`) und eine Zeichenkette mit den Ergebnissen. Auslosung und Termine ergeben
// sich fest aus Land, Saison und Runde – daraus baut `leanCupRounds` alle Runden für die
// Anzeige (Wettbewerbe › Pokal, Länderwahl). Alte Pokale ohne `f` laufen im alten Modus.
// Gleiches Verfahren für die Ligapokale (data/nationalCups/leagueCups.ts, `lcups`).
// Am Saisonende liefert der Pokal den Pokalsieger an die Welt (engine/world.ts
// `FixedCountryResult.cup`) und bleibt in der Historie (`WorldSeasonRecord.cups`).
// =============================================================================
import { cupField } from '../engine/worldReserves';
import { seasonStartYear } from '../data/timeline';
import { hashStr, mulberry32 } from '../engine/leagues';
import { worldMatchGoals, type LeanCup, type WorldLiveCup } from '../engine/world';
import { CUP_FIELD_CAP, leagueCupBase, nationalCup, realRounds, type CupFormat } from '../data/nationalCups';
import type { WorldCountry } from '../engine/worldTypes';
import type { Game } from './state';

const DAY = 86_400_000;
const G36 = (n: number) => Math.min(35, Math.max(0, n)).toString(36);

// -----------------------------------------------------------------------------
// Format (`LeanCup.f`): „s8.3|t9.1|p2|x|o3“ – gesetzte Vereine (Zahl.Runde ab Finale),
// Hin/Rück-Runden (von.bis ab Finale), Wiederholung ab Runde (ab Finale), wiederholt bis
// zur Entscheidung, Versatz der Rundennummern (echte Vorrunden), q = Ligapokal.
// -----------------------------------------------------------------------------
export interface LeanFmt { seeds?: [number, number]; two?: [number, number]; replay?: number; repeat?: boolean; off: number }

export function fmtCode(f: CupFormat, n: number): string {
  const parts: string[] = [];
  if (f.seeds) parts.push(`s${f.seeds[0]}.${f.seeds[1]}`);
  if (f.two) parts.push(`t${f.two[0]}.${f.two[1]}`);
  if (f.replay != null) parts.push(`p${f.replay}`);
  if (f.repeat) parts.push('x');
  const plan = planFor(n, f.seeds ?? undefined);
  const off = Math.max(0, realRounds(f.teams) - plan.total);
  if (off) parts.push(`o${off}`);
  return parts.join('|');
}

export function parseFmt(code: string | undefined): LeanFmt {
  const out: LeanFmt = { off: 0 };
  for (const p of (code ?? '').split('|')) {
    const v = p.slice(1).split('.').map(Number);
    if (p[0] === 's' && v.length === 2) out.seeds = [v[0], v[1]];
    else if (p[0] === 't' && v.length === 2) out.two = [v[0], v[1]];
    else if (p[0] === 'p') out.replay = v[0];
    else if (p === 'x') out.repeat = true;
    else if (p[0] === 'o') out.off = v[0] || 0;
  }
  return out;
}

// -----------------------------------------------------------------------------
// Rundenplan: Zahl der Runden, Einstieg der Gesetzten, Größe nach der ersten Runde
// -----------------------------------------------------------------------------
export interface CupPlan { total: number; k: number; s: number; t0: number }

/**
 * Ohne Gesetzte: erste Runde bringt das Feld auf eine Zweierpotenz. Mit Gesetzten (`[s, ab Finale]`):
 * die übrigen spielen k Runden, bis mit den s Gesetzten eine Zweierpotenz P entsteht (P möglichst
 * 2^(Runde ab Finale + 1)); passt es nicht, ohne Gesetzte.
 */
export function planFor(n: number, seeds?: [number, number]): CupPlan {
  let pow = 1;
  while (pow * 2 <= n) pow *= 2;
  const plain: CupPlan = { total: Math.max(1, Math.ceil(Math.log2(Math.max(2, n)))), k: 0, s: 0, t0: n === pow ? n / 2 : pow };
  if (!seeds || seeds[0] < 1 || seeds[0] >= n - 1) return plain;
  const S = seeds[0], U = n - S;
  const want = 2 ** (seeds[1] + 1);
  const tries = [want, want * 2, want / 2, want * 4, want / 4].filter((p) => p >= 2 && p > S);
  for (const P of tries) {
    const M = P - S;
    for (let k = 1; k <= 8; k++) {
      const t0 = M * 2 ** (k - 1);
      if (t0 < U && U <= 2 * t0) return { total: k + Math.round(Math.log2(P)), k, s: S, t0 };
    }
  }
  return plain;
}

/** Zahl der Runden für ein Feld (alter Modus ohne Gesetzte). */
export const leanCupRoundsN = (n: number, f?: string): number => planFor(n, parseFmt(f).seeds).total;

/** Termine der Runden: gleichmäßig von Ende September bis Ende Mai, mittwochs; das Endspiel am Samstag. */
export function leanCupDates(season: string, n: number): string[] {
  const y = seasonStartYear(season);
  const t0 = Date.UTC(y, 8, 22), t1 = Date.UTC(y + 1, 4, 22);
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? t1 : t0 + Math.round(((t1 - t0) / DAY) * (i / (n - 1))) * DAY;
    const want = i === n - 1 ? 6 : 3; // Sa bzw. Mi
    const d = t + ((want - new Date(t).getUTCDay() + 7) % 7) * DAY;
    out.push(new Date(d).toISOString().slice(0, 10));
  }
  return out;
}
const plusDays = (iso: string, d: number) => new Date(Date.parse(iso) + d * DAY).toISOString().slice(0, 10);

export function roundName(ties: number, index: number, off = 0): string {
  return ties === 1 ? 'Finale' : ties === 2 ? 'Halbfinale' : ties === 4 ? 'Viertelfinale' : ties === 8 ? 'Achtelfinale' : `${index + 1 + off}. Runde`;
}

/** Feste Auslosung einer Runde: gemischtes Feld; es bleiben `target` Vereine übrig (Rest Freilos). */
function drawRound(key: string, season: string, ri: number, field: string[], target: number): { pairs: [string, string][]; byes: string[] } {
  const rnd = mulberry32(hashStr(`wcd:${key}:${season}:${ri}`));
  const list = [...field].sort();
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  const m = Math.max(0, Math.min(Math.floor(list.length / 2), list.length - target));
  const pairs: [string, string][] = [];
  for (let i = 0; i < m; i++) pairs.push([list[2 * i], list[2 * i + 1]]);
  return { pairs, byes: list.slice(2 * m) };
}

export interface LeanCupTie {
  home: string; away: string; hg: number | null; ag: number | null; dec: 0 | 1 | 2; pen?: [number, number]; winner: string | null;
  /** Hin- und Rückspiel bzw. erstes Spiel + Wiederholungen, Tore in Sicht der Begegnung (Heim = home). */
  legs?: [number, number][];
  /** `legs` = Hin- und Rückspiel (Gesamtergebnis); sonst Wiederholungsspiele. */
  agg?: boolean;
}
export interface LeanCupRound {
  index: number; name: string; date: string; ties: LeanCupTie[]; byes: string[]; played: boolean;
  /** Hin- und Rückspiel in dieser Runde. */
  two?: boolean;
  /** Wiederholungsspiel bei Unentschieden. */
  replay?: boolean;
  /** Termin des Rückspiels bzw. der Wiederholung. */
  date2?: string;
  /** Gesetzte Vereine, die in dieser Runde einsteigen. */
  entrants?: string[];
}

const twoAt = (fm: LeanFmt, ri: number, total: number) => !!fm.two && total - 1 - ri <= fm.two[0] && total - 1 - ri >= fm.two[1];
const replayAt = (fm: LeanFmt, ri: number, total: number) => fm.replay != null && total - 1 - ri >= fm.replay && !twoAt(fm, ri, total);
const penOf = (key: string, season: string, ri: number, i: number, homeWins: boolean): [number, number] => {
  const h = hashStr(`wcp:${key}:${season}:${ri}:${i}`) >>> 0;
  const lose = 2 + (h % 3), win = Math.min(5, lose + 1 + ((h >>> 3) % 2));
  return homeWins ? [win, lose] : [lose, win];
};

/** Länge der Ergebnisse einer Begegnung ab Stelle `o` (null = noch nicht gespielt). */
function tieLen(r: string, o: number, two: boolean): number | null {
  if (two) return r.length >= o + 5 ? 5 : null;
  let len = 0;
  for (let k = 0; k < 4; k++) {
    if (r.length < o + len + 3) return null;
    const d = Number(r[o + len + 2]);
    len += 3;
    if (d !== 4) return len;
  }
  return len;
}

/** Alle Runden eines Pokals: gespielte mit Ergebnis, die nächste ausgeloste ohne; spätere Runden fehlen noch. */
export function leanCupRounds(key: string, season: string, c: LeanCup): LeanCupRound[] {
  const fm = parseFmt(c.f);
  const plan = planFor(c.ids.length, fm.seeds);
  const n = plan.total;
  const dates = leanCupDates(season, n);
  const seeded = plan.s ? c.ids.slice(0, plan.s) : [];
  const out: LeanCupRound[] = [];
  let field = plan.s ? c.ids.slice(plan.s) : c.ids, off = 0;
  for (let ri = 0; ri < n && (field.length > 1 || (plan.s && ri === plan.k)); ri++) {
    const entrants = plan.s && ri === plan.k ? seeded : [];
    if (entrants.length) field = [...field, ...entrants];
    const target = ri === 0 ? plan.t0 : Math.ceil(field.length / 2);
    const { pairs, byes } = drawRound(key, season, ri, field, target);
    const two = twoAt(fm, ri, n), replay = replayAt(fm, ri, n);
    // Alter Modus: alle Begegnungen der Runde mit je drei Zeichen.
    const lens: (number | null)[] = [];
    let o = off;
    for (let i = 0; i < pairs.length; i++) {
      const l = c.f === undefined ? (c.r.length >= o + 3 ? 3 : null) : tieLen(c.r, o, two);
      lens.push(l);
      if (l == null) break;
      o += l;
    }
    const played = pairs.length > 0 && lens.length === pairs.length && lens.every((l) => l != null);
    const winners: string[] = [];
    let p = off;
    const ties = pairs.map(([home, away], i): LeanCupTie => {
      if (!played) return { home, away, hg: null, ag: null, dec: 0, winner: null };
      const num = (k: number) => parseInt(c.r[p + k], 36);
      let t: LeanCupTie;
      if (two) {
        const h1 = num(0), a1 = num(1), h2 = num(2), a2 = num(3), d = Number(c.r[p + 4]);
        const hg = h1 + a2, ag = a1 + h2; // Gesamt in Sicht der Begegnung (Rückspiel beim bisherigen Gast)
        const homeWins = d === 2 ? true : d === 3 ? false : hg > ag ? true : ag > hg ? false : a2 > a1; // Gleichstand: Auswärtstore
        t = { home, away, hg, ag, dec: d >= 2 ? 2 : (d as 0 | 1), winner: homeWins ? home : away, legs: [[h1, a1], [a2, h2]], agg: true };
        if (d >= 2) t.pen = penOf(key, season, ri, i, d === 2);
        p += 5;
      } else {
        const games: [number, number][] = [];
        let d = 0, k = 0;
        do {
          const hg = num(k), ag = num(k + 1);
          d = Number(c.r[p + k + 2]);
          // Wiederholungen beim bisherigen Gast: Tore in Sicht der Begegnung drehen.
          games.push(games.length % 2 === 0 ? [hg, ag] : [ag, hg]);
          k += 3;
        } while (d === 4 && k < 12);
        const last = games[games.length - 1];
        const flip = (games.length - 1) % 2 === 1; // letztes Spiel beim Gast der Begegnung
        let homeWins = last[0] > last[1];
        if (last[0] === last[1]) homeWins = flip ? d === 3 : d === 2; // Elfmeterschießen: 2 = Gastgeber des Spiels gewinnt
        if (last[0] === last[1] && d < 2) homeWins = !flip;
        t = { home, away, hg: last[0], ag: last[1], dec: d >= 2 ? 2 : (d as 0 | 1), winner: homeWins ? home : away };
        if (d >= 2) t.pen = penOf(key, season, ri, i, homeWins);
        if (games.length > 1) t.legs = games;
        p += k;
      }
      winners.push(t.winner!);
      return t;
    });
    const second = two || replay ? plusDays(dates[ri], ri === n - 1 ? 4 : 7) : undefined;
    out.push({
      index: ri, name: roundName(pairs.length, ri, fm.off), date: dates[ri], ties, byes, played, two: two || undefined,
      replay: replay || undefined, date2: second, entrants: entrants.length ? entrants : undefined,
    });
    if (!played) break;
    off = p;
    field = [...winners, ...byes];
  }
  return out;
}

/** Sieger eines zu Ende gespielten Pokals (sonst null). */
export function leanCupWinner(key: string, season: string, c: LeanCup): string | null {
  const rounds = leanCupRounds(key, season, c);
  const last = rounds[rounds.length - 1];
  return last && last.played && last.ties.length === 1 && rounds.length === planFor(c.ids.length, parseFmt(c.f).seeds).total ? last.ties[0].winner : null;
}

// -----------------------------------------------------------------------------
// Teilnehmerfeld
// -----------------------------------------------------------------------------
/** Vereine eines Landes nach Ebene (1. Liga, 2. Ebene, tiefere Ebenen, Unterbau) für ein Pokalformat. */
function fieldOf(g: Game, c: WorldCountry, f: CupFormat, year: number): string[] {
  const has = (id: string) => !!g.euroClubs?.[id];
  const str = (id: string) => g.euroClubs?.[id]?.strength ?? 0;
  const t1 = c.lastTable?.length ? [...c.lastTable.filter((id) => c.tiers[0]?.includes(id)), ...(c.tiers[0] ?? []).filter((id) => !c.lastTable.includes(id))] : [...(c.tiers[0] ?? [])].sort((a, b) => str(b) - str(a));
  const levels: string[][] = [t1];
  if (f.tiers >= 2 && c.tiers[1]) levels.push([...c.tiers[1]].sort((a, b) => str(b) - str(a)));
  for (let k = 0; k < (c.deep?.length ?? 0) && levels.length < f.tiers; k++) levels.push([...c.deep![k].ids].sort((a, b) => str(b) - str(a)));
  if (f.amateurs && c.pool) levels.push([...c.pool].sort((a, b) => str(b) - str(a)));
  const seen = new Set<string>();
  const all = levels.flat().filter((id) => has(id) && !seen.has(id) && (seen.add(id), true));
  const ok = new Set(cupField(c.name, year, all)); // B-Teams nur nach Landesregel (engine/worldReserves.ts)
  return all.filter((id) => ok.has(id)).slice(0, Math.max(4, Math.min(CUP_FIELD_CAP, f.teams)));
}

function newCupOf(g: Game, c: WorldCountry, f: CupFormat | null, year: number): WorldLiveCup | null {
  if (!f || !f.held) return null;
  const ids = fieldOf(g, c, f, year);
  if (ids.length < 4) return null;
  // Gesetzte stehen vorne (beste der 1. Liga nach der letzten Tabelle), die übrigen sortiert.
  const plan = planFor(ids.length, f.seeds ?? undefined);
  const out = plan.s ? [...ids.slice(0, plan.s), ...ids.slice(plan.s).sort()] : [...ids].sort();
  const code = fmtCode(f, ids.length);
  return { ids: out, r: '', rd: 0, n: plan.total, f: code };
}

/** Landespokal eines Landes für die laufende Saison im Modus des Landes (null = kein Pokal). */
export function newLeanCup(g: Game, c: WorldCountry): WorldLiveCup | null {
  const year = Number(g.season.slice(0, 4));
  return newCupOf(g, c, nationalCup(c.name, year), year);
}
/** Ligapokal eines Landes (nur wo es ihn gab). */
export function newLeagueCup(g: Game, c: WorldCountry): WorldLiveCup | null {
  const year = Number(g.season.slice(0, 4));
  return newCupOf(g, c, leagueCupBase(c.name, year), year);
}

// -----------------------------------------------------------------------------
// Spielen
// -----------------------------------------------------------------------------
type Rnd = () => number;
const strOf = (g: Game, id: string) => g.euroClubs?.[id]?.strength ?? 50;
/** Entscheidung bei Gleichstand: 1 = Tor in der Verlängerung (Gastgeber `homeGoal`), 2/3 = Elfmeterschießen (Gastgeber/Gast). */
function decide(rnd: Rnd, sh: number, sa: number): { dec: number; homeGoal?: boolean } {
  const p = 1 / (1 + Math.exp(-(sh - sa) / 6));
  if (rnd() < 0.42) return { dec: 1, homeGoal: rnd() < p };
  return { dec: rnd() < 0.5 + (p - 0.5) * 0.3 ? 2 : 3 };
}

/** Die nächste Runde spielen (Ergebnisse an `r` anhängen). */
export function playCupRound(g: Game, key: string, season: string, c: WorldLiveCup): void {
  const rounds = leanCupRounds(key, season, c);
  const cur = rounds[rounds.length - 1];
  if (!cur || cur.played) { c.rd = c.n; return; }
  const rnd = mulberry32(hashStr(`wcg:${key}:${season}:${cur.index}`));
  const fm = parseFmt(c.f);
  let out = '';
  for (const t of cur.ties) {
    const sh = strOf(g, t.home), sa = strOf(g, t.away);
    if (c.f === undefined) {
      // Alter Modus: ein Spiel, Verlängerung + Elfmeterschießen.
      let [hg, ag] = worldMatchGoals(sh, sa, rnd);
      let dec = 0;
      if (hg === ag) { const x = decide(rnd, sh, sa); dec = x.dec; if (x.dec === 1) { if (x.homeGoal) hg++; else ag++; } }
      out += G36(hg) + G36(ag) + String(dec);
      continue;
    }
    if (cur.two) {
      const [h1, a1] = worldMatchGoals(sh, sa, rnd);
      let [h2, a2] = worldMatchGoals(sa, sh, rnd); // Rückspiel beim bisherigen Gast
      let dec = 0;
      const homeTot = h1 + a2, awayTot = a1 + h2;
      if (homeTot === awayTot && a2 === a1) {
        const x = decide(rnd, sa, sh);
        if (x.dec === 1) { dec = 1; if (x.homeGoal) h2++; else a2++; } else dec = x.dec === 2 ? 3 : 2; // 2/3 in Sicht der Begegnung
      }
      out += G36(h1) + G36(a1) + G36(h2) + G36(a2) + String(dec);
      continue;
    }
    // Ein Spiel, ggf. Wiederholungen beim bisherigen Gast (bis zur Entscheidung: höchstens zwei).
    const maxGames = cur.replay ? (fm.repeat ? 3 : 2) : 1;
    for (let gi = 0; gi < maxGames; gi++) {
      const flip = gi % 2 === 1;
      const [xh, xa] = flip ? [sa, sh] : [sh, sa];
      let [hg, ag] = worldMatchGoals(xh, xa, rnd);
      if (hg !== ag) { out += G36(hg) + G36(ag) + '0'; break; }
      if (gi < maxGames - 1) { out += G36(hg) + G36(ag) + '4'; continue; }
      const x = decide(rnd, xh, xa);
      if (x.dec === 1) { if (x.homeGoal) hg++; else ag++; }
      out += G36(hg) + G36(ag) + String(x.dec);
    }
  }
  c.r += out;
  c.rd = cur.index + 1;
  if (cur.ties.length === 1 && cur.index === c.n - 1) c.rd = c.n;
}

/** Täglich: fällige Pokalrunden aller Länder spielen (holt nach dem Laden nach). */
export function worldCupsDaily(g: Game, season: string, cups: Record<string, WorldLiveCup>, today: string): void {
  for (const [key, c] of Object.entries(cups)) {
    if (c.rd >= c.n) continue;
    const dates = leanCupDates(season, c.n);
    let guard = 0;
    while (c.rd < c.n && dates[c.rd] <= today && guard++ < 12) playCupRound(g, key, season, c);
  }
}

/** Saisonende: alle Pokale zu Ende spielen; Sieger je Land und die Pokale für die Historie. */
export function finishWorldCups(g: Game, season: string, cups: Record<string, WorldLiveCup>): { winners: Record<string, string>; cups: Record<string, LeanCup> } {
  const winners: Record<string, string> = {}, keep: Record<string, LeanCup> = {};
  for (const [key, c] of Object.entries(cups)) {
    let guard = 0;
    while (c.rd < c.n && guard++ < 12) playCupRound(g, key, season, c);
    const w = leanCupWinner(key, season, c);
    if (w) { winners[key] = w; keep[key] = c.f !== undefined ? { ids: c.ids, r: c.r, f: c.f } : { ids: c.ids, r: c.r }; }
  }
  return { winners, cups: keep };
}
