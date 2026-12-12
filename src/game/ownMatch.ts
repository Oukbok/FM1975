// =============================================================================
// Eigenes Spiel des Tages: erkennen, vorbereiten (Schnellsimulation oder
// Textmodus) und das Ergebnis für den regulären Spieltagsablauf hinterlegen.
// Der Spieltag (Liga/Pokal/Europapokal) verbucht danach alles wie gewohnt.
// =============================================================================
import { prepBonusOf } from './oppReport';
import { mgrAfterOwnMatch } from './managerSkills/apply';
import { CalendarEngine } from '../engine/calendar';
import { createMatchSim, hasPreparedMatch, registerPreparedMatch, type MatchSim } from '../engine/match';
import { finishMatch } from '../engine/match/finish';
import type { XpComp } from '../engine/experience';
import type { MatchOutcome, Side } from '../engine/match/types';

import { buildEuroClubFull } from '../data/generate';
import { attachHead } from './worldCoaches';
import type { CupState, CupTie, Match } from '../types';
import type { Game } from './state';
import type { KoRule } from '../engine/match/sim';
import type { EuroCompId } from '../data/europe';
import { withEuroSink } from '../engine/compStats';
import { euroCompName, euroCompLabel } from '../data/euroFormats';
import { isV2, cupStartYear } from './euroSetup';
import { legKoRule } from './euroFlow';
import { cupKoRule } from './cupReplay';
import { forecastWeather } from './matchWeather';
import { findSuperCupMatch, ownSuperCupDue, ROUND_DE } from './superCupGame';
import { isIcMatchId, ownIcDue } from './intercontinental';
import { isRelMatchId, ownRelDue } from './relegationHome';
import { ensureIcClub } from './intercontinentalPlay';
import { isContinentalId } from '../data/world/continents';
import { icVenuePlace } from '../data/world/continents/intercontinental';
import { recordTicker, runNarrated } from './matchTicker';
import type { Line } from '../data/ticker/narrator';
import { canGuest, ensureGuestClub } from './worldSquad';
import { settleConference } from './conference';
import { afterOwnMatch } from './pressConf/apply';

export interface OwnMatchInfo {
  kind: 'liga' | 'pokal' | 'euro';
  homeId: string;
  awayId: string;
  date: string;
  competition: 'Liga' | 'Pokal' | 'Europapokal';
  knockout: boolean;
  /** Anzeige, z. B. „Liga · 12. Spieltag“. */
  label: string;
  /** ID des späteren Match-Objekts (Spielbericht). */
  matchId: string;
  /** Seite des eigenen Vereins. */
  side: Side;
  /** K.-o.-Regel im Detail (Rückspiel mit Gesamtstand, Wiederholungsspiel). */
  ko?: KoRule;
  /** Europapokal: Wettbewerb (Statistik je Wettbewerb). */
  euroComp?: EuroCompId;
  /** Rückspiel: Ergebnis des Hinspiels (Heim/Gast des Hinspiels) und ob Auswärtstore zählen. */
  firstLeg?: { home: string; away: string; hg: number; ag: number; awayGoals: boolean };
  /** Gruppen-/Ligaspiel bzw. Hinspiel (kein K.-o.-Ende). */
  stageNote?: string;
  /** Neutraler Spielort (Weltpokal in Tokio, Klub-WM), sonst Stadion des Heimvereins. */
  venue?: string;
  /** Stadt/Land des neutralen Spielorts (Vorschau: Stadtbild und Anreise statt Heimatort des Gegners). */
  venuePlace?: { city: string; country: string };
  /** Wettbewerb für die Erfahrung (Relegation/Supercup/Weltpokal laufen als 'Pokal'). */
  xp?: XpComp;
  /** Wettbewerb für Spieltage/Anstoßzeiten (data/matchTimes), wo `kind` nicht reicht (Supercups, Weltpokale). */
  compId?: string;
}

function tieInfo(g: Game, kind: 'pokal' | 'euro', cup: CupState, ri: number, tie: CupTie, label: string): OwnMatchInfo {
  return {
    kind, homeId: tie.homeClubId, awayId: tie.awayClubId, date: tie.date,
    competition: kind === 'pokal' ? 'Pokal' : 'Europapokal', knockout: true,
    label: `${label} · ${cup.rounds[ri].name}`, matchId: tie.id,
    side: tie.homeClubId === g.managedClubId ? 'home' : 'away',
  };
}

/**
 * Steht heute ein eigenes, noch nicht gespieltes Spiel an? Nur Spiele, deren Gegner sich als voller
 * Verein aufbauen lässt (`canBuildClubs`): Auslandsgegner, andere Kontinente und Sim-Vereine des eigenen
 * Landes als Gastverein mit ihren Weltspielern (game/worldSquad.ts – Start in der DDR: Europapokal gegen
 * einen Bundesligisten). Notnagel für alles andere: Der Spieltag entscheidet das Spiel im Hintergrund
 * (euroFlow.ts `playOne` → `lightMatch`), statt dass der Tag ewig auf „Simulieren“ wartet.
 */
export function findOwnMatchDue(g: Game): OwnMatchInfo | null {
  const info = findOwnMatchDueRaw(g);
  return info && canBuildClubs(g, info) ? info : null;
}

/** Lassen sich beide Vereine für die Match-Engine aufbauen (ohne etwas anzulegen)? */
export function canBuildClubs(g: Game, info: OwnMatchInfo): boolean {
  return [info.homeId, info.awayId].every((id) => !!g.clubs[id] || isContinentalId(id) || !!g.euroClubs?.[id] || canGuest(g, id));
}

function findOwnMatchDueRaw(g: Game): OwnMatchInfo | null {
  const cal = g.calendar;
  if (cal.pendingAdvance || CalendarEngine.isSeasonOver(cal)) return null;
  const today = cal.currentDate;
  const mid = g.managedClubId;
  for (const ev of CalendarEngine.eventsOn(cal, today)) {
    if (ev.processed) continue;
    if (ev.type === 'matchday' && ev.matchId) {
      const m0 = g.fixtures.find((m) => m.id === ev.matchId);
      if (!m0 || m0.status !== 'scheduled') continue;
      const m = g.fixtures.find((x) => x.matchday === m0.matchday && (x.homeClubId === mid || x.awayClubId === mid) && x.status === 'scheduled' && x.date <= today);
      if (!m) continue;
      return {
        kind: 'liga', homeId: m.homeClubId, awayId: m.awayClubId, date: m.date, competition: 'Liga', knockout: false,
        label: `Liga · ${m.matchday}. Spieltag${m.moved?.makeup ? ' (Nachholspiel)' : ''}`, matchId: m.id, side: m.homeClubId === mid ? 'home' : 'away',
      };
    }
    if (ev.type === 'super_cup' && isRelMatchId(ev.matchId)) {
      // Relegation/Play-offs im Heimatland (game/relegationHome.ts) über denselben Weg wie der Supercup.
      const d = ownRelDue(g, ev.matchId);
      if (d) return {
        kind: 'pokal', homeId: d.home, awayId: d.away, date: d.date, competition: 'Pokal', knockout: !!d.ko,
        label: d.label, matchId: d.id, side: d.home === mid ? 'home' : 'away', ko: d.ko, firstLeg: d.firstLeg, stageNote: d.stageNote, venue: d.venue, xp: 'Relegation',
      };
      continue;
    }
    if (ev.type === 'super_cup' && isIcMatchId(ev.matchId)) {
      // Weltpokal / Klub-WM / Interkontinentalpokal (game/intercontinental.ts) über denselben Weg.
      const d = ownIcDue(g, ev.matchId);
      if (d) {
        const { m, ko } = d;
        return {
          kind: 'pokal', homeId: m.home, awayId: m.away, date: m.date, competition: 'Pokal', knockout: !!ko,
          label: d.label, matchId: m.id, side: m.home === mid ? 'home' : 'away', ko, firstLeg: d.firstLeg, stageNote: d.stageNote, venue: d.venue, venuePlace: icVenuePlace(d.venue), xp: 'Transatlantik',
          compId: d.ev.key === 'wp' ? 'weltpokal' : d.ev.key === 'icup' ? 'intercup' : 'klubwm',
        };
      }
      continue;
    }
    if (ev.type === 'super_cup') {
      const d = ownSuperCupDue(g, ev.matchId);
      if (d) {
        const { ev: sc, m, ko } = d;
        return {
          kind: 'pokal', homeId: m.home, awayId: m.away, date: m.date, competition: 'Pokal', knockout: !!ko,
          label: `${sc.name} · ${ROUND_DE[m.stage]}`, matchId: m.id, side: m.home === mid ? 'home' : 'away', ko, xp: 'Gipfelpokal',
          compId: sc.key === 'uefa' ? 'uefasuper' : `super:${sc.country}`,
          firstLeg: m.stage === 'L2' ? (() => { const l1 = sc.matches.find((x) => x.stage === 'L1')!; return { home: l1.home, away: l1.away, hg: l1.hg ?? 0, ag: l1.ag ?? 0, awayGoals: true }; })() : undefined,
          stageNote: m.stage === 'L1' ? 'Hinspiel' : sc.era?.shared ? 'Bei Remis wird der Titel geteilt' : sc.era?.directPens ? 'Bei Remis direkt Elfmeterschießen' : undefined,
        };
      }
      continue;
    }
    if (ev.type === 'cup_matchday' && ev.cupRoundIndex != null && isV2(g.cup)) {
      const cup = g.cup;
      const round = cup.rounds[ev.cupRoundIndex];
      const replay = ev.leg === 1;
      const tie = round?.drawn ? round.ties.find((t) => t.involvesPlayerClub && !t.played && (replay ? !!t.legs?.[1] && !t.legs[1].played : !t.legs?.[0]?.played)) : undefined;
      if (tie) {
        const home = replay ? tie.awayClubId : tie.homeClubId, away = replay ? tie.homeClubId : tie.awayClubId;
        // Hin- und Rückspiel (data/nationalCups): Hinspiel ohne Entscheidung, Rückspiel mit Gesamtstand.
        if (round.legs === 2) {
          const ko = replay ? cupKoRule(cup, ev.cupRoundIndex, true, tie) : undefined;
          const l0 = replay ? tie.legs![0] : null;
          return {
            kind: 'pokal', homeId: home, awayId: away, date: replay ? tie.legs![1].date : tie.date, competition: 'Pokal', knockout: !!ko,
            label: `Pokal · ${round.name}${replay ? ' · Rückspiel' : ' · Hinspiel'}`, matchId: replay ? `${tie.id}_w` : tie.id,
            side: home === mid ? 'home' : 'away', ko,
            firstLeg: l0 ? { home: l0.home, away: l0.away, hg: l0.homeGoals ?? 0, ag: l0.awayGoals ?? 0, awayGoals: !!ko?.awayGoals } : undefined,
            stageNote: replay ? undefined : 'Hinspiel',
          };
        }
        return {
          kind: 'pokal', homeId: home, awayId: away, date: replay ? tie.legs![1].date : tie.date, competition: 'Pokal', knockout: true,
          label: `Pokal · ${round.name}${replay ? ' (Wiederholungsspiel)' : ''}`, matchId: replay ? `${tie.id}_w` : tie.id,
          side: home === mid ? 'home' : 'away', ko: cupKoRule(cup, ev.cupRoundIndex, replay) ?? { extraTime: true, shootout: true },
          stageNote: !replay && cupKoRule(cup, ev.cupRoundIndex, false) ? 'Unentschieden nach Verlängerung: Wiederholungsspiel' : undefined,
        };
      }
      continue;
    }
    if (ev.type === 'euro_matchday' && ev.euroComp && ev.cupRoundIndex != null && isV2(g.euroCups?.[ev.euroComp])) {
      const comp = ev.euroComp;
      const cup = g.euroCups![comp]!;
      const round = cup.rounds[ev.cupRoundIndex];
      const slot = ev.leg ?? 0;
      const label = `${euroCompName(comp, cupStartYear(cup))} · ${round?.name ?? ''}`;
      if (round?.drawn && round.kind === 'ko') {
        const tie = round.ties.find((t) => !t.played && t.legs?.[slot] && !t.legs[slot].played && (t.legs[slot].home === mid || t.legs[slot].away === mid));
        if (tie) {
          const leg = tie.legs![slot];
          const ko = legKoRule(cup, comp, tie, slot);
          const l0 = tie.legs!.length === 2 && slot === 1 ? tie.legs![0] : null;
          return {
            kind: 'euro', homeId: leg.home, awayId: leg.away, date: leg.date, competition: 'Europapokal', knockout: !!ko,
            label: `${label}${tie.legs!.length === 2 ? (slot ? ' · Rückspiel' : ' · Hinspiel') : ''}`, matchId: `${tie.id}_l${slot}`,
            side: leg.home === mid ? 'home' : 'away', ko: ko ?? undefined, euroComp: comp,
            firstLeg: l0 ? { home: l0.home, away: l0.away, hg: l0.homeGoals ?? 0, ag: l0.awayGoals ?? 0, awayGoals: !!ko?.awayGoals } : undefined,
            stageNote: tie.legs!.length === 2 && slot === 0 ? 'Hinspiel' : undefined,
          };
        }
      } else if (round?.drawn) {
        for (const gr of round.groups ?? []) {
          const m = gr.matches.find((x) => x.md === slot && x.hg == null && (x.home === mid || x.away === mid));
          if (m) return {
            kind: 'euro', homeId: m.home, awayId: m.away, date: m.date, competition: 'Europapokal', knockout: false,
            label: `${label}${gr.name !== 'Ligaphase' ? ` · Gruppe ${gr.name}` : ''} · ${slot + 1}. Spieltag`, matchId: m.id,
            side: m.home === mid ? 'home' : 'away', euroComp: comp, stageNote: round.kind === 'league' ? 'Ligaphase' : `Gruppe ${gr.name}`,
          };
        }
      }
      continue;
    }
    if (ev.type === 'cup_matchday' && ev.cupRoundIndex != null && g.cup) {
      const round = g.cup.rounds[ev.cupRoundIndex];
      const tie = round?.drawn ? round.ties.find((t) => t.involvesPlayerClub && !t.played) : undefined;
      if (tie) return tieInfo(g, 'pokal', g.cup, ev.cupRoundIndex, tie, 'Pokal');
    }
    if (ev.type === 'euro_matchday' && ev.euroComp && ev.cupRoundIndex != null) {
      const cup = g.euroCups?.[ev.euroComp];
      const round = cup?.rounds[ev.cupRoundIndex];
      const tie = round?.drawn ? round.ties.find((t) => (t.homeClubId === mid || t.awayClubId === mid) && !t.played) : undefined;
      if (cup && tie) return tieInfo(g, 'euro', cup, ev.cupRoundIndex, tie, euroCompLabel(ev.euroComp) ?? 'Europapokal');
    }
  }
  return null;
}

export function isPrepared(info: OwnMatchInfo): boolean {
  return hasPreparedMatch(info.homeId, info.awayId, info.date);
}

/** Gegner ohne vollen Kader bei Bedarf als vollen Verein anlegen (wie im Europapokal-Ablauf). */
export function ensureClubs(g: Game, info: OwnMatchInfo): boolean {
  for (const id of [info.homeId, info.awayId]) {
    if (g.clubs[id]) continue;
    if (isContinentalId(id)) { if (!ensureIcClub(g, id)) return false; continue; } // andere Kontinente (Weltpokal/Klub-WM)
    const euro = g.euroClubs?.[id];
    if (!euro) { if (!ensureGuestClub(g, id)) return false; continue; } // Sim-Verein des eigenen Landes: Kader aus seinen Weltspielern
    g.clubs[id] = buildEuroClubFull(euro, g.calendar?.seasonStartDate ?? '', g.players);
    attachHead(g, g.clubs[id]); // Cheftrainer + Taktik nach seinem Stil (game/worldCoaches.ts)
  }
  // Schon früher angelegte Gegner ohne Trainer (ältere Spielstände, Europapokal im alten Modus): nur der Name.
  for (const id of [info.homeId, info.awayId]) if (g.clubs[id] && !g.clubs[id].coach) attachHead(g, g.clubs[id], false);
  return true;
}

/** Live-Simulation für den Textmodus (der Mensch coacht die eigene Seite). */
export function createOwnMatchSim(g: Game, info: OwnMatchInfo, live = true): MatchSim | null {
  if (!ensureClubs(g, info)) return null;
  return createMatchSim(g.clubs[info.homeId], g.clubs[info.awayId], g.players, {
    date: info.date, knockout: info.knockout, humanSides: live ? [info.side] : [],
    humanClubIds: [g.managedClubId], live, competition: info.competition, ko: info.knockout ? info.ko : undefined,
    weather: forecastWeather(info.date, info.homeId),
    // Gegnerbericht gelesen und Taktik passend (game/oppReport.ts): kleiner Bonus für die eigene Seite.
    prep: { [info.side]: prepBonusOf(g, info.matchId, info.side === 'home' ? info.awayId : info.homeId) },
  });
}

/** Spiel abschließen, verbuchen und für den Spieltag hinterlegen. */
export function completeOwnMatch(g: Game, info: OwnMatchInfo, sim: MatchSim, watched: boolean, lines?: Line[]): MatchOutcome {
  if (lines?.length) recordTicker(g, sim, info.date, info.side, info.kind, lines, watched, info.firstLeg);
  const ecup = info.euroComp ? g.euroCups?.[info.euroComp] : null;
  const sink = ecup ? (ecup.xstats ??= {}) : null;
  const outcome = withEuroSink(sink, () => finishMatch(sim, {
    date: info.date, competition: info.competition, logClubIds: [g.managedClubId],
    applyInjuries: g.injuriesEnabled, watched, xp: info.xp,
  }));
  registerPreparedMatch(info.homeId, info.awayId, info.date, outcome);
  settleConference(g, info);
  afterOwnMatch(g, info, outcome); // Pressekonferenz: Ansagen einlösen, Runde danach vormerken
  mgrAfterOwnMatch(g, info, outcome); // Manager-Fähigkeiten: Erfahrung aus dem Ergebnis
  return outcome;
}

/** „Schnell simulieren“: sofortiges Ergebnis. */
export function quickSimOwnMatch(g: Game, info: OwnMatchInfo): MatchOutcome | null {
  const sim = createOwnMatchSim(g, info, false);
  if (!sim) return null;
  // Gleiche Zufallsfolge wie runToEnd – zusätzlich mit Kommentar für den Spielbericht (game/matchTicker.ts).
  const lines = runNarrated(sim, info.side);
  return completeOwnMatch(g, info, sim, false, lines);
}

/** Match-Objekt zu einer ID (Liga, Pokal, Europapokal). */
export function findMatch(g: Game, id: string): { match: Match; label: string } | null {
  const f = g.fixtures.find((x) => x.id === id);
  if (f) return { match: f, label: `Liga · ${f.matchday}. Spieltag` };
  const cups: [CupState | null | undefined, string][] = [[g.cup, 'Pokal']];
  if (g.euroCups) for (const k of Object.keys(g.euroCups) as (keyof NonNullable<Game['euroCups']>)[]) cups.push([g.euroCups[k], euroCompLabel(k) ?? 'Europapokal']);
  for (const [cup, name] of cups) {
    if (!cup) continue;
    for (const r of cup.rounds) {
      const t = r.ties.find((x) => x.id === id || x.match?.id === id);
      if (t?.match && (t.match.id === id || !t.legs)) return { match: t.match, label: `${name} · ${r.name}` };
      for (const x of r.ties) for (const [k, l] of (x.legs ?? []).entries()) {
        if (l.match?.id === id) return { match: l.match, label: `${name} · ${r.name}${x.legs!.length === 2 ? (k ? ' · Rückspiel' : ' · Hinspiel') : k ? ' · Wiederholungsspiel' : ''}` };
      }
      for (const gr of r.groups ?? []) {
        const m = gr.matches.find((x) => x.id === id);
        if (m?.match) return { match: m.match, label: `${name} · ${r.name} · ${m.md + 1}. Spieltag` };
      }
    }
  }
  return findSuperCupMatch(g, id);
}

/** Hinspiel zu einem gespielten Europapokal-Rückspiel (Rückfall für ältere Ticker ohne `fl`). */
export function firstLegFor(g: Game, date: string, home: string, away: string): OwnMatchInfo['firstLeg'] {
  for (const comp of Object.keys(g.euroCups ?? {}) as EuroCompId[]) {
    const cup = g.euroCups![comp];
    if (!isV2(cup)) continue;
    for (const round of cup.rounds) for (const tie of round.ties ?? []) {
      const l1 = tie.legs?.length === 2 ? tie.legs[1] : null;
      if (!l1 || l1.date !== date || l1.home !== home || l1.away !== away) continue;
      const l0 = tie.legs![0];
      return { home: l0.home, away: l0.away, hg: l0.homeGoals ?? 0, ag: l0.awayGoals ?? 0, awayGoals: !!legKoRule(cup, comp, tie, 1)?.awayGoals };
    }
  }
  return undefined;
}
