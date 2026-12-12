// =============================================================================
// ROLLEN IM KADER — Spielablauf (eigener Verein; KI vereinfacht)
// -----------------------------------------------------------------------------
// Rechnung: engine/squadRoles.ts. Hier:
//   • `roleDemandFor` – Forderung eines Spielers bei einem Verein (Konkurrenz aus
//     dem Kader, Leistung aus Messung/Saisonstatistik/letzter Station, Charakter)
//     für den Verhandlungstisch (game/contractTalk.ts, game/contractView.ts).
//   • `ensureRoles` – jeder eigene Profi hat eine Rolle (Migration alter Stände,
//     Neuzugänge ohne Verhandlung, Hochgezogene): vom Trainer zugeteilt (`auto`).
//   • `setRole` – vereinbarte Rolle aus Verhandlung/Gespräch (Zusage).
//   • `rolesDaily` – täglich zählen (Vereinsspiele aus den Startelf-Zuwächsen
//     des Kaders, entschuldigt = verletzt/gesperrt/abgestellt), montags
//     Zufriedenheit nachführen (→ Vertragszufriedenheit, Wechselwunsch),
//     2. Januar Mahnung bei Zusagen, 29.6. Saisonbilanz mit Folgen;
//     beim Saisonwechsel neue Messung, zugeteilte Rollen neu.
//   • `aiRoleMissed` – KI-Vereine: Leistungsträger ohne Spielzeit wollen weg.
// Optionales Feld `Player.role` (nur eigener Verein), keine Rolle = alter Stand.
// =============================================================================
import { makeMessage, pushMessage } from '../engine/messages';
import { personaOf } from '../engine/persona';
import {
  deriveRole, isRolePromise, type PlayerRole, roleAt, roleNeed, roleDemand, type RoleDemand, roleIdx, type RoleKey, roleLabel, type RolePerf,
  roleSatTarget, roleShare, roleVerdict, ROLE_MIN_GAMES, squadSpot,
} from '../engine/squadRoles';
import type { Club, Player, Position } from '../types';
import { GROUP_OF, type PosGroup } from '../engine/aiManager';
import { getFormation } from '../data/formations';
import { resolveLineup } from '../engine/match/team';
import { eraRules } from '../engine/match/era';
import { moraleJolt } from './moraleJolt';
import type { Game } from './state';
import type { SPStatus } from './seasonPromisesGame';
import { isHumanClub } from './humanData';
import { personOf } from './person';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const pct = (x: number) => `${Math.round(x * 100)} %`;
const seasonYear = (s: string) => Number(s.slice(0, 4));

/** Profikader eines Vereins (ohne Jugend). */
function squadOf(g: Game, club: Club): Player[] {
  return club.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p && !p.isYouth);
}

/** Stammplätze je Positionsgruppe aus der Formation des Vereins. */
export function startersOf(club: Club | undefined): Partial<Record<PosGroup, number>> | undefined {
  const f = club?.tactics?.formation ? getFormation(club.tactics.formation) : undefined;
  if (!f) return undefined;
  const out: Partial<Record<PosGroup, number>> = {};
  for (const s of f.slots) { const k = GROUP_OF[s.position as Position]; if (k) out[k] = (out[k] ?? 0) + 1; }
  return out;
}

/** Saisonjahr (Bankrollen nach Auswechselregel). */
export const roleYear = (g: Game): number => seasonYear(g.season);

function potOf(p: Player): number {
  return Math.max(p.overall, p.development?.basePotential ?? p.development?.potentialAbility ?? p.overall);
}

/** Leistung für die Forderung: laufende Messung, sonst Saisonstatistik, sonst letzte Station. */
export function rolePerfOf(g: Game, p: Player): RolePerf | undefined {
  const r = p.role;
  if (r && r.season === g.season) {
    const s = roleShare(r.c);
    if (s.avail >= ROLE_MIN_GAMES) return { games: s.avail, apps: s.apps, minShare: s.minShare, rating: p.seasonStats.ratedMatches ? p.seasonStats.averageRating : 0, when: 'Diese Saison' };
  }
  const last = r?.h?.[r.h.length - 1];
  if (last && last[0] === seasonYear(g.season) - 1) return { games: 30, apps: Math.round(last[2] * 0.3), minShare: last[2] / 100, rating: 0, when: 'Letzte Saison' };
  const st = p.seasonStats;
  const played = g.table?.rows?.[0]?.played ?? 0;
  if (st && st.appearances >= 6 && played >= 8) {
    const games = Math.max(st.appearances, Math.round(played * 1.1));
    return { games, apps: st.appearances, minShare: clamp(st.minutesPlayed / (games * 90), 0, 1), rating: st.ratedMatches ? st.averageRating : 0, when: 'Diese Saison' };
  }
  const prev = p.history?.stations?.[p.history.stations.length - 1];
  if (prev && prev.appearances > 0) return { games: 34, apps: prev.appearances, minShare: clamp(prev.appearances / 34 * 0.85, 0, 1), rating: prev.averageRating || 0, when: 'Letzte Saison' };
  return undefined;
}

/** Was er bei `club` als Rolle fordert (Verhandlung). `stammW` = Gewicht der alten Zusage „Stammplatz“. */
export function roleDemandFor(g: Game, p: Player, club: Club, stammW = 0): RoleDemand {
  const squad = squadOf(g, club).filter((x) => x.id !== p.id);
  const pe = personaOf(p);
  return roleDemand({
    age: p.age, overall: p.overall, pot: potOf(p), spot: squadSpot(p, squad, startersOf(club)), year: roleYear(g),
    pe: { ehrgeiz: pe.ehrgeiz, loyalitaet: pe.loyalitaet, geld: pe.geld, rampenlicht: pe.rampenlicht },
    perf: rolePerfOf(g, p), current: p.clubId === club.id ? p.role?.r : undefined, stammW,
  });
}

/** Rolle, die die Lage im eigenen Kader gerade hergibt. */
export function baseRoleOf(g: Game, p: Player, club = g.clubs[p.clubId]): RoleKey {
  if (!club) return 'backup';
  return deriveRole({ age: p.age, overall: p.overall, pot: potOf(p) }, squadSpot(p, squadOf(g, club), startersOf(club)));
}

// -----------------------------------------------------------------------------
// Zuteilung durch den Trainer (Wunsch Pascal: eine gesunde Mannschaft hat kaum Unzufriedene)
// -----------------------------------------------------------------------------
/**
 * Plan des Trainers für einen gesunden Kader: Startelf + Bank, wie sie am Spieltag aufgestellt
 * würden (dieselbe Aufstellung wie die Engine `resolveLineup` – Formation, Eignung, Meldeliste,
 * Ausländergrenze), aber ohne Verletzungen/Sperren und mit voller Frische. Je Verein und Tag
 * zwischengespeichert.
 */
interface SquadPlan { xi: Set<string>; bench: string[]; key: string }
const PLAN = new WeakMap<Club, SquadPlan>();
export function squadPlanOf(g: Game, club: Club): SquadPlan {
  const squad = squadOf(g, club);
  const key = `${g.calendar.currentDate}|${squad.map((p) => `${p.id}:${p.overall}`).join(',')}|${club.tactics?.formation ?? ''}`;
  const c = PLAN.get(club);
  if (c && c.key === key) return c;
  const year = roleYear(g);
  const fit: Record<string, Player> = {};
  for (const p of squad) fit[p.id] = { ...p, injury: null as unknown as Player['injury'], suspensionMatches: 0, availability: 'available', frische: 100 } as Player;
  const human = isHumanClub(g, club.id) && !(g as Game & { simAutoManage?: boolean }).simAutoManage && (club.tactics?.startingXI?.length ?? 0) >= 11;
  const lu = resolveLineup(club, fit, human, eraRules(year).benchSize, { year, league: true, plan: true });
  const plan: SquadPlan = { xi: new Set(lu.xi.map((x) => x.p.id)), bench: lu.bench.map((p) => p.id), key };
  PLAN.set(club, plan);
  return plan;
}

/**
 * Rolle, die der Trainer zuteilt (`auto`): Startelf → Stammspieler (Starspieler, wenn er klar
 * herausragt), die ersten Einwechselspieler der Bank (so viele, wie gewechselt werden darf) →
 * Einwechselspieler, übrige Bank und Kader → Ersatzspieler; junge Talente mit Luft nach oben →
 * Perspektivspieler. So passt die Erwartung zu den Minuten, die der Trainer tatsächlich vergibt.
 */
export function plannedRoleOf(g: Game, p: Player, club = g.clubs[p.clubId]): RoleKey {
  if (!club) return 'backup';
  const plan = squadPlanOf(g, club);
  const year = roleYear(g);
  const gk = p.naturalPosition === 'TW';
  let r: RoleKey;
  if (plan.xi.has(p.id)) {
    const lage = baseRoleOf(g, p, club);
    r = lage === 'star' ? 'star' : 'key';
  } else {
    const field = plan.bench.filter((id) => g.players[id]?.naturalPosition !== 'TW');
    const i = gk ? -1 : field.indexOf(p.id);
    const subs = eraRules(year).maxSubs;
    r = i >= 0 && i < subs ? 'sub' : 'backup';
  }
  // Perspektivspieler nur, wer im Spieltagskader steht – Einsätze zum Lernen gibt es nur von der Bank.
  if (r === 'sub' && p.age <= 21 && potOf(p) >= p.overall + 5) r = 'prospect';
  return r;
}

function freshRole(p: Player, r: RoleKey, src: PlayerRole['src'], date: string, season: string): PlayerRole {
  const st = p.seasonStats;
  return { r, src, on: date, season, c: [0, 0, 0, 0, 0], l: [st?.appearances ?? 0, st?.starts ?? 0, st?.minutesPlayed ?? 0], sat: 62 };
}

/** Vereinbarte Rolle setzen (Verhandlung/Gespräch = Zusage, `auto` = Trainer). Messung läuft weiter. */
export function setRole(g: Game, p: Player, r: RoleKey, src: PlayerRole['src'], date = g.calendar.currentDate): void {
  const old = p.role;
  if (old && old.season === g.season) { old.r = r; old.src = src; old.on = date; old.out = undefined; return; }
  p.role = { ...freshRole(p, r, src, date, g.season), h: old?.h, w: old?.w, sat: old?.sat ?? 62 };
}

/** Jeder eigene Profi bekommt eine Rolle (alte Spielstände, Neuzugänge ohne Verhandlung). Abgänge verlieren sie. */
export function ensureRoles(g: Game, today = g.calendar.currentDate): void {
  const club = g.clubs[g.managedClubId];
  if (!club) return;
  for (const p of squadOf(g, club)) if (!p.role) p.role = freshRole(p, plannedRoleOf(g, p, club), 'auto', today, g.season);
}

/** Migration beim Laden (idempotent). */
export function migrateRoles(g: Game): void {
  dropForeignRoles(g);
  ensureRoles(g);
}

/** Rollen gibt es nur im eigenen Profikader: Abgänge (Verkauf, Leihe, Jugend) verlieren sie. */
function dropForeignRoles(g: Game): void {
  for (const p of Object.values(g.players)) if (p.role && (!isHumanClub(g, p.clubId) || p.isYouth)) delete p.role;
}

// -----------------------------------------------------------------------------
// Tageslauf
// -----------------------------------------------------------------------------
/** Täglich nach den Spielen: zählen, montags Zufriedenheit, 2.1. Mahnung, 29.6. Bilanz. */
export function rolesDaily(g: Game, today: string): void {
  const club = g.clubs[g.managedClubId];
  if (!club) return;
  dropForeignRoles(g);
  ensureRoles(g, today);
  const squad = squadOf(g, club);
  // Saisonwechsel: neue Messung; zugeteilte Rollen nach der neuen Lage.
  for (const p of squad) {
    const r = p.role!;
    if (r.season === g.season) continue;
    const keepPromise = r.src !== 'auto';
    const next = keepPromise ? r.r : plannedRoleOf(g, p, club);
    p.role = { ...freshRole(p, next, keepPromise ? r.src : 'auto', today, g.season), h: r.h, w: r.w?.slice(-8), sat: Math.round((r.sat + 62) / 2), on: keepPromise ? r.on : today };
  }
  // Vereinsspiele seit gestern: Startelf-Zuwächse des Kaders ÷ 11.
  let startsDelta = 0;
  const deltas = new Map<string, [number, number, number]>();
  for (const p of squad) {
    const r = p.role!, st = p.seasonStats;
    const d: [number, number, number] = [st.appearances - r.l[0], st.starts - r.l[1], st.minutesPlayed - r.l[2]];
    if (d[0] < 0 || d[1] < 0 || d[2] < 0) { r.l = [st.appearances, st.starts, st.minutesPlayed]; continue; }
    deltas.set(p.id, d);
    startsDelta += d[1];
  }
  const games = Math.round(startsDelta / 11);
  if (games > 0) {
    for (const p of squad) {
      const r = p.role!, d = deltas.get(p.id);
      if (!d) continue;
      const missed = Math.max(0, games - d[0]);
      const excused = missed > 0 && (!!p.injury || p.suspensionMatches > 0 || p.availability !== 'available') ? missed : 0;
      r.c = [r.c[0] + games, r.c[1] + excused, r.c[2] + d[1], r.c[3] + d[2], r.c[4] + d[0]];
    }
  }
  for (const p of squad) { const st = p.seasonStats; p.role!.l = [st.appearances, st.starts, st.minutesPlayed]; }
  const md = today.slice(5);
  // Monatlich: zugeteilte Rollen nach der aktuellen Lage im Kader (Zugänge, Entwicklung, Formation).
  // Steigt die Rolle, beginnt die Messung neu (die Erwartung gilt ab der neuen Rolle, nicht rückwirkend).
  if (today.slice(8) === '01') for (const p of squad) {
    const r = p.role!;
    if (r.src !== 'auto') continue;
    const b = plannedRoleOf(g, p, club);
    if (b === r.r) continue;
    if (roleIdx(b) > roleIdx(r.r)) { const st = p.seasonStats; r.c = [0, 0, 0, 0, 0]; r.l = [st.appearances, st.starts, st.minutesPlayed]; }
    r.r = b; r.on = today;
  }
  if (new Date(`${today}T00:00:00Z`).getUTCDay() === 1) weeklyRoles(g, club, squad, today);
  if (md === '01-02') midSeasonReminders(g, squad, today);
  if (md === '06-29') settleRoles(g, club, squad, today);
}

/**
 * Gehaltsneid 0..1 (Wunsch Pascal 12/2026): Gehalt gegen den Kader-Trend für seine Stärke
 * (log. Gehalt ~ Stärke, kleinste Quadrate über den Profikader). Ab 15 % unter dem Trend
 * beginnt der Neid, bei 45 % darunter ganz. Junge bis 21 vergleichen kaum.
 */
export function wageEnvyOf(p: Player, squad: Player[]): number {
  const w = p.contract?.weeklyWage ?? 0;
  if (w <= 0 || p.age <= 21) return 0;
  const pts = squad.filter((x) => (x.contract?.weeklyWage ?? 0) > 0 && x.age > 18).map((x) => [x.overall, Math.log(x.contract.weeklyWage)] as const);
  if (pts.length < 8) return 0;
  const mx = pts.reduce((s, q) => s + q[0], 0) / pts.length, my = pts.reduce((s, q) => s + q[1], 0) / pts.length;
  const sxx = pts.reduce((s, q) => s + (q[0] - mx) ** 2, 0);
  const b = sxx > 0 ? pts.reduce((s, q) => s + (q[0] - mx) * (q[1] - my), 0) / sxx : 0;
  const fair = Math.exp(my + b * (p.overall - mx));
  const below = 1 - w / fair;
  return clamp((below - 0.15) / 0.3, 0, 1);
}

/** Zufriedenheit mit der Rolle (Zielwert, Gründe) für Anzeige und Wochenlauf. */
export function roleSatOf(g: Game, p: Player, club = g.clubs[g.managedClubId]) {
  const r = p.role;
  if (!r) return null;
  const pe = personaOf(p);
  const base = baseRoleOf(g, p, club);
  const share = roleShare(r.c);
  const t = roleSatTarget({
    role: r.r, share, rating: p.seasonStats.ratedMatches ? p.seasonStats.averageRating : 0, rated: p.seasonStats.ratedMatches,
    base, promised: isRolePromise(r.src), pe: { ehrgeiz: pe.ehrgeiz, loyalitaet: pe.loyalitaet }, age: p.age, year: roleYear(g), gk: p.naturalPosition === 'TW',
    wageEnvy: club ? wageEnvyOf(p, squadOf(g, club)) : 0, geld: pe.geld,
  });
  return { ...t, share, base };
}

function weeklyRoles(g: Game, club: Club, squad: Player[], today: string): void {
  for (const p of squad) {
    const r = p.role!;
    const t = roleSatOf(g, p, club);
    if (!t) continue;
    r.sat = Math.round(clamp(r.sat + (t.value - r.sat) * 0.25, 0, 100));
    (r.w ??= []).push(r.sat);
    if (r.w.length > 26) r.w.splice(0, r.w.length - 26);
    // Vertragszufriedenheit folgt langsam (Verlängerungsbereitschaft, Angebote anderer Vereine).
    if (t.share.avail >= 4) p.contract.satisfaction = Math.round(clamp((p.contract.satisfaction ?? 60) + (r.sat - 60) * 0.03, 0, 100) * 10) / 10;
    // Wechselwunsch: lange verärgert, ehrgeizig oder wenig gebunden.
    const pe = personaOf(p);
    if (r.sat < 25 && t.share.avail >= 12 && r.out !== g.season && pe.ehrgeiz >= 55 && pe.loyalitaet < 60 && p.age >= 20 && p.age <= 33) {
      r.out = g.season;
      moraleJolt(g, p, -5, `Unzufrieden mit dem Kaderstatus (${roleLabel(r.r)})`, today);
      pushMessage(personOf(g).messages, makeMessage({
        date: today, category: 'contract', from: p.fullName, relatedId: p.id,
        subject: `${p.lastName} ist mit seinem Kaderstatus unzufrieden`,
        shortText: `Er spielt ${pct(t.share.minShare)} der möglichen Minuten – als ${roleLabel(r.r)} erwartet er ${pct(roleNeed(r.r, roleYear(g)))}.`,
        bodyText: `${p.fullName}: „Als ${roleLabel(r.r)} habe ich mehr erwartet. Ich spiele ${pct(t.share.minShare)} der Minuten, die ich hätte spielen können. So kann es nicht weitergehen.“\n\nEr denkt über einen Wechsel nach: Seine Vertragszufriedenheit sinkt, Angebote anderer Vereine wird er sich anhören, und über eine Verlängerung redet er ungern. Ein Gespräch über seinen Kaderstatus (Kader › Kader, Spielergespräch) oder mehr Einsätze helfen.`,
      }));
    }
  }
}

function midSeasonReminders(g: Game, squad: Player[], today: string): void {
  for (const p of squad) {
    const r = p.role!;
    if (!isRolePromise(r.src) || r.mid === g.season) continue;
    const s = roleShare(r.c);
    const need = roleNeed(r.r, roleYear(g), p.naturalPosition === 'TW');
    if (s.avail < 8 || s.minShare >= need * 0.8) continue;
    r.mid = g.season;
    p.contract.satisfaction = clamp((p.contract.satisfaction ?? 60) - 4, 0, 100);
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'contract', from: p.fullName, relatedId: p.id,
      subject: `${p.lastName} erinnert an den zugesagten Kaderstatus`,
      shortText: `Zugesagt: ${roleLabel(r.r)} (${pct(need)} der Minuten). Bisher: ${pct(s.minShare)}.`,
      bodyText: `„Du hast mir zugesagt, dass ich ${roleLabel(r.r)} bin. Bisher habe ich ${pct(s.minShare)} der möglichen Minuten gespielt.“ Bis zum Saisonende braucht er mindestens ${pct(need * 0.85)} – sonst gilt die Zusage als gebrochen.`,
    }));
  }
}

/** Saisonbilanz am 29.6.: Verlauf, Folgen bei Zusagen. */
function settleRoles(g: Game, club: Club, squad: Player[], today: string): void {
  const yr = seasonYear(g.season);
  let broken = 0;
  for (const p of squad) {
    const r = p.role!;
    if (r.h?.some((x) => x[0] === yr)) continue;
    const s = roleShare(r.c);
    const v = roleVerdict(r.r, s, yr, p.naturalPosition === 'TW');
    (r.h ??= []).push([yr, roleIdx(r.r), Math.round(s.minShare * 100), Math.round(s.startShare * 100), r.sat, v === 'excused' ? 0 : v === 'kept' ? 1 : isRolePromise(r.src) ? 2 : 3]);
    if (r.h.length > 8) r.h.splice(0, r.h.length - 8);
    if (!isRolePromise(r.src) || v === 'excused') continue;
    if (v === 'kept') {
      personOf(g).promiseTrust = clamp((personOf(g).promiseTrust ?? 70) + 2, 0, 100);
      r.sat = clamp(r.sat + 5, 0, 100);
      moraleJolt(g, p, 3, `Zusage eingehalten: ${roleLabel(r.r)}`, today);
      continue;
    }
    broken++;
    personOf(g).promiseTrust = clamp((personOf(g).promiseTrust ?? 70) - 8, 0, 100);
    p.contract.satisfaction = clamp((p.contract.satisfaction ?? 60) - 15, 0, 100);
    r.sat = clamp(r.sat - 10, 0, 100);
    moraleJolt(g, p, -12, `Zusage gebrochen: ${roleLabel(r.r)}`, today);
    const pe = personaOf(p);
    const out = pe.loyalitaet < 55 || pe.ehrgeiz >= 65;
    if (out) r.out = g.season;
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'contract', from: p.fullName, relatedId: p.id,
      subject: `Zusage nicht gehalten: ${p.lastName} als ${roleLabel(r.r)}`,
      shortText: `${pct(s.minShare)} der möglichen Minuten statt mindestens ${pct(roleNeed(r.r, roleYear(g)) * 0.85)}.`,
      bodyText: `${p.fullName}: „Ich sollte ${roleLabel(r.r)} sein. Gespielt habe ich ${pct(s.minShare)} der Minuten, die möglich waren.“\n\nSeine Zufriedenheit und Moral sinken${out ? ', er will den Verein verlassen' : ''}. Deine Glaubwürdigkeit sinkt auf ${personOf(g).promiseTrust}. Der Kaderstatus bleibt für die neue Saison vereinbart – oder du sprichst mit ihm darüber.`,
    }));
  }
  if (broken >= 2) for (const p of squad) if (p.role && isRolePromise(p.role.src)) p.contract.satisfaction = clamp((p.contract.satisfaction ?? 60) - 2, 0, 100);
}

// -----------------------------------------------------------------------------
// Kabine & KI
// -----------------------------------------------------------------------------
/** Faktor „Rolle“ für die Moral (engine/dressingRoom.ts `moraleTarget`), null = keine Rolle. */
export function roleMoraleOf(p: Player): { sat: number; label: string } | null {
  const r = p.role;
  if (!r || r.season === undefined) return null;
  const s = roleShare(r.c);
  if (s.avail < 4) return null;
  return { sat: r.sat, label: `Kaderstatus ${roleLabel(r.r)}` };
}

/**
 * KI-Vereine (vereinfacht, ohne gespeicherte Rolle): Leistungsträger, die laut Lage im
 * Kader Stammspieler wären, aber kaum spielen, wollen weg (→ Transferliste).
 */
export function aiRoleMissed(p: Player, squad: Player[]): boolean {
  if (p.age < 22 || p.age > 31 || p.injury) return false;
  if ((p.development.recentMinutes ?? 0) >= 120) return false;
  const pe = personaOf(p);
  if (pe.ehrgeiz < 55) return false;
  const base = deriveRole({ age: p.age, overall: p.overall }, squadSpot(p, squad));
  return roleIdx(base) >= roleIdx('key');
}

/** Nächste bzw. vorige Stufe (Perspektivspieler nur bis 21). */
export function roleStep(r: RoleKey, dir: 1 | -1, age: number): RoleKey {
  let i = roleIdx(r) + dir;
  if (roleAt(i) === 'prospect' && age > 21) i += dir;
  return roleAt(i);
}

/**
 * Stand einer Rollen-Zusage in derselben Form wie die Versprechen zum ersten Training
 * (Kabine › Versprechen zeigt beide zusammen, game/seasonPromisesGame.ts `SPStatus`).
 */
export function rolePromiseStatus(g: Game, p: Player): SPStatus | null {
  const r = p.role;
  if (!r || !isRolePromise(r.src)) return null;
  const last = r.h?.[r.h.length - 1];
  const s = roleShare(r.c);
  const need = roleNeed(r.r, roleYear(g), p.naturalPosition === 'TW');
  const txt = `${roleLabel(r.r)}: ${s.avail ? `${pct(s.minShare)} der möglichen Minuten` : 'noch keine Spiele'}, nötig ${pct(need * 0.85)}`;
  if (last && last[0] === seasonYear(g.season) && last[5]) return { s: last[5] === 1 ? 'kept' : 'broken', text: txt };
  if (s.avail < ROLE_MIN_GAMES) return { s: 'open', text: txt };
  return { s: s.minShare >= need * 0.85 ? 'good' : 'risk', text: txt };
}
