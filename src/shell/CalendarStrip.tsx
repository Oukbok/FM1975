import { euroCompLabel } from '../data/euroFormats';
import type { NationalState } from '../game/national/nationalGame';
import { abroadReturns } from '../game/scoutAbroad';
import { youthTripReturns } from '../game/youthScouting';
import { campDates } from '../game/youthCamps';
import { countryName } from '../game/worldPool';
import { TOURNAMENTS } from '../data/nationalTeams';
import { KIND_NAME, KIND_SHORT } from '../data/continentalCups';
import { MORE_KINDS } from '../data/moreCups';
import { homeNat } from '../game/registrationGame';
import { jobCalendar } from '../game/national/nationalJobView';
import { isNationalOnly } from '../game/national/nationalOnly';
import { type IconName } from '../components/Icon';
import { ownCampDays, ownIndoorDays } from '../game/winterShared';
import { ACTIVITY_DEFS, type ActivityType, addDaysUTC, daysInRange } from '../data/activities';
import { Game } from '../game/state';
import type { Match, MessageCategory } from '../types';

import { ownFixtureOn } from '../game/euroFixture';
import { CalendarEngine } from '../engine/calendar';
import { gbEra } from '../engine/goldenBall';
import { GB_DAY } from '../game/goldenBallGame';
import { youthCompsOf } from '../game/youthComps/daily';
import { compClubName } from '../game/competitionView';
import type { Screen } from './navigation';
import { cupName, compNameOr, competitionYear } from '../data/competitions/overrides';
import { compShortAt } from '../data/competitions/registry';
import { leagueTrophyShape, type TrophyShape } from '../game/trophyCabinet';
import { clubMgmt } from '../game/clubMgmt';

// Ereignisse je Kalendertag (früher: Kalenderstreifen oben auf jeder Seite; heute
// Datenquelle für das Kalender-Overlay `CalendarOverlay.tsx` und die Kalenderseite).

export type StripAccent = 'orange' | 'gold' | undefined;

export interface StripEvent {
  date: string;
  icon: IconName;
  line: string;
  accent: StripAccent;
  isMatch: boolean;
  prio: number;
  /** Gegner bei eigenen Spielen (für das Wappen im Kalender-Overlay). */
  clubId?: string;
  /** Eigenes Heimspiel? (nur bei eigenen Spielen) */
  home?: boolean;
  /** Wettbewerb bei Spielen (Liga, Pokal, Europapokal, Testspiel). */
  comp?: string;
  /** Ergebnis „Heim:Gast“, sobald gespielt. */
  result?: string;
  /** Sprungziel beim Anklicken (Kalenderseite, Termine). */
  screen?: Screen;
  /** Art für die Listenansicht (Spalte „Art“). */
  kind?: string;
  /** Trophäe des Wettbewerbs bzw. der Ehrung (Miniatur im Kalender, Wunsch Pascal 12/2026). */
  trophy?: TrophyShape | 'kristallstern';
}

/** „Heim:Gast“, nach Verlängerung mit „ n. V.“, nach Elfmeterschießen mit „ i. E. h:a“. */
const resultOf = (m: Match | null | undefined): string | undefined => {
  if (!m?.result) return undefined;
  const base = `${m.result.homeGoals}:${m.result.awayGoals}`;
  const pens = m.events?.find((e) => e.type === 'shootout_end')?.scoreAfter;
  if (pens) return `${base} i. E. ${pens.home}:${pens.away}`;
  return m.events?.some((e) => e.type === 'extra_time_start') ? `${base} n. V.` : base;
};

/** Alle Ereignisse je Datum (wichtigstes zuerst) – Quelle für Kalender-Overlay, Kalenderseite und Termine. */
export function buildDayEventsMap(g: Game): Map<string, StripEvent[]> {
  // Name auch für Auslands-/Kontinentalvereine (Weltpokal, Klub-WM), nie die rohe ID.
  const full = (id: string) => g.clubs[id]?.name ?? compClubName(g, id, g.season);
  const me = g.managedClubId;
  const pdTier = g.leagues?.playerDivision?.tier ?? 1;
  const ligaShape = leagueTrophyShape(pdTier > 100 ? pdTier - 100 : pdTier, pdTier > 100) ?? undefined;
  const euroShape = (k?: string): TrophyShape | undefined => k === 'ec' ? 'henkel' : k === 'cwc' ? (competitionYear() >= 2021 ? 'konferenz' : 'cwc') : k === 'uefa' ? 'uefa' : undefined;
  const byDate = new Map<string, StripEvent[]>();
  const consider = (e: StripEvent) => {
    const list = byDate.get(e.date);
    // Gleicher Termin ohne Verein (z. B. „16. Spieltag“ je Ligaspiel eines Kalendereintrags) nur einmal.
    if (list?.some((x) => x.line === e.line && !x.clubId && !e.clubId)) return;
    if (list) list.push(e); else byDate.set(e.date, [e]);
  };

  // Quelle A — Kalender-Events
  for (const ev of g.calendar.events) {
    switch (ev.type) {
      case 'matchday': {
        const m = g.fixtures.find((x) => x.id === ev.matchId);
        if (m && m.involvesPlayerClub) {
          const heim = m.homeClubId === me;
          const opp = heim ? m.awayClubId : m.homeClubId;
          consider({ date: ev.date, icon: 'matchball', line: `${full(opp)} (${heim ? 'H' : 'A'})`, accent: 'orange', isMatch: true, prio: 100, clubId: opp, home: heim, comp: `Liga · ${m.matchday}. Spieltag${m.moved ? (m.moved.makeup ? ' (Nachholspiel)' : ' (verlegt)') : ''}`, result: resultOf(m), screen: 'fixtures', kind: 'Liga', trophy: ligaShape });
        } else if (m?.moved?.makeup) {
          // Nachholspiel anderer Vereine (z. B. Platz unbespielbar): als einzelnes Spiel zeigen,
          // nicht als ganzer Spieltag – sonst sieht der Tag wie ein Spieltag ohne eigenes Spiel aus.
          consider({ date: ev.date, icon: 'schedule', line: `Nachholspiel: ${full(m.homeClubId)} – ${full(m.awayClubId)}`, accent: undefined, isMatch: false, prio: 35, screen: 'fixtures', kind: 'Liga', comp: `Liga · ${m.matchday}. Spieltag (Nachholspiel)`, result: resultOf(m), trophy: ligaShape });
        } else if (m) {
          consider({ date: ev.date, icon: 'schedule', line: `${m.matchday}. Spieltag`, accent: undefined, isMatch: false, prio: 40, screen: 'table', kind: 'Liga', trophy: ligaShape });
        }
        break;
      }
      case 'super_cup': {
        // Supercup / Ligapokal: nur mit eigener Beteiligung (game/superCupGame.ts).
        const fx = ownFixtureOn(g, ev);
        // Relegation ohne eigenen Verein: ein Termin-Hinweis wie ein Spieltag (game/relegationHome.ts).
        if ((!fx || !fx.opp) && ev.matchId?.startsWith('rl_') && !ev.processed) { consider({ date: ev.date, icon: 'schedule', line: ev.title, accent: undefined, isMatch: false, prio: 38, screen: 'table', kind: 'Liga' }); break; }
        if (!fx) break;
        const icTro = ev.matchId?.startsWith('rl_') ? undefined : ev.matchId?.startsWith('ic_') ? 'welt' as const : 'pokal' as const;
        // Gegner steht noch nicht fest (Sieger eines früheren Spiels): Termin trotzdem schon zeigen.
        if (!fx.opp) { consider({ date: ev.date, icon: 'trophy', line: 'Gegner offen', accent: 'gold', isMatch: true, prio: 96, home: fx.home, comp: fx.comp, screen: ev.matchId?.startsWith('ic_') ? 'international' : 'supercup', kind: 'Pokal', trophy: icTro }); break; }
        consider({ date: ev.date, icon: 'trophy', line: `${full(fx.opp)} (${fx.home ? 'H' : 'A'})`, accent: 'gold', isMatch: true, prio: 96, clubId: fx.opp, home: fx.home, comp: fx.comp, result: resultOf(fx.match), screen: ev.matchId?.startsWith('ic_') ? 'international' : ev.matchId?.startsWith('rl_') ? 'table' : 'supercup', kind: ev.matchId?.startsWith('rl_') ? 'Liga' : 'Pokal', trophy: ev.matchId?.startsWith('rl_') ? undefined : ev.matchId?.startsWith('ic_') ? 'welt' : 'pokal' });
        break;
      }
      case 'cup_matchday': {
        // Wiederholungstermin (Landespokal bis 1990/91): nur mit eigenem Wiederholungsspiel.
        const fx = ownFixtureOn(g, ev);
        if (fx === null) break;
        if (fx) {
          consider({ date: ev.date, icon: 'trophy', line: `${full(fx.opp)} (${fx.home ? 'H' : 'A'})`, accent: 'gold', isMatch: true, prio: 95, clubId: fx.opp, home: fx.home, comp: fx.comp, result: resultOf(fx.match), screen: 'cup', kind: 'Pokal', trophy: 'pokal' });
          break;
        }
        const round = ev.cupRoundIndex != null ? g.cup?.rounds[ev.cupRoundIndex] : undefined;
        let line = cupName();
        let extra: Partial<StripEvent> = {};
        if (round?.drawn) {
          const tie = round.ties.find((t) => t.homeClubId === me || t.awayClubId === me);
          if (tie) {
            const heim = tie.homeClubId === me;
            const opp = heim ? tie.awayClubId : tie.homeClubId;
            line = `${full(opp)} (${heim ? 'H' : 'A'})`;
            extra = { clubId: opp, home: heim, result: resultOf(tie.match) };
          } else {
            line = `Pokal: ${round.name}`;
          }
        } else if (round) {
          line = `Pokal: ${round.name}`;
        }
        consider({ date: ev.date, icon: 'trophy', line, accent: 'gold', isMatch: true, prio: 95, comp: `${compShortAt('cup', competitionYear())}${round ? ' · ' + round.name : ''}`, screen: 'cup', kind: 'Pokal', trophy: 'pokal', ...extra });
        break;
      }
      case 'euro_matchday': {
        // Nur Runden mit eigener Beteiligung – die übrigen Europapokal-Termine wären Rauschen.
        const fx = ownFixtureOn(g, ev);
        if (fx === null) break;
        if (fx) {
          consider({ date: ev.date, icon: 'trophy', line: `${full(fx.opp)} (${fx.home ? 'H' : 'A'})`, accent: 'gold', isMatch: true, prio: 97, clubId: fx.opp, home: fx.home, comp: fx.comp, result: resultOf(fx.match), screen: 'international', kind: 'Europapokal', trophy: euroShape(ev.euroComp) });
          break;
        }
        const cup = ev.euroComp ? g.euroCups?.[ev.euroComp] : null;
        const round = ev.cupRoundIndex != null ? cup?.rounds[ev.cupRoundIndex] : undefined;
        const tie = round?.drawn ? round.ties.find((t) => t.homeClubId === me || t.awayClubId === me) : undefined;
        if (!round || !tie) break;
        const heim = tie.homeClubId === me;
        const opp = heim ? tie.awayClubId : tie.homeClubId;
        consider({ date: ev.date, icon: 'trophy', line: `${full(opp)} (${heim ? 'H' : 'A'})`, accent: 'gold', isMatch: true, prio: 97, clubId: opp, home: heim, comp: `${ev.euroComp ? compShortAt(ev.euroComp, competitionYear()) : 'Europapokal'} · ${round.name}`, result: resultOf(tie.match), screen: 'international', kind: 'Europapokal', trophy: euroShape(ev.euroComp) });
        break;
      }
      case 'cup_draw': {
        // Wettbewerb aus dem Titel („Auslosung Achtelfinale — Landespokal“ o. ä.), sonst Pokal/Europapokal.
        const comp = ev.title.replace(/^Auslosung\s*/, '') || undefined;
        consider({ date: ev.date, icon: 'trophy', line: ev.euroComp ? `Auslosung ${euroCompLabel(ev.euroComp)}` : 'Auslosung Pokal', accent: undefined, isMatch: false, prio: 35, comp, screen: ev.euroComp ? 'international' : 'cup', kind: 'Auslosung', trophy: ev.euroComp ? euroShape(ev.euroComp) : 'pokal' });
        break;
      }
      case 'transfer_window_open':
        consider({ date: ev.date, icon: 'transfers', line: 'Transferfenster öffnet', accent: undefined, isMatch: false, prio: 30, screen: 'transfers', kind: 'Transfers' });
        break;
      case 'transfer_window_close':
        consider({ date: ev.date, icon: 'transfers', line: 'Transferfenster schließt', accent: undefined, isMatch: false, prio: 30, screen: 'transfers', kind: 'Transfers' });
        // Am Tag danach: Top-Transfers + Transferbilanz (game/transferLog.ts `transferWindowDue`).
        consider({ date: CalendarEngine.addDays(ev.date, 1), icon: 'transfers', line: 'Transferbilanz', accent: undefined, isMatch: false, prio: 27, screen: 'transfers', kind: 'Transfers' });
        break;
      case 'rating_update': {
        const d = ev.description ?? '';
        if (d.includes('Herbst')) break;
        const line = d.includes('Saison') ? 'Saison-Bewertung' : 'Winter-Bewertung';
        consider({ date: ev.date, icon: 'stats', line, accent: undefined, isMatch: false, prio: 25, screen: 'squad', kind: 'Bewertung' });
        break;
      }
      case 'winter_break':
        consider({ date: ev.date, icon: 'kalender', line: 'Winterpause', accent: undefined, isMatch: false, prio: 20, kind: 'Saison' });
        break;
      case 'season_end':
        consider({ date: ev.date, icon: 'kalender', line: 'Saisonende', accent: undefined, isMatch: false, prio: 20, screen: 'table', kind: 'Saison' });
        break;
      case 'season_start':
        consider({ date: ev.date, icon: 'kalender', line: 'Saisonstart', accent: undefined, isMatch: false, prio: 15, screen: 'briefing', kind: 'Saison' });
        // Saisonbudget: Fenster nach dem Briefing (game/budgetPlan.ts).
        consider({ date: ev.date, icon: 'finances', line: 'Saisonbudget', accent: undefined, isMatch: false, prio: 14, screen: 'budget', kind: 'Finanzen' });
        break;
    }
  }

  // Quelle B — geplante Termine aus Kalender › Planen (game/calendarPlans.ts): Spiele (Freundschafts-,
  // Benefiz-, Abschiedsspiel) mit Gegnerwappen, dazu Teambuilding, Jugendsichtung, Sponsorentermin, Fanclubbesuche.
  const PLAN_STRIP: Partial<Record<ActivityType, { icon: IconName; kind: string; match?: boolean }>> = {
    friendly: { icon: 'matchball', kind: 'Testspiel', match: true },
    benefit: { icon: 'matchball', kind: 'Benefizspiel', match: true },
    farewell: { icon: 'matchball', kind: 'Abschiedsspiel', match: true },
    teambuilding: { icon: 'squad', kind: 'Team' },
    youthday: { icon: 'youth', kind: 'Jugend' },
    sponsorday: { icon: 'sponsoring', kind: 'Sponsoren' },
    fanvisit: { icon: 'fans', kind: 'Fans' },
  };
  for (const act of clubMgmt(g).activities ?? []) {
    const k = PLAN_STRIP[act.type];
    if (!k) continue;
    for (const date of daysInRange(act.startDate, act.endDate)) {
      consider({
        date,
        icon: k.icon,
        line: act.label || (ACTIVITY_DEFS[act.type]?.name ?? k.kind),
        accent: undefined,
        isMatch: !!k.match,
        prio: k.match ? 50 : 24,
        clubId: k.match ? act.plan?.oppId : undefined,
        home: k.match ? act.plan?.home : undefined,
        comp: k.match ? k.kind : undefined,
        screen: 'calendar',
        kind: k.kind,
      });
    }
  }

  // Quelle C — Winter: eigene Hallenturniere und Trainingslager (game/winterShared.ts).
  for (const [date, t] of ownIndoorDays(g)) {
    consider({ date, icon: 'trophy', line: t.kind === 'masters' ? compNameOr('halle', competitionYear(), 'Hallenfinale') : `Halle ${t.city}`, accent: 'gold', isMatch: false, prio: 60, screen: 'halle', kind: 'Halle', trophy: 'halle' });
  }
  for (const [date, b] of ownCampDays(g)) {
    const last = date === b.end;
    consider({ date, icon: 'weather', line: date === b.start ? 'Trainingslager: Abreise' : last ? 'Trainingslager: Rückkehr' : 'Trainingslager', accent: undefined, isMatch: false, prio: date === b.start || last ? 23 : 22, screen: 'trainingslager', kind: 'Training' });
  }

  // Quelle S — Scouting 2.0: Rückkehr der Scouts aus dem Ausland, Fertigstellung der Jugendcamps.
  for (const r of abroadReturns(g)) consider({ date: r.date, icon: 'international', line: `Scout zurück: ${countryName(r.country)}`, accent: undefined, isMatch: false, prio: 21, screen: 'scouting', kind: 'Scouting' });
  for (const r of youthTripReturns(g)) consider({ date: r.date, icon: 'youth', line: `Scout zurück: Jugend ${r.name}`, accent: undefined, isMatch: false, prio: 21, screen: 'scouting', kind: 'Scouting' });
  for (const c of campDates(g)) consider({ date: c.date, icon: 'youth', line: `Jugendcamp ${c.name} fertig`, accent: undefined, isMatch: false, prio: 21, screen: 'jugendcamps', kind: 'Jugend' });

  // Quelle E — Ehrungen: Kristallstern (20.12., game/goldenBallGame.ts) und „Die Besten der Saison“
  // (Tag nach dem letzten Ligaspiel, game/seasonAwardsGame.ts).
  const y0 = Number(g.season.slice(0, 4));
  consider({ date: `${y0}-${GB_DAY}`, icon: 'trophy', line: gbEra(y0).short, accent: undefined, isMatch: false, prio: 32, screen: 'auszeichnungen', kind: 'Ehrung', trophy: 'kristallstern' });
  const lastLeague = g.fixtures.reduce((a, m) => (m.date > a ? m.date : a), '');
  if (lastLeague) consider({ date: CalendarEngine.addDays(lastLeague, 1), icon: 'trophy', line: 'Die Besten der Saison', accent: undefined, isMatch: false, prio: 26, screen: 'auszeichnungen', kind: 'Ehrung' });

  // Quelle N — Nationalmannschaften: Länderspieltermine und WM/EM (game/national/nationalGame.ts).
  const nat = (g as Game & { national?: NationalState }).national;
  if (nat?.season === g.season) for (const w of nat.windows) for (const d of w.dates) consider({ date: d, icon: 'international', line: `Länderspiele (${w.label})`, accent: undefined, isMatch: false, prio: 24, screen: 'nationalteams', kind: 'Länderspiel' });
  for (const t of TOURNAMENTS) {
    if (t.start.slice(0, 4) !== String(y0 + 1) && t.start.slice(0, 4) !== String(y0)) continue;
    consider({ date: t.start, icon: 'international', line: `${t.kind === 'WM' ? 'Weltmeisterschaft' : 'Europameisterschaft'}: Anpfiff`, accent: undefined, isMatch: false, prio: 24, screen: t.kind === 'WM' ? 'weltmeisterschaft' : 'europameisterschaft', kind: 'Länderspiel' });
    consider({ date: t.end, icon: 'international', line: `${t.kind}-Finale`, accent: undefined, isMatch: false, prio: 24, screen: t.kind === 'WM' ? 'weltmeisterschaft' : 'europameisterschaft', kind: 'Länderspiel' });
  }

  // Kontinentalturniere (ab Nominierung, 25 Tage vor dem Anpfiff): nur mit eigener Nation oder eigenen Spielern.
  const ownIds = new Set(g.clubs[g.managedClubId]?.playerIds ?? []);
  const home = homeNat(g);
  for (const t of nat?.cups ?? []) {
    if (!t.teams.includes(home) && !Object.values(t.squads).some((ids) => ids.some((id) => ownIds.has(id)))) continue;
    consider({ date: t.start, icon: 'international', line: `${KIND_NAME[t.kind]}: Anpfiff`, accent: undefined, isMatch: false, prio: 23, screen: MORE_KINDS.has(t.kind) ? 'weitereturniere' : 'kontinentalturniere', kind: 'Länderspiel' });
    consider({ date: t.end, icon: 'international', line: `${KIND_SHORT[t.kind]}: letzter Spieltag`, accent: undefined, isMatch: false, prio: 23, screen: MORE_KINDS.has(t.kind) ? 'weitereturniere' : 'kontinentalturniere', kind: 'Länderspiel' });
  }

  // Quelle N2 — Nationaltrainer: Nominierungstermine und Spiele deiner Nation (game/national/nationalJobView.ts).
  for (const e of jobCalendar(g)) consider({ date: e.date, icon: 'international', line: e.line, accent: undefined, isMatch: false, prio: e.own ? 29 : 27, screen: 'nationalteam', kind: 'Länderspiel' });

  // Quelle F — Jugendwettbewerbe: Spiele und Spielfeste der eigenen Jugendmannschaften (game/youthComps/).
  const yc = youthCompsOf(g);
  if (yc && yc.season === g.season) {
    const yName = (id: string) => compClubName(g, id, g.season);
    for (const c of yc.comps) {
      const team = `${c.cls}-Jugend`;
      for (const l of c.leagues) for (const f of l.fx) {
        if (f[1] !== me && f[2] !== me) continue;
        const heim = f[1] === me;
        consider({ date: f[0], icon: 'youth', line: `${team}: ${yName(heim ? f[2] : f[1])} (${heim ? 'H' : 'A'})`, accent: undefined, isMatch: false, prio: 24, comp: c.label === l.name ? c.label : `${c.label} · ${l.name}`, result: f[3] >= 0 ? `${f[3]}:${f[4]}` : undefined, screen: 'jugendwettbewerbe', kind: 'Jugend' });
      }
      for (const rd of c.ko) for (const t of rd.ties) {
        if (t.h !== me && t.a !== me) continue;
        rd.dates.forEach((date, leg) => {
          if (!date || leg >= rd.legs) return;
          const heim = leg === 0 ? t.h === me : t.a === me;
          const gl = t.g[leg];
          consider({ date, icon: 'youth', line: `${team}: ${yName(t.h === me ? t.a : t.h)} (${heim ? 'H' : 'A'})`, accent: undefined, isMatch: false, prio: 24, comp: `${c.label} · ${rd.name}`, result: gl ? `${gl[0]}:${gl[1]}` : undefined, screen: 'jugendwettbewerbe', kind: 'Jugend' });
        });
      }
      if (c.fest) for (const d of c.fest.d) consider({ date: d, icon: 'youth', line: `${team}: Spielfest`, accent: undefined, isMatch: false, prio: 21, comp: c.label, screen: 'jugendwettbewerbe', kind: 'Jugend' });
    }
  }

  // Quelle D — Vertragsenden im eigenen Kader (je Tag zusammengefasst).
  const ends = new Map<string, string[]>();
  for (const pid of g.clubs[me]?.playerIds ?? []) {
    const p = g.players[pid];
    const d = p?.contract?.expiryDate;
    if (!d || d < g.calendar.currentDate) continue;
    const l = ends.get(d);
    if (l) l.push(p.lastName); else ends.set(d, [p.lastName]);
  }
  for (const [date, names] of ends) {
    consider({ date, icon: 'contracts', line: names.length === 1 ? `Vertragsende ${names[0]}` : `${names.length} Verträge enden`, accent: undefined, isMatch: false, prio: 28, screen: 'vertraege', kind: 'Verträge' });
  }

  // Nur Nationaltrainer (Wunsch Pascal 12/2026): keine Termine des unsichtbaren Platzhalter-Vereins
  // (Spiele, Auslosungen, Transfers, Verträge, Halle, Jugend …) und keine Sprünge auf seine Seiten.
  if (isNationalOnly(g)) for (const [d, list] of byDate) { const keep = list.filter(nationalOnlyEvent); if (keep.length) byDate.set(d, keep); else byDate.delete(d); }
  for (const list of byDate.values()) list.sort((a, b) => b.prio - a.prio);
  return byDate;
}

/** Termin im Modus „nur Nationaltrainer“ sichtbar? Nur Länderspiele/Turniere (Seiten des Nationalteams). */
export const nationalOnlyEvent = (e: StripEvent): boolean => e.kind === 'Länderspiel' && (!e.screen || e.screen === 'nationalteam' || e.screen === 'nationalteams' || e.screen === 'weltmeisterschaft' || e.screen === 'europameisterschaft' || e.screen === 'kontinentalturniere' || e.screen === 'weitereturniere');

/** Baut eine pro Datum ein-eindeutige Event-Map (wichtigstes Event je Tag). */
export function buildStripEventMap(g: Game): Map<string, StripEvent> {
  const out = new Map<string, StripEvent>();
  for (const [d, list] of buildDayEventsMap(g)) out.set(d, list[0]);
  return out;
}

export function upcomingStripEvents(g: Game, max: number): StripEvent[] {
  const map = buildStripEventMap(g);
  const out: StripEvent[] = [];
  let cur = g.calendar.currentDate;
  for (let i = 0; i < 220 && out.length < max; i++) {
    const ev = map.get(cur);
    if (ev) out.push(ev);
    cur = addDaysUTC(cur, 1);
  }
  return out;
}

/** Nachrichten-Kategorie -> UI-Icon (emojifrei, nur <Icon>-Set). */
export const MSG_CAT_ICON: Record<MessageCategory, IconName> = {
  transfer: 'transfers',
  injury: 'squad',
  match: 'matchball',
  board: 'zentrale',
  contract: 'contracts',
  training: 'training',
  media: 'presse',
  cup: 'trophy',
  milestone: 'chronicle',
  general: 'news',
};
