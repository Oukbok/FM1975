// =============================================================================
// BEGLEITETE ERSTE SAISON (Wunsch Pascal 12/2026): Der Co-Trainer gibt Neulingen
// kurze Hinweise, was gerade wichtig ist – als kleine Karte unten rechts
// (shell/CoachGuideCard.tsx), die nichts blockiert. Zwei Arten:
//  - Seitenhinweis: beim ersten Besuch einer Seite ein Satz, worauf es dort ankommt.
//  - Lagehinweis: Zeitpunkt oder Lage im Spiel (vor dem ersten Spiel, Transferfrist,
//    Verletzung, Minus auf dem Konto …), höchstens einer je Spieltag.
// Jeder Hinweis kommt nur einmal. Läuft bis zum Ende der ersten Saison, danach aus.
// Zustand je Manager (`humanData(g).guide`); fehlt er (alte Stände, Tests), gibt es keine Hinweise.
// Texte: data/coachGuideTexts.ts.
// =============================================================================
import type { Game } from './state';
import { humanData, humanDataPeek } from './humanData';
import { CalendarEngine } from '../engine/calendar';
import { ownCoaching } from './coachingGame';
import { ownStanding } from './boardPressure';
import { GUIDE_PAGE_TEXT, GUIDE_TIME_TEXT, GUIDE_UI, guideText } from '../data/coachGuideTexts';
import { clubMgmt } from './clubMgmt';

export interface CoachGuideState {
  /** Hinweise an. */
  on: boolean;
  /** Letzter Tag mit Hinweisen (Ende der ersten Saison). */
  until: string;
  /** Gesehene Hinweise (`t:<id>` Lage, `p:<seite>` Seite). */
  seen: string[];
  /** Tag des letzten Lagehinweises (höchstens einer je Tag). */
  day?: string;
}

export interface GuideHint {
  id: string;
  text: string;
  /** Seite, zu der „Hinführen“ springt (fehlt = keine). */
  target?: string;
  /** Letzter Hinweis: beim Schließen gehen die Hinweise aus. */
  last?: boolean;
}

const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
// 'de-DE' leitet die Sprachschicht (i18n/locale.ts) auf die gewählte Sprache um.
const fmtDay = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

/** Zustand lesen (ohne anzulegen). */
export function coachGuideOf(g: Game): CoachGuideState | undefined {
  return humanDataPeek(g)?.guide;
}

/** Hinweise an (gilt bis zum Ende der laufenden Saison). */
export function coachGuideOn(g: Game): boolean {
  const s = coachGuideOf(g);
  return !!s?.on && g.calendar.currentDate <= s.until;
}

/**
 * Ein- oder ausschalten (Spielstart, Einstellungen, Knopf auf der Karte). Einschalten nach dem
 * Ende der ersten Saison verlängert bis zum Ende der laufenden Saison; Gesehenes bleibt gesehen.
 */
export function setCoachGuide(g: Game, on: boolean): void {
  const h = humanData(g);
  const end = g.calendar.seasonEndDate;
  if (!h.guide) { if (on) h.guide = { on: true, until: end, seen: [] }; return; }
  h.guide.on = on;
  if (on && h.guide.until < g.calendar.currentDate) {
    h.guide.until = end;
    h.guide.seen = h.guide.seen.filter((id) => id !== 't:end');
  }
}

/** Name des Co-Trainers (erster Co-Trainer im Stab, sonst allgemein). */
export function guideCoachName(g: Game): string {
  const m = (clubMgmt(g).staff ?? []).find((s) => s.roleId === 'cotrainer');
  return m?.name ?? GUIDE_UI.fallbackName;
}

/** Eigene Ligaspiele (erstes offenes, erstes gespieltes). */
function ownFixtures(g: Game) {
  const id = g.managedClubId;
  const mine = g.fixtures.filter((m) => m.homeClubId === id || m.awayClubId === id).sort((a, b) => a.date.localeCompare(b.date));
  return { first: mine[0], firstPlayed: mine.find((m) => !!m.result) };
}

type Cond = (g: Game, s: CoachGuideState) => { vars?: Record<string, string | number>; target?: string; text?: string } | null;

/** Lagehinweise in fester Rangfolge (Dringendes zuerst). */
const TIME: { id: string; when: Cond }[] = [
  { id: 'welcome', when: (g) => ({ vars: { name: guideCoachName(g) } }) },
  { id: 'firstMatch', when: (g) => {
    const { first } = ownFixtures(g), today = g.calendar.currentDate;
    if (!first || first.result || first.date < today || days(today, first.date) > 3) return null;
    const opp = g.clubs[first.homeClubId === g.managedClubId ? first.awayClubId : first.homeClubId];
    return opp ? { vars: { date: fmtDay(first.date), opp: opp.name }, target: 'lineup' } : null;
  } },
  { id: 'firstResult', when: (g) => {
    const m = ownFixtures(g).firstPlayed;
    if (!m?.result || days(m.date, g.calendar.currentDate) > 7) return null;
    const home = m.homeClubId === g.managedClubId;
    const diff = (m.result.homeGoals - m.result.awayGoals) * (home ? 1 : -1);
    return { text: GUIDE_TIME_TEXT[diff > 0 ? 'firstWin' : diff < 0 ? 'firstLoss' : 'firstDraw'], target: 'fixtures' };
  } },
  { id: 'window', when: (g) => {
    const today = g.calendar.currentDate;
    for (let i = 1; i <= 7; i++) {
      const d = CalendarEngine.addDays(today, i);
      if (CalendarEngine.eventsOn(g.calendar, d).some((e) => e.type === 'transfer_window_close')) return { vars: { date: fmtDay(d) }, target: 'transfers' };
    }
    return null;
  } },
  { id: 'injury', when: (g) => {
    const club = g.clubs[g.managedClubId];
    const p = club?.playerIds.map((id) => g.players[id]).find((x) => x?.injury);
    return p ? { vars: { player: p.fullName }, target: 'squad' } : null;
  } },
  { id: 'losingRun', when: (g) => {
    const id = g.managedClubId;
    const played = g.fixtures.filter((m) => m.result && (m.homeClubId === id || m.awayClubId === id)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
    const lost = played.filter((m) => (m.result!.homeGoals - m.result!.awayGoals) * (m.homeClubId === id ? 1 : -1) < 0).length;
    return played.length === 3 && lost === 3 ? { target: 'kabine' } : null;
  } },
  { id: 'table', when: (g) => {
    const st = ownStanding(g), goal = g.clubs[g.managedClubId]?.boardExpectation;
    if (st.played < 10 || !goal) return null;
    return { text: GUIDE_TIME_TEXT[st.pos <= st.exp ? 'tableGood' : 'tableBad'], vars: { n: st.played, pos: st.pos, goal }, target: 'table' };
  } },
  { id: 'minus', when: (g) => ((g.clubs[g.managedClubId]?.finances.balance ?? 0) < 0 ? { target: 'finances' } : null) },
  { id: 'squad', when: (_g, s) => (s.seen.includes('p:squad') ? null : { target: 'squad' }) },
  { id: 'training', when: (_g, s) => (s.seen.includes('p:training') ? null : { target: 'training' }) },
  { id: 'friendlies', when: (g) => {
    const { first } = ownFixtures(g), today = g.calendar.currentDate;
    if (!first || first.result) return null;
    const n = days(today, first.date);
    if (n < 14 || (clubMgmt(g).activities ?? []).some((a) => a.type === 'friendly' || a.type === 'camp')) return null;
    return { vars: { days: n }, target: 'calendar' };
  } },
  { id: 'coaches', when: (g) => (ownCoaching(g).missing > 0 ? { target: 'trainerteam' } : null) },
  { id: 'youth', when: (g, s) => {
    const since = days(g.calendar.seasonStartDate, g.calendar.currentDate);
    return since >= 45 && !s.seen.includes('p:youth') ? { target: 'youth' } : null;
  } },
  { id: 'winter', when: (g) => {
    const today = g.calendar.currentDate;
    for (let i = 0; i <= 10; i++) {
      const d = CalendarEngine.addDays(today, -i);
      if (CalendarEngine.eventsOn(g.calendar, d).some((e) => e.type === 'winter_break')) return { target: 'trainingslager' };
    }
    return null;
  } },
  { id: 'contracts', when: (g) => {
    const today = g.calendar.currentDate;
    if (days(today, g.calendar.seasonEndDate) > 170) return null;
    const club = g.clubs[g.managedClubId];
    const n = (club?.playerIds ?? []).filter((id) => {
      const exp = g.players[id]?.contract?.expiryDate;
      return !!exp && exp.slice(0, 10) <= g.calendar.seasonEndDate;
    }).length;
    return n > 0 ? { vars: { n }, target: 'vertraege' } : null;
  } },
  { id: 'end', when: (g) => (days(g.calendar.currentDate, g.calendar.seasonEndDate) <= 14 ? {} : null) },
];

/** Seiten mit eigenem Hinweis beim ersten Besuch. */
export const GUIDE_PAGES = Object.keys(GUIDE_PAGE_TEXT);

/**
 * Nächster Hinweis für die gerade offene Seite: zuerst der Seitenhinweis (einmal je Seite),
 * sonst der dringendste offene Lagehinweis (höchstens einer je Tag). Liest nur.
 */
export function nextGuideHint(g: Game, screen: string): GuideHint | null {
  const s = coachGuideOf(g);
  if (!s || !coachGuideOn(g) || !g.clubs[g.managedClubId]) return null;
  const today = g.calendar.currentDate;
  // Willkommen immer zuerst, auch vor dem Seitenhinweis.
  const welcomeOpen = !s.seen.includes('t:welcome');
  if (!welcomeOpen && GUIDE_PAGE_TEXT[screen] && !s.seen.includes(`p:${screen}`)) {
    return { id: `p:${screen}`, text: GUIDE_PAGE_TEXT[screen] };
  }
  if (s.day === today) return null;
  for (const h of TIME) {
    const id = `t:${h.id}`;
    if (s.seen.includes(id)) continue;
    const r = h.when(g, s);
    if (!r) continue;
    const text = guideText(r.text ?? GUIDE_TIME_TEXT[h.id] ?? '', r.vars);
    return { id, text, ...(r.target && r.target !== screen ? { target: r.target } : {}), ...(h.id === 'end' ? { last: true } : {}) };
  }
  return null;
}

/** Hinweis gelesen (Verstanden oder Hinführen). Der letzte Hinweis schaltet die Begleitung ab. */
export function dismissGuideHint(g: Game, hint: GuideHint): void {
  const s = coachGuideOf(g);
  if (!s) return;
  if (!s.seen.includes(hint.id)) s.seen.push(hint.id);
  if (hint.id.startsWith('t:') && hint.id !== 't:welcome') s.day = g.calendar.currentDate;
  if (hint.last) s.on = false;
}
