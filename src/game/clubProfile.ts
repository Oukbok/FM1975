import { euroCompLabel } from '../data/euroFormats';
import { shownPlayer } from './knowledge';
import { seasonStartYear } from '../data/timeline';
import { ctClub } from '../data/world/continents';
import { historicClubInfo, historicClubName } from '../data/history/historicClubs';

import { isLeagueClub, lastRevenue } from '../engine/clubEconomy';
import { divisionTitle, simDisplayName } from '../engine/leagues';
import { leagueName } from '../data/leagueNames';
import { COUNTRY_BY_KEY } from '../data/world/countries';
import { estimateRange } from '../engine/transferMarket';
import { Club, LeagueTable, Match, Player, POSITION_GROUPS } from '../types';
import { clubStrengthFor } from './season';
import { Game } from './state';
import { countryName, worldClubInfo, worldSquadPreview } from './worldPool';
import type { SeasonPlacement } from './clubRecords';
import { foreignLive, foreignReputation, foreignSeasons, type ForeignLive } from './foreignClub';
import { bestEleven, squadMoney, type ElevenEstimate, type MoneySpan } from './knownMoney';

// =============================================================================
// TABELLE
// =============================================================================
// Optik-/Namens-Sicht eines Vereins – funktioniert für volle Vereine (g.clubs)
// wie für aggregierte Sim-Vereine (g.simClubs). Für ClubCrest ausreichend.
export function clubView(g: Game, id: string, year?: number): { id: string; name: string; shortName: string; city: string; colors: { primary: string; secondary: string }; customCrest?: string } {
  const c = g.clubs[id];
  // id + city + customCrest mitgeben, damit <ClubCrest> das spielweite Wappen-
  // Override zuverlässig auflösen kann (sonst zeigt die Tabelle das Standardwappen).
  if (c) return { id: c.id, name: c.name, shortName: c.shortName, city: c.city, colors: c.colors, customCrest: c.customCrest };
  const s = g.simClubs[id];
  // Zeit-korrekter Name (z. B. „Karl-Marx-Stadt" vor 1990, sonst „Chemnitz").
  if (s) return { id: s.id, name: year != null ? simDisplayName(s, year) : s.name, shortName: s.shortName, city: s.city, colors: s.colors };
  // Auslandsvereine der Hintergrund-Welt (Europapokal, Weltdaten).
  const e = g.euroClubs?.[id];
  if (e) return { id, name: e.name, shortName: e.shortName, city: e.city, colors: e.colors };
  // Vereine anderer Kontinente (data/world/continents/, nur Weltpokal/Klub-WM).
  const ct = ctClub(id);
  if (ct) return { id, name: ct.club.name, shortName: ct.club.short, city: ct.club.city, colors: { primary: ct.club.colors[0], secondary: ct.club.colors[1] } };
  // Historische Vereine, die der Spielstand nicht (mehr) kennt (data/history/historicClubs.ts).
  const h = historicClubInfo(id);
  if (h) return { id, name: historicClubName(id, year) ?? h.name, shortName: h.shortName, city: h.city, colors: h.colors };
  return { id, name: id, shortName: id.slice(0, 3).toUpperCase(), city: '', colors: { primary: '#444', secondary: '#fff' } };
}

/** Hat der Verein ein Profil? Jeder Verein der Spielwelt (Wunsch Pascal): voll, simuliert, Ausland. */
export function hasClubProfile(g: Game, id: string | null | undefined): boolean {
  return !!id && (!!g.clubs[id] || !!g.simClubs[id] || !!g.euroClubs?.[id] || !!worldClubInfo(g, id));
}

const COMP_DE: Record<string, string> = { ec: 'Landesmeister', cwc: 'Pokalsieger', uefa: 'Europa-Pokal', cl: 'Meisterliga', el: 'Kontinental-Liga', ecl: 'Europa-Trophäe' };

/** Angaben zu Auslandsvereinen (Hintergrund-Welt): Land, Titel, Abschlussplätze, Europapokal. */
export interface ForeignInfo {
  country: string;
  /** Länderschlüssel (data/countryFlags.ts) für die Flagge. */
  countryKey: string;
  titles: number;
  cups: number;
  champion: boolean;
  lastPos?: number;
  euro: string[];
  seasons: SeasonPlacement[];
}

function foreignInfo(g: Game, id: string): ForeignInfo | undefined {
  const info = worldClubInfo(g, id);
  const key = info?.country ?? g.euroClubs?.[id]?.country;
  if (!key || key === 'Deutschland') return undefined;
  const w = g.world?.countries?.[key];
  const name = countryName(key);
  // Komplette Historie (engine/worldPlaces.ts); Rückfall: Abschlusstabellen der letzten Saisons.
  let seasons: SeasonPlacement[] = foreignSeasons(g, id, key);
  if (!seasons.length) {
    for (const h of g.world?.history ?? []) {
      const t = h.tables?.[key];
      const pos = t ? t.indexOf(id) + 1 : 0;
      if (pos > 0) seasons.push({ season: h.season, tier: 1, pos, size: t!.length, league: `${leagueName(COUNTRY_BY_KEY[key]?.cc, 1)} ${name}` });
    }
  }
  const cups = (g.world?.history ?? []).filter((h) => h.cupWinners?.[key] === id).length;
  const last = w?.lastTable?.indexOf(id) ?? -1;
  return {
    country: name, countryKey: key, titles: w?.titles?.[id] ?? 0, cups, champion: w?.lastChampion === id,
    lastPos: last >= 0 ? last + 1 : undefined,
    euro: Object.entries(g.world?.participants ?? {}).filter(([, ids]) => (ids as string[]).includes(id)).map(([k]) => COMP_DE[k] ?? k),
    seasons,
  };
}

// Zonen-Markierung je Ebene: 1. Liga = Meister/Europa/Abstieg; 2. Liga =
// Direktaufstieg (Platz 1) + Playoff (Platz 2).
export function divisionZone(pos: number, tier: number, rowCount: number): string {
  if (tier === 1) {
    if (pos <= 1) return 'zone-cl';
    if (pos <= 4) return 'zone-eu';
    if (pos >= rowCount - 2) return 'zone-rel';
    return '';
  }
  if (tier === 2) {
    if (pos <= 1) return 'zone-cl';
    if (pos === 2) return 'zone-eu';
    return '';
  }
  return '';
}

// =============================================================================
// VEREINSPROFIL (Anzeigedaten für components/ClubModal.tsx)
// =============================================================================
/** Ein Spiel dieses Vereins (Ergebnis oder kommende Begegnung), aus Vereinssicht. */
export interface ClubMatchLine {
  date: string;
  oppId: string;
  opponent: string;
  homeAway: 'H' | 'A';
  /** Wettbewerb kurz: „Liga“, „Pokal“ oder Europapokal-Name. */
  comp: string;
  /** Ergebnis aus Vereinssicht (z. B. „2:1“), null wenn noch nicht gespielt. */
  score: string | null;
  result?: 'W' | 'D' | 'L';
  upcoming: boolean;
}

export type UnitKey = 'GK' | 'DEF' | 'MID' | 'ATT';
export const UNIT_DE: Record<UnitKey, string> = { GK: 'Torwart', DEF: 'Abwehr', MID: 'Mittelfeld', ATT: 'Angriff' };
/** Stammkräfte je Mannschaftsteil für die Kurzbewertung (Ø der besten n). */
const UNIT_N: Record<UnitKey, number> = { GK: 1, DEF: 4, MID: 4, ATT: 2 };

export interface ClubProfileData {
  clubId: string;
  name: string;
  shortName: string;
  colors: { primary: string; secondary: string };
  /** Objekt für <ClubCrest> (voller Verein oder Sim-Sicht). */
  crestClub: Club;
  city: string;
  founded?: number;
  reputation?: number;
  /** Ø Stärke der stärksten Elf (fremde nach Schätzung) bzw. Sim-Stärke ohne Kader. */
  strength: number;
  /** Stärkste Elf: Ø, wie viele kaum bekannt, Hinweis „geschätzt“ (null = kein Kader). */
  eleven: ElevenEstimate | null;
  divisionLabel?: string;
  tier?: number;
  tablePosition?: number;
  tableSize?: number;
  points?: number;
  /** Gespielte Ligaspiele der laufenden Saison. */
  played?: number;
  goals?: string;
  form?: ('W' | 'D' | 'L')[];
  isPlayerClub: boolean;
  /** Voller Vereinsdatensatz (nur bei Nicht-Sim-Vereinen). */
  fullClub?: Club;
  /** Kader, absteigend nach Stärke (leer bei reinen Sim-Vereinen). */
  squad: Player[];
  lastMatches: ClubMatchLine[];
  nextMatches: ClubMatchLine[];
  /** Nächstes bzw. letztes Spiel gegen deinen Verein (aus Sicht DIESES Vereins). */
  vsOwnNext?: ClubMatchLine;
  vsOwnLast?: ClubMatchLine;
  /** Stärke je Mannschaftsteil: dieser Verein vs. dein Verein (leer bei Sim-Vereinen). */
  units: { key: UnitKey; label: string; theirs: number; ours: number; n: number }[];
  /** Auslandsverein: Land, Titel, Platzierungen (Hintergrund-Welt). */
  foreign?: ForeignInfo;
  /** Tabelle der laufenden Auslandsliga (Box „Tabelle“ statt Trainer). */
  leagueRows?: ForeignLive['rows'];
  /** Kader aus dem Weltpool (schlanke Spieler, erst bei Verhandlung gespeichert). */
  worldSquad?: boolean;
  /** Außensicht der Finanzen (nur volle Vereine). */
  finance?: {
    /** Umsatzklasse in der eigenen Liga (1 = umsatzstärkstes Viertel … 4). */
    revenueClass: 1 | 2 | 3 | 4;
    revenueRank: number;
    revenueOf: number;
    /** Umsatz der Vorsaison (nominal, gerundet – „Zahlen aus der Presse“). */
    revenue: number;
    /** Geschätztes Transferbudget (1975-Basis, Spanne). */
    budget: [number, number];
    /** Kaderwert / Gehälter pro Woche (1975-Basis) – fremde Spieler als Spanne (game/knownMoney.ts). */
    squadValue: MoneySpan;
    wages: MoneySpan;
  };
}

function findRow(g: Game, clubId: string) {
  const pd = g.leagues.playerDivision;
  const rowIn = (t: LeagueTable) => t.rows.find((r) => r.clubId === clubId);
  const own = rowIn(g.table);
  if (own) return { row: own, label: divisionTitle(pd), tier: pd.tier, size: g.table.rows.length };
  for (const d of g.leagues.otherDivisions) {
    const r = rowIn(d.table);
    if (r) return { row: r, label: d.id.startsWith('ddr-') || d.tier >= 200 ? d.name : divisionTitle(d), tier: d.tier >= 200 ? (d.tier % 100) || 1 : d.tier, size: d.table.rows.length };
  }
  return null;
}

/** Ø der besten n Spieler je Mannschaftsteil. */
export function unitStrength(squad: Player[], key: UnitKey): number {
  const xs = squad.filter((p) => POSITION_GROUPS[p.naturalPosition] === key).map((p) => p.overall).sort((a, b) => b - a).slice(0, UNIT_N[key]);
  return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0;
}

// Fremde Kader nur als Schätzung (game/knowledge.ts `shownPlayer`: Stärke/Attribute = Mitte der Spanne),
// auch für Reihenfolge und Mannschaftsteile – wahre Werte fremder Spieler sickern nicht durch.
const squadOfClub = (g: Game, c?: Club): Player[] =>
  c ? c.playerIds.map((id) => g.players[id]).filter(Boolean).map((p) => shownPlayer(g, p)).sort((a, b) => b.overall - a.overall) : [];

/** Alle Spiele eines Vereins der laufenden Saison (Liga + Landespokal + Europapokal). */
function matchLines(g: Game, clubId: string, year: number): ClubMatchLine[] {
  const lines: ClubMatchLine[] = [];
  const seen = new Set<string>();
  const nameOf = (id: string) => clubView(g, id, year).name !== id ? clubView(g, id, year).name : (g.euroClubs?.[id]?.name ?? id);
  const push = (date: string, homeId: string, awayId: string, hg: number | null, ag: number | null, comp: string) => {
    const home = homeId === clubId;
    const oppId = home ? awayId : homeId;
    const played = hg != null && ag != null;
    const gf = home ? hg : ag; const ga = home ? ag : hg;
    lines.push({
      date, oppId, opponent: nameOf(oppId), homeAway: home ? 'H' : 'A', comp,
      score: played ? `${gf}:${ga}` : null,
      result: played ? (gf! > ga! ? 'W' : gf! < ga! ? 'L' : 'D') : undefined,
      upcoming: !played,
    });
  };
  const league: Match[] = [...g.fixtures];
  for (const d of g.leagues.otherDivisions) league.push(...d.fixtures);
  for (const m of league) {
    if ((m.homeClubId !== clubId && m.awayClubId !== clubId) || seen.has(m.id)) continue;
    seen.add(m.id);
    const done = m.status === 'finished' && !!m.result;
    push(m.date, m.homeClubId, m.awayClubId, done ? m.result!.homeGoals : null, done ? m.result!.awayGoals : null, 'Liga');
  }
  const cups: [string, typeof g.cup | null | undefined][] = [
    ['Pokal', g.cup], [euroCompLabel('ec'), g.euroCups?.ec], [euroCompLabel('cwc'), g.euroCups?.cwc], [euroCompLabel('uefa'), g.euroCups?.uefa],
  ];
  for (const [comp, cup] of cups) {
    for (const rd of cup?.rounds ?? []) {
      // Gruppen/Ligaphase (Europapokal 2.0) – auch vor `drawn` der K.-o.-Runde vorhanden.
      for (const gr of rd.groups ?? []) for (const m of gr.matches) {
        if (m.home !== clubId && m.away !== clubId) continue;
        push(m.date, m.home, m.away, m.hg, m.ag, comp);
      }
      if (!rd.drawn) continue;
      for (const t of rd.ties) {
        if (t.homeClubId !== clubId && t.awayClubId !== clubId) continue;
        // Hin- und Rückspiel (Europapokal 2.0) als eigene Spiele, sonst die Begegnung selbst.
        if (t.legs?.length) for (const l of t.legs) push(l.date, l.home, l.away, l.played ? l.homeGoals : null, l.played ? l.awayGoals : null, comp);
        else push(t.date, t.homeClubId, t.awayClubId, t.played ? t.homeGoals : null, t.played ? t.awayGoals : null, comp);
      }
    }
  }
  return lines;
}

// Auslandsvereine mit vollem Kader (Europapokal-/Weltpokal-Gegner, `w_…`/`euroClubs`) bleiben Auslandsvereine:
// Land, Liga und Tabellenplatz aus der Welt, nicht aus der Heimat (Wunsch Pascal).
function foreignOf(g: Game, clubId: string, inHomeTable: boolean): ForeignInfo | undefined {
  const full = g.clubs[clubId];
  const foreignFull = !!full && (clubId.startsWith('w_') || !!g.euroClubs?.[clubId]) && !inHomeTable;
  return full && !foreignFull ? undefined : foreignInfo(g, clubId);
}

/** Laufende Auslandsliga (game/worldLeagues.ts) als Spielzeilen. */
function foreignLines(g: Game, clubId: string, year: number, live: ForeignLive | null): ClubMatchLine[] {
  return (live?.games ?? []).map((x) => {
    const home = x.home === clubId, oppId = home ? x.away : x.home;
    const done = x.hg != null && x.ag != null;
    const gf = home ? x.hg : x.ag, ga = home ? x.ag : x.hg;
    return {
      date: x.date, oppId, opponent: clubView(g, oppId, year).name, homeAway: home ? 'H' : 'A', comp: 'Liga',
      score: done ? `${gf}:${ga}` : null, result: done ? (gf! > ga! ? 'W' : gf! < ga! ? 'L' : 'D') : undefined, upcoming: !done,
    } as ClubMatchLine;
  });
}

/** Form = letzte n Ergebnisse aus allen Wettbewerben (Liga, Landespokal, Europapokal, Auslandsliga),
 *  älteste zuerst. Gemeinsame Quelle für Vereinsprofil, Zentrale und „Nächstes Spiel“. */
function formFromLines(lines: ClubMatchLine[], n = 5): ('W' | 'D' | 'L')[] {
  return lines.filter((m) => !m.upcoming && m.result).sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, n).map((m) => m.result!).reverse();
}

export function recentForm(g: Game, clubId: string, n = 5): ('W' | 'D' | 'L')[] {
  const year = seasonStartYear(g.season);
  const lines = matchLines(g, clubId, year);
  const fi = foreignOf(g, clubId, !!findRow(g, clubId));
  if (fi) lines.push(...foreignLines(g, clubId, year, foreignLive(g, clubId, fi.countryKey)));
  return formFromLines(lines, n);
}

// Baut die vollständigen Anzeigedaten eines Vereins für das Vereinsprofil.
// Funktioniert für volle Vereine (mit Kader/Stadion) und reine Sim-Vereine.
export function buildClubProfile(g: Game, clubId: string): ClubProfileData {
  const year = seasonStartYear(g.season);
  const view = clubView(g, clubId, year);
  const full = g.clubs[clubId];
  const sim = g.simClubs[clubId];
  const found = findRow(g, clubId);
  const row = found?.row;
  const worldSq = full ? [] : worldSquadPreview(g, clubId).map((p) => shownPlayer(g, p)).sort((a, b) => b.overall - a.overall);
  const squad = full ? squadOfClub(g, full) : worldSq;
  const info = full ? undefined : worldClubInfo(g, clubId);
  const foreign = foreignOf(g, clubId, !!found);
  const mine = squadOfClub(g, g.clubs[g.managedClubId]);
  // Wunsch Pascal: Ø der stärksten Elf (nicht aller Spieler), fremde nach Schätzung.
  const eleven = squad.length ? bestEleven(g, squad) : null;

  const lines = matchLines(g, clubId, year);
  // Auslandsverein: laufende Liga Spieltag für Spieltag (game/worldLeagues.ts) wie die deutschen Ligen.
  const live: ForeignLive | null = foreign ? foreignLive(g, clubId, foreign.countryKey) : null;
  lines.push(...foreignLines(g, clubId, year, live));
  const finished = lines.filter((m) => !m.upcoming).sort((a, b) => b.date.localeCompare(a.date));
  const upcoming = lines.filter((m) => m.upcoming).sort((a, b) => a.date.localeCompare(b.date));
  const vsOwn = (m: ClubMatchLine) => m.oppId === g.managedClubId;

  const units = squad.length ? (['GK', 'DEF', 'MID', 'ATT'] as UnitKey[]).map((key) => ({
    key, label: UNIT_DE[key], theirs: unitStrength(squad, key), ours: unitStrength(mine, key),
    n: squad.filter((p) => POSITION_GROUPS[p.naturalPosition] === key).length,
  })) : [];

  let finance: ClubProfileData['finance'];
  if (full) {
    // Umsatzrang innerhalb der eigenen Liga (nur volle Vereine haben Finanzen).
    const inLeague = g.table.rows.some((r) => r.clubId === clubId);
    const peers = inLeague ? g.table.rows.map((r) => g.clubs[r.clubId]).filter((c) => c && isLeagueClub(c)) : [full];
    const revs = peers.map((c) => ({ id: c.id, rev: lastRevenue(c, year) })).sort((a, b) => b.rev - a.rev);
    const rank = Math.max(1, revs.findIndex((r) => r.id === clubId) + 1);
    const q = revs.length ? rank / revs.length : 0.5;
    const rev = lastRevenue(full, year);
    const mag = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, rev))) - 1));
    finance = {
      revenueClass: q <= 0.25 ? 1 : q <= 0.5 ? 2 : q <= 0.75 ? 3 : 4,
      revenueRank: rank, revenueOf: revs.length,
      revenue: Math.round(rev / mag) * mag,
      budget: estimateRange(Math.max(0, full.finances.transferBudget), 0.25, `${clubId}:${g.season}`),
      ...(() => { const m = squadMoney(g, squad); return { squadValue: m.value, wages: m.wages }; })(),
    };
  }

  return {
    clubId,
    name: view.name,
    shortName: view.shortName,
    colors: view.colors,
    crestClub: (full ?? view) as Club,
    city: full?.city ?? sim?.city ?? info?.city ?? g.euroClubs?.[clubId]?.city ?? '',
    founded: full?.founded,
    reputation: full?.reputation ?? (foreign ? foreignReputation(g, clubId) : undefined),
    strength: eleven ? eleven.avg : full || sim ? clubStrengthFor(g, clubId) : Math.round(info?.strength ?? g.euroClubs?.[clubId]?.strength ?? 50),
    eleven,
    divisionLabel: found?.label ?? live?.label ?? (foreign && info?.level ? `${leagueName(COUNTRY_BY_KEY[foreign.countryKey]?.cc, info.level)} ${foreign.country}` : foreign ? foreign.country : undefined),
    tier: found?.tier ?? live?.tier ?? sim?.tier ?? info?.level,
    tablePosition: row?.position ?? live?.pos,
    tableSize: found?.size ?? live?.size,
    points: row?.points ?? live?.points,
    played: row?.played ?? live?.played,
    goals: row ? `${row.goalsFor}:${row.goalsAgainst}` : live?.goals,
    form: formFromLines(lines),
    isPlayerClub: clubId === g.managedClubId,
    fullClub: full,
    squad,
    lastMatches: finished.slice(0, 8),
    nextMatches: upcoming.slice(0, 8),
    vsOwnNext: upcoming.find(vsOwn),
    vsOwnLast: finished.find(vsOwn),
    units,
    finance,
    foreign,
    leagueRows: live?.rows,
    worldSquad: worldSq.length > 0,
  };
}
