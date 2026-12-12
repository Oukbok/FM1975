// =============================================================================
// ERFOLGE (Prüfung) – liest nur den Spielstand, schreibt nichts hinein.
// -----------------------------------------------------------------------------
// Grundlage sind die Amtszeiten des Menschen (game/careerState.ts `stints`), die
// Titel/Platzierungen der Vereine (game/clubRecords.ts), der laufende Spielplan,
// Pokal-/Europapokalsieger der laufenden Saison, die Nationaltrainer-Bilanz und
// die Generationen (game/legacy/generations.ts). Gezählt wird nur, was in einer
// Amtszeit des Menschen geschah – Titel des Vereins vor dir zählen nicht.
// Aufruf aus der Oberfläche (ui/achievements.ts), nie aus dem Tagesablauf.
// =============================================================================
import { seasonStartYear } from '../../data/timeline';
import { isChampionResult } from '../../data/continentalCups';
import { seasonsOf, titlesOf, type TitleKind } from '../clubRecords';
import type { Game } from '../state';
import { ACHIEVEMENTS } from './list';
import { personOf } from '../person';

interface Tenure { clubId: string; from: string; to: string; tier: number }

const MAJOR: TitleKind[] = ['meister', 'ddr', 'pokal', 'ec', 'cwc', 'uefa', 'weltpokal', 'klubwm'];
const YOUTH: TitleKind[] = ['jugendA', 'jugendB', 'jugendPokal', 'jugendDdr', 'uyl'];

/** Amtszeiten bei Vereinen (alte Stände ohne Karriere: eine Amtszeit ab Spielstart). */
function tenures(g: Game): Tenure[] {
  const today = g.calendar.currentDate;
  const st = personOf(g).career?.stints;
  if (st?.length) return st.map((s) => ({ clubId: s.clubId, from: s.from, to: s.to ?? today, tier: s.tier }));
  return g.managedClubId ? [{ clubId: g.managedClubId, from: `${g.startYear ?? 1975}-07-01`, to: today, tier: 1 }] : [];
}

/** Saison (z. B. „1979/80“) fällt in die Amtszeit. */
const inTenure = (season: string, t: Tenure) => {
  const y = seasonStartYear(season);
  return `${y + 1}-06-30` >= t.from && `${y}-07-01` <= t.to;
};

/** Titel des Menschen: Saison → Arten (aus den Vereinsbüchern + Sieger der laufenden Saison). */
function myTitles(g: Game, ts: Tenure[]): Map<string, Set<TitleKind>> {
  const out = new Map<string, Set<TitleKind>>();
  const add = (season: string, k: TitleKind) => { let s = out.get(season); if (!s) out.set(season, (s = new Set())); s.add(k); };
  for (const t of ts) for (const x of titlesOf(g, t.clubId)) if (inTenure(x.season, t)) add(x.season, x.kind);
  const me = g.managedClubId;
  if (me && g.clubs[me]) {
    if (g.cup?.winnerClubId === me) add(g.season, 'pokal');
    const eu = g.euroCups;
    if (eu?.ec?.winnerClubId === me) add(g.season, 'ec');
    if (eu?.cwc?.winnerClubId === me) add(g.season, 'cwc');
    if (eu?.uefa?.winnerClubId === me) add(g.season, 'uefa');
  }
  return out;
}

/** Ligaspiele des eigenen Vereins in der laufenden Saison (nach Datum). */
function ownLeagueResults(g: Game): { my: number; ot: number }[] {
  const me = g.managedClubId;
  if (!me) return [];
  return g.fixtures
    .filter((m) => m.status === 'finished' && m.result && (m.homeClubId === me || m.awayClubId === me))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((m) => (m.homeClubId === me ? { my: m.result!.homeGoals, ot: m.result!.awayGoals } : { my: m.result!.awayGoals, ot: m.result!.homeGoals }));
}

export interface AchievementScan {
  /** Erreichte Erfolge (Steam-Schlüssel). */
  earned: Set<string>;
  /** Stand der Zähl-Erfolge (Schlüssel → Wert). */
  progress: Record<string, number>;
}

/** Alle im Spielstand erreichten Erfolge und der Stand der Zähl-Erfolge. */
export function scanAchievements(g: Game): AchievementScan {
  const earned = new Set<string>();
  const progress: Record<string, number> = {};
  const hit = (api: string, cond: unknown) => { if (cond) earned.add(api); };
  if (!g?.calendar?.currentDate) return { earned, progress };

  const ts = tenures(g);
  const titles = myTitles(g, ts);
  const has = (k: TitleKind) => [...titles.values()].some((s) => s.has(k));
  const league = (s: Set<TitleKind>) => s.has('meister') || s.has('ddr');

  // --- Spiele der laufenden Saison ------------------------------------------
  const res = ownLeagueResults(g);
  let run = 0, best = 0;
  for (const r of res) { run = r.my >= r.ot ? run + 1 : 0; best = Math.max(best, run); }
  const pastWins = (personOf(g).career?.stints ?? []).some((s) => (s.rec?.w ?? 0) > 0);
  hit('ACH_FIRST_WIN', pastWins || res.some((r) => r.my > r.ot));
  hit('ACH_BIG_WIN', res.some((r) => r.my - r.ot >= 5));
  hit('ACH_UNBEATEN_15', best >= 15);

  // --- Saisons ---------------------------------------------------------------
  const careerSeasons = (personOf(g).career?.stints ?? []).reduce((n, s) => n + s.seasons.length, 0);
  const played = Math.max(0, seasonStartYear(g.season) - (g.startYear ?? 1975));
  const seasons = Math.max(careerSeasons, played);
  hit('ACH_FIRST_SEASON', seasons >= 1);
  progress.ACH_SEASONS_10 = seasons; hit('ACH_SEASONS_10', seasons >= 10);
  progress.ACH_SEASONS_25 = seasons; hit('ACH_SEASONS_25', seasons >= 25);
  progress.ACH_SEASONS_50 = played; hit('ACH_SEASONS_50', played >= 50);
  const cur = personOf(g).career?.stints?.length ? personOf(g).career.stints[personOf(g).career.stints.length - 1] : null;
  const atClub = cur && cur.clubId === g.managedClubId ? cur.seasons.length : personOf(g).career?.stints?.length ? 0 : played;
  progress.ACH_ONE_CLUB = atClub; hit('ACH_ONE_CLUB', atClub >= 15);

  // --- Aufstieg ----------------------------------------------------------------
  let promoted = (personOf(g).career?.stints ?? []).some((s) => s.seasons.some((x) => x.titles?.includes('Aufstieg')));
  for (const t of ts) {
    const list = seasonsOf(g, t.clubId);
    for (let i = 1; i < list.length && !promoted; i++) {
      const a = list[i - 1], b = list[i];
      if (!inTenure(a.season, t) || !inTenure(b.season, t)) continue;
      if ((a.tier >= 100) !== (b.tier >= 100)) continue; // Wechsel Ost ↔ West ist kein Aufstieg
      if (b.tier < a.tier && seasonStartYear(b.season) === seasonStartYear(a.season) + 1) promoted = true;
    }
  }
  hit('ACH_PROMOTION', promoted);

  // --- Titel ---------------------------------------------------------------------
  hit('ACH_LEAGUE_TITLE', has('meister') || has('ddr'));
  hit('ACH_CUP_WIN', has('pokal'));
  hit('ACH_DOUBLE', [...titles.values()].some((s) => league(s) && s.has('pokal')));
  hit('ACH_TREBLE', [...titles.values()].some((s) => league(s) && s.has('pokal') && s.has('ec')));
  hit('ACH_EURO_TITLE', has('ec') || has('cwc') || has('uefa'));
  hit('ACH_EC_TITLE', has('ec'));
  hit('ACH_WORLD_CLUB', has('weltpokal') || has('klubwm'));
  hit('ACH_INDOOR', has('halle'));
  hit('ACH_YOUTH_TITLE', YOUTH.some(has));
  const leagueYears = [...titles.entries()].filter(([, s]) => league(s)).map(([season]) => seasonStartYear(season)).sort((a, b) => a - b);
  hit('ACH_THREE_IN_ROW', leagueYears.some((y, i) => leagueYears[i + 2] === y + 2 && leagueYears[i + 1] === y + 1));
  hit('ACH_FROM_BELOW', ts.some((t) => t.tier >= 2 && t.tier < 100 && titlesOf(g, t.clubId).some((x) => (x.kind === 'meister') && inTenure(x.season, t))));
  const major = [...titles.values()].reduce((n, s) => n + MAJOR.filter((k) => s.has(k)).length, 0);
  progress.ACH_TITLES_10 = major; hit('ACH_TITLES_10', major >= 10);

  // --- Nationalmannschaft, Generationen ----------------------------------------
  const nj = personOf(g).nationalJob;
  hit('ACH_NATIONAL_COACH', !!nj);
  const won = (nj?.history ?? []).filter((h) => h.what === 'tourn' && isChampionResult(h.result));
  hit('ACH_NATIONAL_TITLE', won.length > 0);
  hit('ACH_WORLD_CUP', won.some((h) => h.key.startsWith('WM ')));
  const gens = (g as Game & { humans?: Record<string, { legacy?: { gens?: unknown[] } }> }).humans;
  hit('ACH_GENERATION', Object.values(gens ?? {}).some((h) => (h.legacy?.gens?.length ?? 0) > 0));

  // --- Zeitreise ---------------------------------------------------------------
  const start = g.startYear ?? 1975;
  const now = seasonStartYear(g.season);
  hit('ACH_MILLENNIUM', start < 2000 && now >= 2000);
  hit('ACH_PRESENT_DAY', start <= 1975 && now >= 2025);
  hit('ACH_REUNIFICATION', start < 1991 && now >= 1991 && (!!g.ddrHome || startedInEast(g)));

  return { earned, progress };
}

/** Erste Amtszeit bei einem Verein des Ostens (Ebene ≥ 100 im Vereinsbuch in der ersten Saison). */
function startedInEast(g: Game): boolean {
  const first = personOf(g).career?.stints?.[0];
  if (!first) return false;
  const y = Number(first.from.slice(0, 4)) - (Number(first.from.slice(5, 7)) >= 7 ? 0 : 1);
  const s = seasonsOf(g, first.clubId).find((x) => seasonStartYear(x.season) === y);
  return !!s && s.tier >= 100;
}

/** Nur zur Kontrolle: alle bekannten Schlüssel (Tests). */
export const ACHIEVEMENT_KEYS = ACHIEVEMENTS.map((a) => a.api);
