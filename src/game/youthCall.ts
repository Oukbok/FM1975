// =============================================================================
// JUGENDSPIELER ZEITWEISE BEI DEN PROFIS („Verfügbar machen“, Wunsch Pascal)
// -----------------------------------------------------------------------------
// Rechtsklick auf einen eigenen Jugendspieler → „Verfügbar machen“ für 1 Spiel,
// 1, 2 oder 4 Wochen. In dieser Zeit steht er im Profikader (Kader › Kader,
// Aufstellung, Match-Engine), trainiert mit den Profis und sammelt Spielpraxis.
// Danach kehrt er von selbst in seine Jugendmannschaft zurück (Nachricht).
//
// Technik: ein Spieler steht immer in genau EINEM Topf (Spielstand-Invariante
// „nicht zugleich Profi und Jugend“). Während der Abstellung liegt er deshalb in
// `g.players` + `club.playerIds` (bleibt `isYouth`, damit Kabine/Harmonie/
// Verträge/KI-Angebote ihn wie bisher übergehen) und trägt `Player.youthCall`.
// Sein Platz in der Jugendmannschaft bleibt frei (`calledUpYouth` zählt in
// game/youthTeams.ts mit). In Jugendspielen fehlt er in dieser Zeit – doppelt
// am selben Tag kann er also nie spielen.
//
// Entwicklung: Jugendliche entwickeln sich über den Jugend-Akkumulator
// (engine/youthWeekly.ts), nicht über devPoints – die zahlt erst die
// Bewertungsrunde der Profis aus. Bei den Profis läuft deshalb sonntags dieselbe
// Jugendentwicklung mit einem Zuschlag „Training auf höherem Niveau“ +
// Spielpraxis; sehr junge/schwache Spieler können überfordert sein (kein
// Zuschlag, Moral sinkt). Die Altersgrenze der Reife (`maxRating`) bleibt – wer
// schon an ihr steht, gewinnt bei den Profis vor allem Erfahrung. Einsatzminuten
// zählen zusätzlich als devPoints (`addDevPoints`, Ursache `profi_einsatz`), die
// die erste Bewertungsrunde nach dem Hochziehen auszahlt.
//
// Spielberechtigung: in Pflichtspielen ab 17 Jahren (A-Jugend-Jahrgang), ab der
// Saison 2020/21 ab 16 (DFL-Änderung für den älteren B-Jugend-Jahrgang).
// Europapokal: nicht in der automatischen A-Liste, ab 2006 als Eigengewächs ≤ 21
// über die B-Liste (game/registrationGame.ts).
// KI-Vereine holen Talente ebenfalls hoch (game/youthProTrainingAi.ts); Mittraining ohne
// Spielberechtigung und dauerhaft: game/youthProTraining.ts.
// =============================================================================
import type { Club, Player } from '../types';
import type { Game } from './state';
import { addDaysISO } from '../engine/trainingPlan';
import { developYouthWeekly } from '../engine/youthWeekly';
import { moraleScoreOf, moraleStepOf } from '../engine/dressingRoom';
import { makeMessage, pushMessage } from '../engine/messages';
import { pruneTacticsRefs } from './tacticsRefsMigration';
import { addDevPoints } from '../engine/devLog';
import { bindRegistration, regState } from './registrationGame';
import { personOf } from './person';

export type YouthCallMode = 'spiel' | 'w1' | 'w2' | 'w4';

export interface YouthCall {
  mode: YouthCallMode;
  /** Beginn (ISO). */
  since: string;
  /** Erster Tag zurück in der Jugend (ISO); bei „1 Spiel“ Sicherheitsgrenze. */
  until: string;
  /** „1 Spiel“: Zahl der gespielten Pflichtspiele des Vereins beim Beginn. */
  m0?: number;
  /** Stand beim Beginn: Einsätze, Minuten, Stärke, Rückennummer. */
  apps0: number;
  min0: number;
  ov0: number;
  nr0?: number;
  /** Alter in der Jugend (Jahrgangsalter, steigt dort nur zum 1.7.) – bei den Profis zählt das echte Alter. */
  age0?: number;
  /** Sperre aus Jugendspielen – gilt nicht bei den Profis, nach der Rückkehr wieder. */
  sus0?: number;
  /** Minuten bis zur letzten Wochenauswertung (Spielpraxis je Woche). */
  minW?: number;
  /** Überforderte Wochen. */
  hard?: number;
}

export const YOUTH_CALL_MODES: { mode: YouthCallMode; label: string; days: number }[] = [
  { mode: 'spiel', label: '1 Spiel', days: 0 },
  { mode: 'w1', label: '1 Woche', days: 7 },
  { mode: 'w2', label: '2 Wochen', days: 14 },
  { mode: 'w4', label: '4 Wochen', days: 28 },
];
/** Höchstens so viele Jugendspieler gleichzeitig bei den Profis. */
export const YOUTH_CALL_MAX = 5;
/** „1 Spiel“ ohne Pflichtspiel in Sicht: spätestens nach so vielen Tagen zurück. */
const SPIEL_CAP_DAYS = 28;

const seasonStart = (date: string) => Number(date.slice(0, 4)) - (Number(date.slice(5, 7)) < 7 ? 1 : 0);
/** Mindestalter für Pflichtspiele der Profis (A-Jugend-Jahrgang; ab 2020/21 auch der ältere B-Jugend-Jahrgang). */
export const youthCallMinAge = (date: string) => (seasonStart(date) >= 2020 ? 16 : 17);

const dayDiff = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
/** Restdauer kurz: „1 Spiel“, „noch 9 Tage“, „letzter Tag“ (Anzeige Kader/Aufstellung/Menü). */
export function youthCallLeft(p: Player, today: string): string {
  const c = p.youthCall;
  if (!c) return '';
  if (c.mode === 'spiel') return '1 Spiel';
  const d = dayDiff(today, c.until);
  return d <= 1 ? 'letzter Tag' : `noch ${d} Tage`;
}

/** Jugendspieler des Vereins, die gerade bei den Profis sind. */
export function calledUpYouth(g: Game, club: Club | undefined = g.clubs[g.managedClubId]): Player[] {
  if (!club) return [];
  const out: Player[] = [];
  for (const id of club.playerIds) { const p = g.players[id]; if (p?.youthCall) out.push(p); }
  return out;
}

/** Gespielte Pflichtspiele des eigenen Vereins (Liga, Landespokal, Europapokal inkl. Gruppen). */
export function ownMatchesPlayed(g: Game): number {
  const me = g.managedClubId;
  let n = 0;
  for (const m of g.fixtures) if (m.involvesPlayerClub && m.status === 'finished') n++;
  const ties = (rounds: { ties?: { homeClubId: string; awayClubId: string; played: boolean; legs?: { home: string; away: string; played: boolean }[] }[]; groups?: { matches: { home: string; away: string; hg: number | null }[] }[] }[] | undefined) => {
    for (const r of rounds ?? []) {
      for (const t of r.ties ?? []) {
        if (t.legs?.length) { for (const l of t.legs) if (l.played && (l.home === me || l.away === me)) n++; }
        else if (t.played && (t.homeClubId === me || t.awayClubId === me)) n++;
      }
      for (const gr of r.groups ?? []) for (const m of gr.matches) if (m.hg != null && (m.home === me || m.away === me)) n++;
    }
  };
  ties(g.cup?.rounds as never);
  for (const c of Object.values(g.euroCups ?? {})) ties((c as { rounds?: unknown } | null)?.rounds as never);
  return n;
}

/** Grund, warum der Spieler nicht abgestellt werden kann (null = möglich). */
export function youthCallBlocker(g: Game, p: Player | undefined): string | null {
  const club = g.clubs[g.managedClubId];
  if (!p || !club || p.clubId !== club.id || !p.isYouth) return 'Nur Spieler deiner Jugend.';
  if (p.youthCall) return null;
  if (!club.youthPlayerIds.includes(p.id)) return 'Spieler nicht in der Jugend gefunden.';
  const today = g.calendar.currentDate;
  const min = youthCallMinAge(today);
  if (p.age < min) return `In Pflichtspielen der Profis erst ab ${min} Jahren spielberechtigt.`;
  if (p.injury) return 'Er ist verletzt.';
  if (calledUpYouth(g, club).length >= YOUTH_CALL_MAX) return `Höchstens ${YOUTH_CALL_MAX} Jugendspieler gleichzeitig bei den Profis.`;
  if (today >= addDaysISO(g.calendar.seasonEndDate, -1)) return 'Die Saison ist vorbei.';
  return null;
}

const setMorale = (p: Player, d: number) => {
  const before = typeof p.moraleScore === 'number' && Number.isFinite(p.moraleScore) ? p.moraleScore : moraleScoreOf(p.morale);
  const after = Math.round(Math.max(2, Math.min(98, before + d)) * 10) / 10;
  p.moraleScore = after;
  p.morale = moraleStepOf(after);
};

/** Stellt einen Jugendspieler zu den Profis ab. Rückgabe: Fehlertext oder null. */
export function callUpYouth(g: Game, id: string, mode: YouthCallMode): string | null {
  const club = g.clubs[g.managedClubId];
  const p = g.youthPlayers[id] ?? g.players[id];
  const block = youthCallBlocker(g, p);
  if (block) return block;
  const today = g.calendar.currentDate;
  const def = YOUTH_CALL_MODES.find((m) => m.mode === mode)!;
  const end = g.calendar.seasonEndDate;
  const cap = (d: string) => (d > end ? end : d);
  // Schon abgestellt: nur die Dauer ändern (ab heute neu gerechnet).
  if (p!.youthCall) {
    const c = p!.youthCall;
    c.mode = mode;
    c.until = cap(addDaysISO(today, def.days || SPIEL_CAP_DAYS));
    c.m0 = mode === 'spiel' ? ownMatchesPlayed(g) : undefined;
    return null;
  }
  moveYouthToPros(g, club, p!, mode, today);
  setMorale(p!, 6); // Stolz: Training bei den Profis
  bindRegistration(g); // sofort spielberechtigt (Meldeliste der Engine, game/registrationComps.ts)
  return null;
}

/**
 * Legt einen Jugendspieler in den Profikader (für jeden Verein – die KI nutzt das über
 * game/youthProTrainingAi.ts). Ohne Prüfung, ohne Meldeliste/Moral.
 */
export function moveYouthToPros(g: Game, club: Club, pl: Player, mode: YouthCallMode, today: string): void {
  const id = pl.id;
  const def = YOUTH_CALL_MODES.find((m) => m.mode === mode)!;
  const end = g.calendar.seasonEndDate;
  const cap = (d: string) => (d > end ? end : d);
  club.youthPlayerIds = club.youthPlayerIds.filter((x) => x !== id);
  delete g.youthPlayers[id];
  g.players[id] = pl;
  club.playerIds.push(id);
  const st = pl.careerStats;
  pl.youthCall = {
    mode, since: today, until: cap(addDaysISO(today, def.days || SPIEL_CAP_DAYS)),
    m0: mode === 'spiel' ? ownMatchesPlayed(g) : undefined,
    apps0: st?.appearances ?? 0, min0: st?.minutesPlayed ?? 0, ov0: pl.overall, nr0: pl.shirtNumber, age0: pl.age, sus0: pl.suspensionMatches || undefined, minW: st?.minutesPlayed ?? 0,
  };
  // Freie Rückennummer im Profikader (ab 1993/94 eher 30–40).
  const used = new Set(club.playerIds.filter((x) => x !== id).map((x) => g.players[x]?.shirtNumber));
  const from = seasonStart(today) >= 1993 ? 30 : 12;
  let nr = from;
  while (used.has(nr) && nr < 99) nr++;
  pl.shirtNumber = nr;
  pl.suspensionMatches = 0;
}

/** Zurück in die Jugend (Ablauf, „Zurückschicken“, Saisonende). */
export function endYouthCall(g: Game, p: Player, today: string, why: string, silent = false): void {
  const c = p.youthCall;
  const club = g.clubs[p.clubId];
  if (!c || !club) { if (c) p.youthCall = undefined; return; }
  club.playerIds = club.playerIds.filter((x) => x !== p.id);
  pruneTacticsRefs(club);
  delete g.players[p.id];
  g.youthPlayers[p.id] = p;
  if (!club.youthPlayerIds.includes(p.id)) club.youthPlayerIds.push(p.id);
  if (c.nr0 != null) p.shirtNumber = c.nr0;
  if (c.age0 != null) p.age = c.age0;
  // Sperren der Profis gelten nicht in der Jugend (und umgekehrt).
  p.suspensionMatches = c.sus0 ?? 0;
  const apps = (p.careerStats?.appearances ?? 0) - c.apps0;
  const mins = (p.careerStats?.minutesPlayed ?? 0) - c.min0;
  const ov = p.overall - c.ov0;
  // Moral: wer gespielt hat, kommt beflügelt zurück; wer nur zugesehen hat, etwas ernüchtert.
  setMorale(p, mins >= 45 ? 3 : apps > 0 ? 1 : c.mode === 'spiel' ? -1 : -3);
  p.youthCall = undefined;
  // Meldelisten sauber halten: von Hand für die Abstellung gemeldet → wieder heraus (game/registrationComps.ts).
  if (club.id === g.managedClubId) {
    const rs = regState(g);
    if (rs.league?.ids.includes(p.id)) rs.league.ids = rs.league.ids.filter((x) => x !== p.id);
    if (rs.league?.seen?.includes(p.id)) rs.league.seen = rs.league.seen.filter((x) => x !== p.id);
    if (rs.euro.includes(p.id)) rs.euro = rs.euro.filter((x) => x !== p.id);
    if (rs.euroSeen?.includes(p.id)) rs.euroSeen = rs.euroSeen.filter((x) => x !== p.id);
  }
  if (club.id === g.managedClubId) bindRegistration(g);
  if (silent) return;
  const minText = apps ? `${apps} ${apps === 1 ? 'Einsatz' : 'Einsätze'} (${mins} Minuten)` : 'kein Einsatz';
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'training', from: 'Leiter Jugendakademie', relatedId: p.id,
    subject: `${p.fullName} zurück in der Jugend`,
    shortText: `${why} Bei den Profis: ${minText}.`,
    bodyText: `${why} ${p.fullName} (${p.age} Jahre) trainiert wieder mit seiner Jugendmannschaft.\n\n`
      + `Bei den Profis: ${minText}. Stärke ${p.overall}${ov ? ` (${ov > 0 ? '+' : ''}${ov})` : ''}.`
      + (c.hard ? ' Das Tempo bei den Profis hat ihn spürbar überfordert.' : mins >= 45 ? ' Die Spielpraxis auf höherem Niveau hat ihm gutgetan.' : '')
      + `\n\nDu kannst ihn jederzeit wieder per Rechtsklick › Verfügbar machen zu den Profis holen.`,
  }));
}

/** Alle zurück (Saisonende, Vereinswechsel). */
export function returnAllYouthCalls(g: Game, why = 'Die Saison ist zu Ende.', silent = true): number {
  let n = 0;
  for (const club of Object.values(g.clubs)) {
    for (const id of [...club.playerIds]) {
      const p = g.players[id];
      if (p?.youthCall) { endYouthCall(g, p, g.calendar.currentDate, why, silent); n++; }
    }
  }
  return n;
}

/** Täglich vor dem eigenen Spiel: abgelaufene Abstellungen beenden. */
export function youthCallDaily(g: Game, today: string): void {
  const list = calledUpYouth(g);
  if (!list.length) return;
  let played: number | null = null;
  for (const p of list) {
    const c = p.youthCall!;
    if (c.mode === 'spiel') {
      played ??= ownMatchesPlayed(g);
      if (played > (c.m0 ?? 0)) { endYouthCall(g, p, today, 'Das Pflichtspiel ist vorbei.'); continue; }
    }
    if (today >= c.until) endYouthCall(g, p, today, c.mode === 'spiel' ? 'Seit Wochen kein Pflichtspiel – zurück zur Jugend.' : 'Die vereinbarte Zeit bei den Profis ist um.');
  }
}

/** Zuschlag auf das Jugendwachstum (Anteil): Training auf höherem Niveau, Spielpraxis, Überforderung. */
export function youthCallGrowth(p: Player, squadAvg: number, weekMinutes: number): { bonus: number; hard: boolean } {
  const gap = squadAvg - p.overall;
  // Mitspieler etwas besser = größter Lernreiz; zu weit weg = man läuft nur hinterher.
  let bonus = gap <= 4 ? 0.12 : gap <= 14 ? 0.25 : gap <= 22 ? 0.15 : 0.05;
  const hard = gap > 22 && (p.youthCall?.age0 ?? p.age) <= 17;
  if (hard) bonus = 0;
  bonus += 0.3 * Math.min(1, weekMinutes / 90) * (hard ? 0.5 : 1);
  return { bonus, hard };
}

/** Sonntags nach der Jugendentwicklung aller Vereine: Entwicklung der Abgestellten. */
export function youthCallWeekly(g: Game, scoutBonus = 0): void {
  // Alle Vereine: auch die KI holt Talente hoch (game/youthProTrainingAi.ts).
  for (const club of Object.values(g.clubs)) {
    const list = calledUpYouth(g, club);
    if (list.length) clubCallWeekly(g, club, list, club.id === g.managedClubId ? scoutBonus : 0);
  }
}

function clubCallWeekly(g: Game, club: Club, list: Player[], scoutBonus: number): void {
  const pros = club.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p && !p.youthCall);
  const top = pros.map((p) => p.overall).sort((a, b) => b - a).slice(0, 16);
  const avg = top.length ? top.reduce((s, v) => s + v, 0) / top.length : 60;
  for (const p of list) {
    const c = p.youthCall!;
    const minNow = p.careerStats?.minutesPlayed ?? 0;
    const week = Math.max(0, minNow - (c.minW ?? c.min0));
    c.minW = minNow;
    const { bonus, hard } = youthCallGrowth(p, avg, week);
    // Dieselbe Jugendentwicklung wie in der Akademie – nur für ihn, mit Zuschlag.
    // Mit dem Jahrgangsalter der Jugend rechnen (Reife-Grenze/Lerntempo wie in der Akademie).
    const real = p.age;
    if (c.age0 != null) p.age = c.age0;
    developYouthWeekly({ ...club, youthPlayerIds: [p.id] }, g.players, { growthBonus: Math.max(0, bonus), scoutBonus });
    p.age = real;
    // Spielpraxis bei den Profis als Entwicklungspunkte (engine/devLog.ts): ausgezahlt erst in der
    // ersten Bewertungsrunde als Profi – Jugendliche selbst wachsen über den Akkumulator oben.
    if (week > 0) addDevPoints(p, 'profi_einsatz', (hard ? 0.04 : 0.12) * Math.min(2, week / 90));
    if (hard) {
      c.hard = (c.hard ?? 0) + 1;
      setMorale(p, -2);
      addDevPoints(p, 'profi_einsatz', -0.05);
    } else if (week >= 45) setMorale(p, 1);
  }
}
