// =============================================================================
// HALLENTURNIERE – Wahl beim Spielstart (Wunsch Pascal 6.12.2026, Assistent „Neues Spiel“ ›
// Letzte Einstellungen): wie lange gibt es Hallenturniere in Deutschland?
//  • historic  „Historisch“      – wie in echt: Einladungsturniere ab 1976, Hallenfinale
//                                  1988–2001, regionale Turniere bis 2004, danach Schluss.
//  • semi      „Halb historisch“ – wie in echt, aber nach 2004 kann der Hallenfußball
//                                  zurückkehren (Nachfrage, Sender, Veranstalter). Ein Comeback
//                                  beginnt mit wenigen Hallen-Cups, wächst bei guter Resonanz bis
//                                  zum Hallenfinale und schläft bei Absagen wieder ein.
//  • always    „Durchgängig“     – das Hallenfinale bleibt ab 1988 dauerhaft im Kalender.
// Ab dem Winter 2005 gelten für alle Turniere die Regeln voller Kalender (`modernIndoor`):
// kurze Winterpause, Vorbereitung/Wintertrainingslager, Klub-WM, Turniere der
// Nationalmannschaften im Winter – siehe game/indoorWindow.ts `BreakCache.fits(…, strict)`.
// Auslandsturniere (game/indoorAbroad.ts) folgen immer ihrer Geschichte.
// Spielstand: optionales `game.indoor.mode` (fehlt = historisch) und `game.indoor.revival`.
// =============================================================================
import { INDOOR_LAST_WINTER, MASTERS_FIRST_WINTER, indoorPhase, type IndoorPhase } from '../data/indoorHistory';
import { TOURNAMENTS } from '../data/nationalTeams';
import { CalendarEngine } from '../engine/calendar';
import { hashStr, mulberry32 } from '../engine/leagues';
import { makeMessage, pushMessage } from '../engine/messages';
import { setHallBlockOpen } from '../engine/weeklyTraining';
import { icStateOf } from './intercontinental';
import type { Game } from './state';
import { indoorState, type IndoorWinter } from './winterShared';
import { personOf } from './person';

export type IndoorMode = 'historic' | 'semi' | 'always';

export const INDOOR_MODES: { id: IndoorMode; label: string; text: string }[] = [
  { id: 'historic', label: 'Historisch', text: 'Wie in echt: Ab 2005 gibt es keine Hallenturniere mit Profis mehr.' },
  { id: 'semi', label: 'Halb historisch', text: 'Wie in echt – doch später kann der Hallenfußball zurückkehren, eingepasst in die vollen Kalender.' },
  { id: 'always', label: 'Durchgängig', text: 'Hallenturniere und Hallenfinale bleiben jeden Winter im Kalender.' },
];

/** Comeback des Hallenfußballs (nur „Halb historisch“). */
export interface IndoorRevival {
  /** Erster Winter (Januar-Jahr) des laufenden bzw. letzten Comebacks. */
  since: number;
  /** Nachfrage 0–100: steigt mit gut besetzten Turnieren, sinkt mit Absagen und Ausfällen. */
  demand: number;
  /** 1 = einige Hallen-Cups, 2 = dazu wieder ein Hallenfinale. */
  stage: 1 | 2;
  /** Winter, in dem das Comeback wieder eingeschlafen ist (fehlt = läuft). */
  ended?: number;
  /** Zahl der Comebacks bisher. */
  count: number;
}

/** Ab diesem Winter gelten die Regeln voller Kalender (nach der historischen Hallenzeit). */
export const modernIndoor = (winterYear: number): boolean => winterYear > INDOOR_LAST_WINTER;

/** Kalenderregeln ab 2005 (Annahmen, ausgerichtet an der Winterpause der 2000er bis heute: 2–4 Wochen). */
export const MODERN_RULES = {
  /** Kürzere Pausen: kein Hallenturnier (die Tage gehören Urlaub und Vorbereitung). */
  minBreakDays: 14,
  /** Letzte Tage vor dem Rückrundenstart: Vorbereitung/Wintertrainingslager. */
  prepDays: 8,
  /** Abstand zu Spielen der Klub-WM bzw. interkontinentaler Wettbewerbe (Reise). */
  icGap: 3,
} as const;

const NAMES: Record<IndoorMode, string> = { historic: 'Historisch', semi: 'Halb historisch', always: 'Durchgängig' };
export const indoorModeLabel = (m: IndoorMode): string => NAMES[m];

export function indoorModeOf(g: Game): IndoorMode {
  const m = (g as Game & { indoor?: { mode?: IndoorMode } }).indoor?.mode;
  return m === 'semi' || m === 'always' ? m : 'historic';
}

/** Comeback läuft in diesem Winter? */
export function revivalActive(g: Game, winterYear: number): boolean {
  const r = indoorState(g).revival;
  return !!r && indoorModeOf(g) === 'semi' && modernIndoor(winterYear) && r.since <= winterYear && (r.ended == null || r.ended >= winterYear);
}

/**
 * Hallen-Abschnitt eines Winters nach der Wahl beim Spielstart. Ohne Comeback-Entscheidung
 * (`decideRevival`) liefert „Halb historisch“ nach 2004 nur einen schon laufenden Comeback-Winter.
 */
export function indoorPhaseFor(g: Game, winterYear: number): IndoorPhase {
  const mode = indoorModeOf(g);
  const hist = indoorPhaseByMode(mode, winterYear);
  if (mode === 'semi' && hist === 'none' && modernIndoor(winterYear) && revivalActive(g, winterYear)) {
    return indoorState(g).revival!.stage === 2 ? 'masters' : 'regional';
  }
  return hist;
}

/** Abschnitt ohne Spielstand (Briefing-Archiv): „Durchgängig“ = Hallenfinale ab 1988 für immer, sonst die Geschichte. */
export function indoorPhaseByMode(mode: IndoorMode | undefined, winterYear: number): IndoorPhase {
  const hist = indoorPhase(winterYear);
  return mode === 'always' && winterYear >= MASTERS_FIRST_WINTER ? 'masters' : hist;
}

/** Gibt es in diesem Winter (noch/wieder) Hallenturniere in Deutschland? */
export function indoorOpenFor(g: Game, winterYear: number): boolean {
  return indoorPhaseFor(g, winterYear) !== 'none';
}

/** Hallentraining (Baustein „Halle“, Hallenform) über 2004 hinaus, solange es Turniere gibt. */
export function syncIndoorMode(g: Game): void {
  const y0 = parseInt(g.season.slice(0, 4), 10);
  const mode = indoorModeOf(g);
  setHallBlockOpen(mode === 'always' || (mode === 'semi' && (revivalActive(g, y0 + 1) || revivalActive(g, y0))));
}

// -----------------------------------------------------------------------------
// Volle Kalender (ab 2005)
// -----------------------------------------------------------------------------
/** Tage mit einem Turnier der Nationalmannschaften im Winter (WM 2022/2034) samt einer Woche Anreise davor: dann keine Halle. */
export function nationalTournamentDay(d: string): boolean {
  return TOURNAMENTS.some((t) => d >= CalendarEngine.addDays(t.start, -7) && d <= t.end);
}

/** Spieltage interkontinentaler Wettbewerbe (Klub-WM …) eines Vereins in dieser Saison, mit Reiseabstand. */
export function icBusyDays(g: Game, id: string): Set<string> {
  const out = new Set<string>();
  for (const ev of icStateOf(g)?.events ?? []) {
    if (ev.season !== g.season || !ev.teams.includes(id)) continue;
    for (const m of ev.matches) {
      for (let k = -MODERN_RULES.icGap; k <= MODERN_RULES.icGap; k++) out.add(CalendarEngine.addDays(m.date, k));
    }
  }
  return out;
}

// -----------------------------------------------------------------------------
// Comeback („Halb historisch“)
// -----------------------------------------------------------------------------
const REASONS = [
  'Ein Sportsender sucht für die Winterpause Live-Fußball und hat mit dem Fußballbund einen Versuch vereinbart.',
  'In einer großen Fan-Umfrage wünschen sich viele den „Budenzauber“ zurück – die Hallenbetreiber reagieren.',
  'Ein Veranstalterverbund bietet den Vereinen Turniere für Nachwuchs und Rotationsspieler an – mit Startgeld und Fernsehen.',
  'Nach einer Serie ausverkaufter Hallen-Legendenspiele wagen die Veranstalter wieder Turniere mit Profis.',
];

/**
 * Anfang November vor dem Aufbau des Winters (game/indoorGame.ts `setupIndoorWinter`):
 * Nach 2004 entscheidet sich bei „Halb historisch“, ob der Hallenfußball (wieder) zurückkehrt.
 * Bedingung: Die Winterpause der eigenen Liga ist lang genug für Turniere neben der Vorbereitung.
 * Liefert true, wenn in diesem Winter ein Comeback beginnt.
 */
export function decideRevival(g: Game, winterYear: number, ligaBreakDays: number, today: string): boolean {
  if (indoorModeOf(g) !== 'semi' || !modernIndoor(winterYear) || revivalActive(g, winterYear)) return false;
  const st = indoorState(g);
  const r = st.revival;
  const lastEnd = r?.ended ?? INDOOR_LAST_WINTER;
  const quiet = winterYear - lastEnd;
  if (quiet < 3) return false; // nach einem Ende (bzw. 2004) erst ein paar Winter Ruhe
  if (ligaBreakDays < MODERN_RULES.minBreakDays + MODERN_RULES.prepDays) return false; // kein Platz im Kalender
  const rng = mulberry32(hashStr(`indoor-revival|${winterYear}|${g.managedClubId}`));
  // Annahme: anfangs selten, mit den Jahren etwas häufiger (Nostalgie, neue Sender); ein zweiter Anlauf seltener.
  const p = Math.min(0.14, 0.05 + 0.004 * Math.min(20, quiet)) * (r ? 0.7 : 1);
  if (rng() >= p) return false;
  st.revival = { since: winterYear, demand: 45, stage: 1, count: (r?.count ?? 0) + 1 };
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'media', from: 'Sportpresse',
    subject: r ? 'Der Hallenfußball versucht es noch einmal' : 'Comeback in der Halle: Hallenturniere kehren zurück',
    shortText: 'In diesem Winter gibt es wieder Hallen-Cups – eingepasst in die kurze Winterpause.',
    bodyText: `${REASONS[Math.floor(rng() * REASONS.length)]}\n\n`
      + 'Die Turniere liegen in der Winterpause zwischen dem letzten Spiel des Jahres und der Vorbereitung auf die Rückrunde. '
      + 'Viele Vereine schicken Nachwuchs und Rotationsspieler, kaum ein Spitzenverein seine Stammelf. '
      + 'Laufen die Hallen voll und sagen wenige Vereine ab, wächst das Comeback – bis zu einem Hallenfinale. '
      + 'Bleiben die Hallen leer, schläft es wieder ein.',
  }));
  return true;
}

/**
 * Nach dem Winter (game/indoorGame.ts `finishWinter`): Nachfrage fortschreiben. Gut besetzte
 * Turniere und deine Zusagen heben sie, Ausfälle und Absagen senken sie; Gewöhnung zehrt jedes Jahr.
 */
export function updateRevival(g: Game, cur: IndoorWinter, today: string): void {
  if (!revivalActive(g, cur.winterYear)) return;
  const r = indoorState(g).revival!;
  const mid = g.managedClubId;
  const all = [...cur.tournaments, ...(cur.masters ? [cur.masters] : [])];
  const held = all.filter((t) => t.done && t.result).length;
  const missed = all.length - held;
  const ownYes = all.filter((t) => t.own && t.own !== 'decline').length;
  const ownNo = all.filter((t) => t.own === 'decline').length;
  const rng = mulberry32(hashStr(`indoor-demand|${cur.winterYear}|${mid}`));
  const age = cur.winterYear - r.since;
  r.demand = Math.max(0, Math.min(100, Math.round(r.demand + 7 * held - 12 * missed + 5 * ownYes - 4 * ownNo - 3 - age + (rng() - 0.5) * 18)));
  const before = r.stage;
  if (r.stage === 1 && r.demand >= 70 && age >= 1) r.stage = 2;
  else if (r.stage === 2 && r.demand < 45) r.stage = 1;
  if (r.demand <= 15) {
    r.ended = cur.winterYear;
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'media', from: 'Sportpresse', subject: 'Das Hallen-Comeback schläft wieder ein',
      shortText: 'Zu wenige Zuschauer, zu viele Absagen: Im nächsten Winter gibt es keine Hallenturniere.',
      bodyText: 'Die Veranstalter ziehen sich zurück. Die Winterpause ist kurz, die Vereine schonen ihre Spieler, '
        + 'und die Hallen blieben zu oft halb leer. Ob der Hallenfußball noch einmal zurückkommt, ist offen.',
    }));
  } else if (r.stage !== before) {
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'media', from: 'Sportpresse',
      subject: r.stage === 2 ? 'Das Hallenfinale kehrt zurück' : 'Kein Hallenfinale mehr – nur noch Hallen-Cups',
      shortText: r.stage === 2 ? 'Die Hallen waren voll: Im nächsten Winter qualifizieren sich die Besten wieder für ein Finale.'
        : 'Die Resonanz hat nachgelassen. Im nächsten Winter gibt es nur einzelne Hallen-Cups.',
      bodyText: r.stage === 2
        ? 'Volle Hallen, gute Einschaltquoten: Der Fußballbund richtet im nächsten Winter wieder ein Hallenfinale aus. '
          + 'Wer sich über die Turniere qualifiziert, spielt an einem Wochenende in der Winterpause um den Titel.'
        : 'Die Begeisterung hat nachgelassen. Das Hallenfinale fällt im nächsten Winter weg, einzelne Hallen-Cups bleiben.',
    }));
  }
}

/** Kurzer Text zum Stand des Hallenfußballs nach 2004 (Wettbewerbe › Halle). */
export function revivalNote(g: Game, winterYear: number): string | null {
  const mode = indoorModeOf(g);
  if (!modernIndoor(winterYear) || mode === 'historic') return null;
  if (mode === 'always') return 'Hallenturniere gibt es in deinem Spiel durchgängig – eingepasst in die kurze Winterpause, oft mit Nachwuchs und Rotation.';
  const r = indoorState(g).revival;
  if (revivalActive(g, winterYear)) return `Der Hallenfußball ist seit ${r!.since - 1}/${String(r!.since % 100).padStart(2, '0')} zurück – ${r!.stage === 2 ? 'mit Hallenfinale' : 'mit einzelnen Hallen-Cups'}.`;
  return 'Hallenturniere gibt es derzeit nicht. In deinem Spiel können sie zurückkehren, wenn Nachfrage entsteht.';
}

/** Neues Spiel: Wahl merken (game/newGame.ts). */
export function initIndoorMode(g: Game, mode: IndoorMode | undefined): void {
  if (mode && mode !== 'historic') indoorState(g).mode = mode;
  syncIndoorMode(g);
}
