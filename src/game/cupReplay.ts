// =============================================================================
// Landespokal mit Wiederholungsspielen nach dem Modus des Heimatlandes (data/nationalCups,
// data/euroFormats.ts `cupReplayAt`; Deutschland: bis 1990/91, Finale bis 1976/77; England bis
// 2023/24 in frühen Runden …): Ein nach Verlängerung unentschiedenes Spiel wird beim bisherigen
// Gast wiederholt, erst die Wiederholung endet notfalls im Elfmeterschießen.
// Jede Runde bekommt einen Wiederholungstermin (`CupRound.dates[1]`, eine Woche
// später, Finale zwei Tage später) nach dem Rahmenterminkalender (Abstände zur Liga). Alte Spielstände
// (ohne `CupState.v2`) spielen den laufenden Pokal wie bisher zu Ende.
// =============================================================================
import { cupReplayAt } from '../data/euroFormats';
import { MIN_GAP_DAYS, WANT_GAP_DAYS, cupRoundDays } from '../data/matchCalendarRules';
import { findCupSlot, findSlotTiered } from '../engine/fixtureRules';
import { CalendarEngine } from '../engine/calendar';
import { cupWinterBreak } from '../engine/winterBreak';
import type { KoRule } from '../engine/match';
import { guestOwnCupOpponents, playCupGame } from './homeCupPlay';
import { economyScale, yearOf } from '../engine/economy';
import { bookCupHomeMatch, bookCupPrize } from '../engine/finances';
import { applyMatchEffects } from '../engine/form';
import { makeMessage, pushMessage } from '../engine/messages';
import { drawRound, nextRoundIds } from '../engine/cup';
import type { CupState, CupTie, GameCalendar } from '../types';
import type { CupLeg } from '../types/euro2';
import { cupNextDrawMessage } from './competitions';
import { drawClubName, hasScheduledDraw } from './cupDraw';
import type { Game } from './state';
import { noteCupAppearances, ownAmrId, ownReserveCupMessage } from './reserveCup';
import { cupName } from '../data/competitions/overrides';
import { personOf } from './person';

const startYearOf = (cup: CupState) => Number(cup.season.slice(0, 4));
/** Keine Wiederholungsspiele über die Feiertage (21.12.–6.1.). */
const holiday = (d: string) => { const md = d.slice(5); return md >= '12-21' || md <= '01-06'; };

/**
 * Neuer Pokal (noch nichts gelost): Wiederholungstermine anlegen und Modus markieren.
 * Termin nach dem Rahmenterminkalender (engine/fixtureRules.ts): eine Woche später am
 * Pokal-Wochentag, mindestens drei (notfalls zwei) Tage Abstand zu Liga-Hauptspieltagen,
 * Europapokal-Wochen (`avoid`) und den anderen Pokalrunden; Finale zwei Tage später.
 */
export function enableCupReplays(cup: CupState, calendar: GameCalendar, avoid?: Set<string>, euroWeeks?: Set<string>): void {
  if (cup.v2 || cup.rounds.some((r) => r.drawn)) return;
  cup.v2 = 1;
  const y = startYearOf(cup);
  const busy = new Set(avoid ?? calendar.events.filter((e) => e.type === 'matchday').map((e) => e.date));
  for (const r of cup.rounds) busy.add(r.date);
  // Winterpause: Wiederholungsspiele nie zwischen letztem Spieltag davor und erstem danach.
  const br = cupWinterBreak(y);
  const inBreak = (d: string) => d > br.last && d < br.first;
  const skip = (d: string) => holiday(d) || inBreak(d);
  cup.rounds.forEach((r, i) => {
    const two = r.legs === 2; // Hin- und Rückspiel (data/nationalCups, engine/cup.ts)
    const isFinal = i === cup.rounds.length - 1 && !two;
    if (!two && !cupReplayAt(y, i, cup.rounds.length)) { r.dates = [r.date]; return; }
    let pref = CalendarEngine.addDays(r.date, isFinal ? 2 : 7);
    // Nicht über die Feiertage: dann schon nach drei Tagen.
    const md = pref.slice(5);
    if (md >= '12-21' || md <= '01-06') pref = CalendarEngine.addDays(r.date, 3);
    // Fiele die Wiederholung in die Winterpause: erste Pokalwoche danach.
    if (inBreak(pref)) pref = CalendarEngine.addDays(br.first, 4);
    const from = CalendarEngine.addDays(r.date, isFinal ? MIN_GAP_DAYS : WANT_GAP_DAYS);
    const league = [...busy].filter((x) => x !== r.date);
    // Endspiel (auch Final-Rückspiel): spätestens am 29.6.
    let d = isFinal || i === cup.rounds.length - 1
      ? findSlotTiered({ preferred: pref, from, to: `${y + 1}-06-29`, maxShift: 10, busy: league }) // 30.6. = Saisonende
      : findCupSlot({ preferred: pref, from, maxShift: 10, skip }, cupRoundDays(y), league, [...(euroWeeks ?? [])]);
    if (!d) { d = pref; while (busy.has(d) || (!isFinal && inBreak(d))) d = CalendarEngine.addDays(d, 1); }
    if (d > `${y + 1}-06-29`) d = `${y + 1}-06-29`; // 30.6. wird nicht mehr gespielt
    busy.add(d);
    r.dates = [r.date, d];
    calendar.events.push({
      id: `cupev_${i}_1`, date: d, type: 'cup_matchday', title: `${cupName()}: ${r.name} (${two ? 'Rückspiele' : 'Wiederholungsspiele'})`,
      description: two ? `Rückspiele ${r.name}, ${cupName()} ${cup.season}.` : `Wiederholungsspiele ${r.name}, ${cupName()} ${cup.season} – nur bei Unentschieden nach Verlängerung.`,
      cupRoundIndex: i, leg: 1, processed: false, requiresAction: false,
    });
  });
  calendar.events.sort((a, b) => a.date.localeCompare(b.date));
}

/** Auswärtstorregel in Pokalen mit Hin- und Rückspiel (wie im Europapokal bis 2020/21). */
export const cupAwayGoals = (cup: CupState): boolean => startYearOf(cup) < 2021;

/** K.-o.-Regel des ersten Spiels bzw. der Wiederholung (bzw. des Hin-/Rückspiels). */
export function cupKoRule(cup: CupState, ri: number, replay: boolean, tie?: CupTie): KoRule | undefined {
  if (cup.rounds[ri]?.legs === 2) {
    // Hin- und Rückspiel: Hinspiel ohne Entscheidung, Rückspiel mit Gesamtstand (Sicht des Rückspiel-Gastgebers).
    const l0 = tie?.legs?.[0];
    if (!replay) return { extraTime: false, shootout: false };
    return { prev: [l0?.awayGoals ?? 0, l0?.homeGoals ?? 0], awayGoals: cupAwayGoals(cup), extraTime: true, shootout: true };
  }
  if (replay || !cup.v2) return undefined;
  return cupReplayAt(startYearOf(cup), ri, cup.rounds.length) && (cup.rounds[ri].dates?.length ?? 1) > 1
    ? { extraTime: true, shootout: false } : undefined;
}

/** Spieltag eines Pokals mit Wiederholungsmodus. Rückgabe: Match-ID des eigenen Spiels. */
export function cupMatchdayV2(g: Game, ri: number, slot: number, today: string): string | null {
  const cup = g.cup;
  const round = cup?.rounds[ri];
  if (!cup || !round?.drawn) return null;
  const mid = g.managedClubId;
  const prize = cup.prizeByRound[ri];
  const scale = economyScale(yearOf(today));
  const two = round.legs === 2;
  const effects = (home: string, away: string, hg: number, ag: number) => {
    const res = (h: boolean): 'W' | 'D' | 'L' => (hg === ag ? 'D' : (hg > ag) === h ? 'W' : 'L');
    if (g.clubs[home]) applyMatchEffects(g.clubs[home], g.players, res(true));
    if (g.clubs[away]) applyMatchEffects(g.clubs[away], g.players, res(false));
  };
  let own: string | null = null;
  for (const tie of round.ties) {
    if (tie.played) continue;
    const replay = slot === 1;
    if (replay && !tie.legs?.[1] && !two) continue;
    if (!replay && tie.legs?.[0]?.played) continue;
    if (replay && two && !tie.legs?.[0]?.played) continue;
    const home = replay ? tie.awayClubId : tie.homeClubId;
    const away = replay ? tie.homeClubId : tie.awayClubId;
    const date = replay ? (tie.legs?.[1]?.date ?? round.dates?.[1] ?? today) : tie.date;
    const id = replay ? `${tie.id}_w` : tie.id;
    const ko = two ? (replay ? cupKoRule(cup, ri, true, tie)! : null) : (cupKoRule(cup, ri, replay) ?? { extraTime: true, shootout: true });
    const o = playCupGame(g, cup, tie, home, away, date, id, ko);
    const match = o.match;
    const draw = !o.penalties && o.result.homeGoals === o.result.awayGoals;
    const amr = home === ownAmrId(g) || away === ownAmrId(g);
    const fresh = noteCupAppearances(g, match); // Pokalbindung Profis/Amateure
    if (g.clubs[home]) bookCupHomeMatch(g.clubs[home], o.result, date, home === mid, scale);
    const leg: CupLeg = {
      home, away, date, played: true, homeGoals: o.result.homeGoals, awayGoals: o.result.awayGoals,
      decision: o.decision, penalties: o.penalties, match,
    };
    const pending = (d: string): CupLeg => ({ home: away, away: home, date: d, played: false, homeGoals: null, awayGoals: null, decision: null, penalties: null, match: null });
    if (two && !replay) {
      // Hinspiel: Rückspiel beim bisherigen Gast.
      tie.legs = [leg, pending(round.dates?.[1] ?? CalendarEngine.addDays(date, 7))];
      tie.match = match;
      tie.homeGoals = o.result.homeGoals; tie.awayGoals = o.result.awayGoals;
      effects(home, away, o.result.homeGoals, o.result.awayGoals);
      if (amr) ownReserveCupMessage(g, cup, tie, round.name, match, fresh, tie.legs[1].date);
      if (tie.involvesPlayerClub) own = match.id;
      continue;
    }
    if (!two && !replay && draw) {
      // Unentschieden nach Verlängerung → Wiederholung beim Gast.
      tie.legs = [leg, pending(round.dates?.[1] ?? CalendarEngine.addDays(date, 7))];
      tie.match = match;
      effects(home, away, 0, 0);
      if (amr) ownReserveCupMessage(g, cup, tie, round.name, match, fresh, tie.legs[1].date);
      if (tie.involvesPlayerClub) own = match.id;
      continue;
    }
    if (replay) tie.legs![1] = leg; else if (tie.legs) tie.legs[0] = leg;
    tie.decision = o.decision;
    tie.match = match;
    if (two) {
      // Rückspiel: Gesamtstand in Richtung der Begegnung (Heim = Gastgeber des Hinspiels).
      const l0 = tie.legs![0];
      const aggH = (l0.homeGoals ?? 0) + o.result.awayGoals, aggA = (l0.awayGoals ?? 0) + o.result.homeGoals;
      tie.homeGoals = aggH; tie.awayGoals = aggA;
      tie.penalties = o.penalties ? { home: o.penalties.away, away: o.penalties.home } : null;
      if (tie.penalties) tie.winnerClubId = tie.penalties.home > tie.penalties.away ? tie.homeClubId : tie.awayClubId;
      else if (aggH !== aggA) tie.winnerClubId = aggH > aggA ? tie.homeClubId : tie.awayClubId;
      else { tie.awayGoalsWin = true; tie.winnerClubId = o.result.awayGoals > (l0.awayGoals ?? 0) ? tie.homeClubId : tie.awayClubId; }
    } else {
      // Ergebnis in Richtung der Begegnung (Heim = zuerst gezogener Verein).
      const flip = home !== tie.homeClubId;
      tie.homeGoals = flip ? o.result.awayGoals : o.result.homeGoals;
      tie.awayGoals = flip ? o.result.homeGoals : o.result.awayGoals;
      tie.penalties = o.penalties ? (flip ? { home: o.penalties.away, away: o.penalties.home } : o.penalties) : null;
      const homeWins = o.penalties ? o.penalties.home > o.penalties.away : o.result.homeGoals > o.result.awayGoals;
      tie.winnerClubId = homeWins ? home : away;
    }
    tie.played = true;
    const winner = tie.winnerClubId!;
    if (g.clubs[winner]) bookCupPrize(g.clubs[winner], prize, round.name, date, winner === mid);
    effects(home, away, o.result.homeGoals, o.result.awayGoals);
    if (tie.involvesPlayerClub) own = match.id;
    if (amr) ownReserveCupMessage(g, cup, tie, round.name, match, fresh);
  }
  if (round.ties.every((t) => t.played)) {
    if (ri < cup.rounds.length - 1) {
      cup.currentRoundIndex = ri + 1;
      if (!hasScheduledDraw(cup, ri + 1) && !cup.rounds[ri + 1].drawn) {
        drawRound(cup, ri + 1, nextRoundIds(cup, ri), mid);
        guestOwnCupOpponents(g, cup);
        pushMessage(personOf(g).messages, cupNextDrawMessage(cup, g.clubs, mid, ri + 1, today));
      }
    } else if (!cup.winnerClubId) {
      cup.winnerClubId = round.ties[0]?.winnerClubId ?? null;
      const w = cup.winnerClubId;
      if (w && w !== mid) {
        pushMessage(personOf(g).messages, makeMessage({
          date: today, category: 'cup', from: `${cupName()}-Kommission`,
          subject: `${cupName()}sieger ${cup.season}: ${drawClubName(g, w)}`,
          shortText: `${drawClubName(g, w)} gewinnt den ${cupName()}.`,
          bodyText: `Das Finale des ${cupName()}s ${cup.season} ist entschieden. ${drawClubName(g, w)} sichert sich den Titel.`,
        }));
      }
    }
  }
  return own;
}
