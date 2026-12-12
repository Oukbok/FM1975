// =============================================================================
// Tagesablauf, Teil 1: Kalender-Ereignisse des Tages (Liga-/Pokal-/Europapokal-
// Spieltage, Bewertungsrunden, Transferfenster, Saisonende) und die Vorschau des
// Trainerstabs eine Woche vor jeder Bewertungsrunde. Aufgerufen aus game/day.ts.
// =============================================================================
import { euroCompLabel } from '../data/euroFormats';
import { nOf } from '../engine/textNum';
import { noteCupAppearances, ownAmrId, ownReserveCupMessage, withOwnReserveCup } from './reserveCup';
import { superCupMatchday } from './superCupGame';
import { snapshotAttributes } from '../engine/history';

import { ownScoutQuality, refreshOwnEstimates } from './potentialKnowledge';
import { CalendarEngine } from '../engine/calendar';
import { drawRound, nextRoundIds, roundWinners, simulateCupTie } from '../engine/cup';
import { RatingResult, RatingRoundOpts, RatingType, runRatingCeremony, ratingTendencies } from '../engine/development';
import { youthCharacterRound } from './mentorGame';
import { economyScale, euroMoneyFactor, yearOf } from '../engine/economy';
import { drawEuroRound, simulateEuroTie } from '../engine/euro';
import { book, bookCupHomeMatch, bookCupPrize } from '../engine/finances';
import { applyMatchEffects } from '../engine/form';
import { makeMessage, pushMessage } from '../engine/messages';
import { pushWire } from './newsWire';
import { aiWindowClose } from './aiClubs';
import { cupNextDrawMessage, euroDrawMessage, euroWinnerChronicle } from './competitions';
import { simulateMatchday } from './seasonMatchday';
import { Game } from './state';
import { ratingTicker, snapshotLeague } from './leagueBalance';
import { isAutumnRound, isSeasonRound, postponeSeasonRound, tableLowFn } from './ratingRounds';
import { ensureDrawn, hasScheduledDraw } from './cupDraw';
import { cupMatchdayV2 } from './cupReplay';
import { euroMatchdayV2 } from './euroFlow';
import { isV2 } from './euroSetup';
import { ownCoaching } from './coachingGame';
import type { CalendarEvent, Club } from '../types';
import type { DayUi } from './dayUi';
import { cupName } from '../data/competitions/overrides';
import { personOf } from './person';

/**
 * Verarbeitet die noch offenen Kalender-Ereignisse des Tages (in Kalender-Reihenfolge).
 * Rückgabe true = ein Ereignis verlangt eine Aktion (Vorlauf anhalten).
 */
export function processDayEvents(g: Game, ui: DayUi, todaysEvents: CalendarEvent[], today: string, myClub: Club): boolean {
  let stopForAction = false;
  for (const ev of todaysEvents) {
    ev.processed = true;
    switch (ev.type) {
      case 'matchday': {
        if (ev.matchId) {
          const match = g.fixtures.find((m) => m.id === ev.matchId);
          if (match && match.status === 'scheduled') {
            const md = match.matchday;
            const playerMatch = g.fixtures.find((m) => m.matchday === md && m.involvesPlayerClub && m.status === 'scheduled' && m.date <= today);
            simulateMatchday(g, md, today);
            if (playerMatch && playerMatch.result) {
              ui.onOwnMatch(playerMatch.id); // Textmodus öffnen
              stopForAction = true;
            }
          }
        }
        break;
      }
      case 'rating_update': {
        // Herbst-Runde gibt es seit 12/2026 nicht mehr; die Saison-Runde wartet auf Pokal/Europapokal.
        if (isAutumnRound(ev)) break;
        if (isSeasonRound(ev) && postponeSeasonRound(g, ev, today)) break;
        const type: RatingType = isSeasonRound(ev) ? 'large' : 'medium';
        ratingRound(g, ui, today, myClub, type, type === 'large' ? 'Saison-Bewertung' : 'Winter-Bewertung', { tableLow: tableLowFn(g) });
        stopForAction = true;
        break;
      }
      case 'transfer_window_open':
        pushMessage(personOf(g).messages, makeMessage({
          date: today, category: 'transfer', from: 'Sportdirektor',
          subject: ev.title, shortText: 'Das Transferfenster ist geöffnet.',
          bodyText: `${ev.description} Du kannst jetzt auf dem Transfermarkt aktiv werden und Spieler verpflichten oder abgeben.`,
        }));
        break;
      case 'transfer_window_close': {
        const tnews = aiWindowClose(g, today);
        pushMessage(personOf(g).messages, makeMessage({
          date: today, category: 'transfer', from: 'Sportdirektor',
          subject: ev.title,
          shortText: 'Das Transferfenster ist geschlossen.',
          bodyText: `${ev.title}.\n\nAktuelle Marktbewegungen:\n${tnews.slice(0, 6).map((n) => '• ' + n).join('\n') || '• Keine nennenswerten Transfers.'}`,
        }));
        break;
      }
      case 'season_end':
        pushMessage(personOf(g).messages, makeMessage({
          date: today, category: 'board', from: 'Vereinsvorstand',
          subject: 'Die Saison ist beendet!',
          shortText: 'Endstand und Saisonfazit.',
          bodyText: `Die Saison ${g.season} ist beendet. Den Endstand findest du in der Tabelle. Der Vorstand wird das Saisonziel auswerten.\n\nÜber den Button „Neue Saison“ oben rechts startest du die nächste Spielzeit – Spielplan, Landespokal und die fälligen Chronik-Meilensteine werden dann neu aufgesetzt.`,
        }));
        ui.onSeasonEnd();
        // Kein eigener Halt: am nächsten Tag (30.6.) ist die Saison vorbei und der Zeitlauf hält ohnehin.
        break;
      case 'cup_draw': break; // Ziehung unten (cupDrawsDaily)
      case 'super_cup': {
        // Supercup / Ligapokal / Europäischer Supercup (game/superCupGame.ts).
        const own = superCupMatchday(g, ev.matchId, today);
        if (own) { ui.onOwnMatch(own); stopForAction = true; }
        break;
      }
      case 'cup_matchday': {
        const cup = g.cup;
        const ri = ev.cupRoundIndex;
        if (ri != null) ensureDrawn(g, 'cup', ri, today);
        // Neuer Modus: Wiederholungsspiele nach historischer Regel (game/cupReplay.ts).
        if (isV2(cup) && ri != null) {
          const own = cupMatchdayV2(g, ri, ev.leg ?? 0, today);
          if (own) { ui.onOwnMatch(own); stopForAction = true; }
          break;
        }
        if (cup && ri != null && cup.rounds[ri] && cup.rounds[ri].drawn) {
          const round = cup.rounds[ri];
          const prize = cup.prizeByRound[ri];
          const mid = g.managedClubId;
          // Alle noch nicht gespielten Begegnungen der Runde simulieren.
          for (const tie of round.ties) {
            if (tie.played) continue;
            withOwnReserveCup(g, tie.homeClubId, tie.awayClubId, tie.date, (logClubIds) => simulateCupTie(tie, g.clubs, g.players, g.pointSystem, cup.seed, {
              logClubIds, applyInjuries: g.injuriesEnabled,
            }));
            if (tie.match) {
              const fresh = noteCupAppearances(g, tie.match);
              if (tie.homeClubId === ownAmrId(g) || tie.awayClubId === ownAmrId(g)) ownReserveCupMessage(g, cup, tie, round.name, tie.match, fresh);
            }
            const home = g.clubs[tie.homeClubId];
            const away = g.clubs[tie.awayClubId];
            if (tie.match?.result) {
              // Heimspiel-Einnahmen des Ausrichters + Preisgeld des Siegers.
              bookCupHomeMatch(home, tie.match.result, tie.date, tie.homeClubId === mid, economyScale(yearOf(tie.date)));
              if (tie.winnerClubId) {
                bookCupPrize(g.clubs[tie.winnerClubId], prize, round.name, tie.date, tie.winnerClubId === mid);
              }
              // Form & Fitness beider Mannschaften (Pokal kennt kein Remis).
              const homeWon = tie.winnerClubId === tie.homeClubId;
              applyMatchEffects(home, g.players, homeWon ? 'W' : 'L');
              applyMatchEffects(away, g.players, homeWon ? 'L' : 'W');
            }
          }
          // Eigene Begegnung: Textmodus zum Nachverfolgen (keine Spielbericht-Nachricht, Wunsch Pascal 12/2026).
          const myTie = round.ties.find((t) => t.involvesPlayerClub);
          if (myTie && myTie.match) {
            ui.onOwnMatch(myTie.match.id);
            stopForAction = true;
          }
          // Nächste Runde auslosen (bzw. Sieger küren) und Nachricht erzeugen.
          if (ri < cup.rounds.length - 1) {
            cup.currentRoundIndex = ri + 1;
            // Neues Verfahren: Ziehung am eigenen Termin (game/cupDraw.ts).
            if (!hasScheduledDraw(cup, ri + 1)) {
              drawRound(cup, ri + 1, nextRoundIds(cup, ri), mid);
              pushMessage(personOf(g).messages, cupNextDrawMessage(cup, g.clubs, mid, ri + 1, today));
            }
          } else {
            cup.winnerClubId = round.ties[0]?.winnerClubId ?? null;
            if (cup.winnerClubId && cup.winnerClubId !== mid) {
              pushMessage(personOf(g).messages, makeMessage({
                date: today, category: 'cup', from: `${cupName()}-Kommission`,
                subject: `${cupName()}sieger ${cup.season}: ${g.clubs[cup.winnerClubId]?.name ?? ''}`,
                shortText: `${g.clubs[cup.winnerClubId]?.name ?? ''} gewinnt den ${cupName()}.`,
                bodyText: `Das Finale des ${cupName()}s ${cup.season} ist entschieden. ${g.clubs[cup.winnerClubId]?.name ?? ''} sichert sich den Titel.`,
              }));
            }
          }
        }
        break;
      }
      case 'euro_matchday': {
        const comp = ev.euroComp;
        const cup = comp ? g.euroCups?.[comp] : null;
        const ri = ev.cupRoundIndex;
        // Europapokal 2.0: Hin-/Rückspiel, Gruppen, Ligaphase (game/euroFlow.ts).
        if (comp && ri != null && isV2(cup)) {
          const own = euroMatchdayV2(g, comp, cup, ri, ev.leg ?? 0, today);
          if (own) { ui.onOwnMatch(own); stopForAction = true; }
          break;
        }
        if (comp && ri != null) ensureDrawn(g, comp, ri, today);
        if (comp && cup && ri != null && cup.rounds[ri] && cup.rounds[ri].drawn) {
          const round = cup.rounds[ri];
          const prize = cup.prizeByRound[ri];
          const mid = g.managedClubId;
          // Alle noch offenen Begegnungen der Runde simulieren.
          for (const tie of round.ties) {
            if (tie.played) continue;
            simulateEuroTie(g, cup, tie, cup.seed);
            // Finanz-/Formeffekte nur für materialisierte (volle) Vereine.
            if (tie.match?.result) {
              const home = g.clubs[tie.homeClubId];
              const away = g.clubs[tie.awayClubId];
              const homeWon = tie.winnerClubId === tie.homeClubId;
              if (home) {
                bookCupHomeMatch(home, tie.match.result, tie.date, tie.homeClubId === mid, economyScale(yearOf(tie.date)));
                applyMatchEffects(home, g.players, homeWon ? 'W' : 'L');
              }
              if (away) applyMatchEffects(away, g.players, homeWon ? 'L' : 'W');
            }
            // Preisgeld an den Sieger (nur falls voller Club vorhanden).
            if (tie.winnerClubId && g.clubs[tie.winnerClubId]) {
              book(
                g.clubs[tie.winnerClubId].finances, tie.date,
                Math.round(prize * economyScale(yearOf(tie.date)) * euroMoneyFactor(comp, yearOf(tie.date))), 'prize_money',
                `${euroCompLabel(comp)} – Prämie (${round.name})`,
                tie.winnerClubId === mid,
              );
            }
          }
          // Eigene Begegnung: Textmodus zum Nachverfolgen (keine Spielbericht-Nachricht).
          const myTie = round.ties.find((t) => t.involvesPlayerClub);
          if (myTie && myTie.played && myTie.match) { ui.onOwnMatch(myTie.match.id); stopForAction = true; }
          // Nächste Runde auslosen (bzw. Sieger küren) und Nachricht erzeugen.
          if (ri < cup.rounds.length - 1) {
            cup.currentRoundIndex = ri + 1;
            if (!hasScheduledDraw(cup, ri + 1)) {
              drawEuroRound(cup, comp, ri + 1, roundWinners(round), mid);
              const dmsg = euroDrawMessage(comp, cup, g.clubs, g.euroClubs ?? {}, mid, ri + 1, today);
              if (dmsg) pushMessage(personOf(g).messages, dmsg);
            }
          } else {
            cup.winnerClubId = round.ties[0]?.winnerClubId ?? null;
            // Dezente Chronik-Notiz, sofern nicht der Spielerverein Sieger ist.
            if (cup.winnerClubId && cup.winnerClubId !== mid) {
              pushWire(g, euroWinnerChronicle(comp, cup, g.clubs, g.euroClubs ?? {}, today)); // nur Zeitung (Paket 8)
            }
          }
        }
        break;
      }
      default:
        pushMessage(personOf(g).messages, makeMessage({
          date: today, category: 'general', from: 'Verein',
          subject: ev.title, shortText: ev.description || ev.title,
          bodyText: ev.description || ev.title,
        }));
    }
  }
  return stopForAction;
}

/** VORSCHAU: eine Woche vor jeder Bewertungsrunde nennt der Trainerstab Tendenzen. */
export function ratingPreview(g: Game, today: string, myClub: Club): void {
  const inAWeek = CalendarEngine.addDays(today, 7);
  const upcoming = g.calendar.events.find((e) => e.type === 'rating_update' && e.date === inAWeek && !e.processed);
  if (upcoming) {
    const staffQ = Math.min(1, ownCoaching(g).strength / 25);
    if (isAutumnRound(upcoming)) return;
    const tips = ratingTendencies(myClub.playerIds.map((id) => g.players[id]).filter(Boolean), myClub, upcoming.date,
      isSeasonRound(upcoming) ? 'season' : 'winter', staffQ, tableLowFn(g)(myClub.id));
    if (tips.length) {
      pushMessage(personOf(g).messages, makeMessage({
        date: today, category: 'training', from: 'Co-Trainer',
        subject: `Tendenzen vor der ${upcoming.description}`,
        shortText: `${tips.length} Spieler mit Aussicht auf ein Ereignis.`,
        bodyText: `In einer Woche steht die ${upcoming.description} an. Bei diesen Spielern könnte etwas passieren:\n\n`
          + tips.map((t) => `• ${t.player.fullName}: ${t.name} (${t.up ? 'Aufwertung' : 'Abwertung'}, Chance etwa ${Math.round(t.chance / 5) * 5} %)`).join('\n')
          + `\n\nOhne Gewähr – ob es eintritt, zeigt erst die Bewertung.`,
      }));
    }
  }
}

/** Eine Auf-/Abwertungsrunde ausführen, Fenster öffnen und Nachricht schreiben (Winter, Saison, WM). */
export function ratingRound(g: Game, ui: DayUi, today: string, myClub: Club, type: RatingType, label: string, opts: RatingRoundOpts): RatingResult[] {
  const scoutQ = ownScoutQuality(g);
  // ALLE Spieler werden bewertet; gezeigt wird nur der eigene Kader.
  const leagueBefore = snapshotLeague(g);
  const results = runRatingCeremony(g.players, g.clubs, g.managedClubId, type, today, scoutQ, label, opts);
  // Eigener Kader: Trainerteam und Jahre im Verein schärfen die Einschätzung (game/potentialKnowledge.ts).
  if (type !== 'wm') refreshOwnEstimates(g);
  // Jugendspieler: Charakter-Prägung zur Bewertung, mit Nachricht (game/mentorGame.ts).
  if (type !== 'wm') youthCharacterRound(g, today, label);
  for (const pid of myClub.playerIds) {
    const p = g.players[pid];
    if (p) snapshotAttributes(p, today, `${type === 'large' ? 'Saisonbewertung' : type === 'wm' ? 'WM-Bewertung' : 'Winterbewertung'} ${g.season}`);
  }
  {
    const rounds = g.ratingRounds ?? (g.ratingRounds = []);
    const delta = (r: RatingResult) => r.newOverall - r.oldOverall;
    rounds.push({ date: today, label, n: results.length, ups: results.filter((r) => delta(r) > 0).length,
      downs: results.filter((r) => delta(r) < 0).length, sum: results.reduce((a, r) => a + delta(r), 0) });
    if (rounds.length > 12) rounds.splice(0, rounds.length - 12);
  }
  if (type === 'wm' && !results.length) return results;
  ui.onRatingCeremony({ results, type: type === 'small' ? 'medium' : type, anlass: label });
  if (leagueBefore) ratingTicker(g, leagueBefore, label, today);
  const ups = results.filter((r) => r.change > 0).length;
  const downs = results.filter((r) => r.change < 0).length;
  const special = results.filter((r) => r.events?.length).map((r) => `• ${r.playerName}: ${r.events!.map((e) => e.name).join(', ')}`);
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'training', from: 'Trainerstab',
    subject: `${label}: ${nOf(ups, 'Aufwertung', 'Aufwertungen')}, ${nOf(downs, 'Abwertung', 'Abwertungen')}`,
    shortText: special.length ? `${nOf(special.length, 'Spieler', 'Spieler')} mit Ereignis.` : 'Kein besonderes Ereignis im Kader.',
    bodyText: `Der Trainerstab hat die ${label} abgeschlossen.\n\n`
      + (special.length ? `Ereignisse:\n${special.join('\n')}\n\n` : 'Diesmal gab es im Kader kein besonderes Ereignis.\n\n')
      + (type !== 'wm' ? 'Die Scouts haben ihre Potenzial-Einschätzungen aktualisiert.\n\n' : '')
      + 'Details siehst du im Kader und im Spielerprofil (Reiter „Entwicklung“).',
  }));
  return results;
}

/**
 * WM-Runde (nur Turnierteilnehmer): am Tag nach dem WM-Ende vorgemerkt (game/national/nationalGame.ts).
 * Hält nur an, wenn ein eigener Spieler dabei war.
 */
export function wmRatingRoundDue(g: Game, ui: DayUi, today: string, myClub: Club): boolean {
  const w = g.wmRound;
  if (!w || w.due > today) return false;
  delete g.wmRound;
  const only = new Map(Object.entries(w.only));
  const own = myClub.playerIds.some((id) => only.has(id));
  const results = ratingRound(g, own ? ui : { ...ui, onRatingCeremony: () => {} }, today, myClub, 'wm', `WM-Bewertung ${w.year}`, { only });
  return own && results.length > 0;
}
