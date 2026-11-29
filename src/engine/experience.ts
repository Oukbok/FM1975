// =============================================================================
// ERFAHRUNG (Wunsch Pascal): wächst mit Pflichtspielen, wirkt auf die Konstanz
// (Streuung der Tagesform, match/skills.ts `dayForm`) und in wichtigen Spielen
// leicht auf die Leistung (Nervenstärke unter Druck, `nerveF`). Sinkt nie.
// -----------------------------------------------------------------------------
// Ziel (Messung `EXP=1 node scripts/sim.mjs 40`, docs/research/experience.md):
// ein Stammspieler mit vielen Spielen erreicht 90+ etwa mit 30–33, Routiniers mit
// Länderspielen/Europapokal/Turnieren früher (≈ 28–30), Reservisten selten,
// Jugendliche nie hoch.
// - Pflichtspiele: BASE × Spielanteil × Bedeutung des Wettbewerbs × Alter × Luft nach oben
//   × Vielfalt. Jung (≤ 21) zählt jedes Spiel 1,4-fach, ab 32 nur 0,85-fach.
//   Aufruf match/finish.ts (volle Engine) und engine/euroLight.ts (Europapokal im Hintergrund).
// - Bedeutung `COMP`: Liga 1, Pokal 1,15, Supercup 1,2, Europapokal 1,6, Relegation 1,8,
//   Weltpokal/Klub-WM 1,8; Länderspiele `intlExperience` (game/national/nationalGame.ts),
//   Turnierspiele (WM/EM) 1,6-fach.
// - Vielfalt (Wunsch Pascal: in verschiedenen Wettbewerben gespielt zu haben): jeder
//   Wettbewerb, in dem ein Spieler je eingesetzt wurde, setzt ein Bit in
//   `development.expComps`. Erster Einsatz = einmaliger Zuschlag `DEBUT`, danach zählt
//   jedes Spiel × (1 + VARIETY × Wettbewerbe über zwei hinaus).
// - Titel `titleExperience` (game/clubRecords.ts recordSeasonEnd) für alle mit Einsätzen.
// - Erzeugung `initialExperience` (playerFactory): Alter UND Stärke – ein 28-jähriger
//   Weltklassespieler hat eine ganz andere Laufbahn hinter sich als ein Ergänzungsspieler.
// Bruchteile sammeln sich in `development.expProg`, die Attribut-Zahl bleibt ganzzahlig.
// Herkunft der Saison (Anzeige im Profil) in `seasonStats.xp` (Hundertstel je Quelle `XP_SRC`).
// =============================================================================
import type { Player } from '../types';

/** Wettbewerbe für die Erfahrung (Match-Engine kennt nur Liga/Pokal/Europapokal). */
export type XpComp = 'Liga' | 'Pokal' | 'Europapokal' | 'Relegation' | 'Supercup' | 'Weltpokal';
type XpKind = XpComp | 'Länderspiel' | 'Turnier';

const COMP: Record<XpComp, number> = { Liga: 1, Pokal: 1.15, Supercup: 1.2, Europapokal: 1.6, Relegation: 1.8, Weltpokal: 1.8 };
const BIT: Record<XpKind, number> = { Liga: 1, Pokal: 2, Europapokal: 4, Länderspiel: 8, Turnier: 16, Relegation: 32, Supercup: 64, Weltpokal: 128 };
/** Einmaliger Zuschlag beim ersten Einsatz in einem Wettbewerb (Erfahrungspunkte vor „Luft nach oben“). */
const DEBUT: Record<XpKind, number> = { Liga: 0, Pokal: 0.5, Europapokal: 2, Länderspiel: 2, Turnier: 3, Relegation: 1.5, Supercup: 1, Weltpokal: 2 };
const BASE = 0.225;
const VARIETY = 0.08;
const ROOM = 116;

/** Quellen in `seasonStats.xp` (Reihenfolge = Index). */
export const XP_SRC = ['Liga', 'Pokal', 'Europapokal', 'Länderspiele', 'Turniere', 'Relegation', 'Supercup', 'Weltpokal', 'Titel', 'Neue Wettbewerbe'] as const;
const SRC_OF: Record<XpKind, number> = { Liga: 0, Pokal: 1, Europapokal: 2, Länderspiel: 3, Turnier: 4, Relegation: 5, Supercup: 6, Weltpokal: 7 };
const TITLE_SRC = 8, DEBUT_SRC = 9;

type Dev = Player['development'] & { expProg?: number; expComps?: number };

/** Bruchteile sammeln, ganze Punkte aufs Attribut; Herkunft der Saison mitschreiben. */
function grant(p: Player, gain: number, src: number): void {
  const a = p.attributes;
  const exp = a.experience ?? 50;
  if (exp >= 99 || !(gain > 0)) return;
  const dev = p.development as Dev;
  const prog = (dev.expProg ?? 0) + gain;
  const whole = Math.floor(prog);
  dev.expProg = Math.round((prog - whole) * 1000) / 1000;
  if (whole > 0) a.experience = Math.min(99, exp + whole);
  const s = p.seasonStats as (Player['seasonStats'] & { xp?: number[] }) | undefined;
  if (s) { const xp = (s.xp ??= []); while (xp.length <= src) xp.push(0); xp[src] += Math.round(gain * 100); }
}

const ageF = (p: Player) => (p.age <= 21 ? 1.4 : p.age <= 23 ? 1.2 : p.age >= 32 ? 0.85 : 1);
const room = (p: Player) => Math.max(0.05, 1 - (p.attributes.experience ?? 50) / ROOM);

/**
 * Bekannte Wettbewerbe. Fehlt das Feld (alter Spielstand, erzeugter Spieler), wird es aus der
 * Laufbahn abgeleitet – ohne Zuschlag: wer schon Spiele/Länderspiele hat, kennt Liga und Pokal.
 */
function compsOf(p: Player): number {
  const dev = p.development as Dev;
  if (dev.expComps != null) return dev.expComps;
  let m = 0;
  if ((p.careerStats?.appearances ?? 0) > 0 || p.age >= 22) m |= BIT.Liga | BIT.Pokal;
  if ((p.intl?.caps ?? 0) > 0) m |= BIT.Länderspiel;
  if (p.intl?.tourn?.length) m |= BIT.Turnier;
  dev.expComps = m;
  return m;
}

/** Zahl der Wettbewerbe, in denen der Spieler eingesetzt wurde (Anzeige im Profil). */
export function experienceComps(p: Player): XpKind[] {
  const m = (p.development as Dev).expComps ?? 0;
  return (Object.keys(BIT) as XpKind[]).filter((k) => m & BIT[k]);
}

const bits = (m: number) => { let n = 0; for (let x = m; x; x &= x - 1) n++; return n; };

/** Wettbewerb vermerken (Erstzuschlag) und Vielfalt-Faktor liefern. */
function note(p: Player, kind: XpKind): number {
  const m = compsOf(p);
  const b = BIT[kind];
  if (!(m & b)) {
    (p.development as Dev).expComps = m | b;
    if (DEBUT[kind] > 0) grant(p, DEBUT[kind] * Math.max(0.3, room(p) * 1.4), DEBUT_SRC);
  }
  return 1 + VARIETY * Math.max(0, bits(m | b) - 2);
}

/** Erfahrung bei der Erzeugung: Laufbahnjahre × Niveau (Stärke), gesättigt. Kein Zufall außer `noise`. */
export function initialExperience(age: number, overall: number, noise: number): number {
  const q = Math.max(0, Math.min(1, (overall - 45) / 40));
  // Spitzenspieler (q nahe 1) haben fast immer Länderspiele/Europapokal hinter sich (Messung
  // docs/research/experience.md): ihr Laufbahntempo steigt überproportional, Mittelmaß wie bisher.
  const raw = Math.max(0, age - 17) * (2 + 3 * q + 7 * q * q * q);
  return Math.round(5 + 90 * (1 - Math.exp(-raw / 55)) + noise);
}

/** Länderspiele: `apps` Einsätze, `starter` = in der Startelf, `tournament` = WM/EM. */
export function intlExperience(p: Player, apps: number, starter: boolean, tournament = false): void {
  if (apps <= 0) return;
  const kind: XpKind = tournament ? 'Turnier' : 'Länderspiel';
  if (tournament) note(p, 'Länderspiel');
  const v = note(p, kind);
  grant(p, apps * (starter ? 0.5 : 0.22) * (tournament ? 1.6 : 1) * ageF(p) * room(p) * v, SRC_OF[kind]);
}

const TITLE: Record<string, number> = { meister: 3, ec: 3, pokal: 2, cwc: 2, uefa: 2, ddr: 2 };
/** Titel: Spieler mit Einsätzen in der Saison sammeln Erfahrung (Stammspieler mehr). */
export function titleExperience(players: Player[], kind: string): void {
  const v = TITLE[kind];
  if (!v) return;
  for (const p of players) {
    const apps = p.seasonStats?.appearances ?? 0;
    if (apps >= 3) grant(p, (apps >= 15 ? v : v / 2) * Math.max(0.3, room(p) * 1.4), TITLE_SRC);
  }
}

/** Pflichtspiel: `minutes` Einsatzminuten in Wettbewerb `competition`. */
export function addExperience(p: Player, minutes: number, competition: XpComp, pressure = 0): void {
  if (minutes <= 0) return;
  const share = Math.min(1, minutes / 90);
  const v = note(p, competition);
  grant(p, BASE * share * COMP[competition] * (1 + pressure * 0.3) * ageF(p) * room(p) * v, SRC_OF[competition]);
}

/** Angezeigter Name einer Quelle (neutrale Namen, data/neutralNames.ts: Supercup → Gipfelpokal, Weltpokal → Transatlantik-Pokal). */
const XP_SRC_LABEL: Partial<Record<(typeof XP_SRC)[number], string>> = { Supercup: 'Gipfelpokal', Weltpokal: 'Transatlantik-Pokal' };

/** Erfahrung dieser Saison je Quelle (Profil): [angezeigte Quelle, Punkte] absteigend, nur > 0. */
export function seasonExperience(p: Player): [string, number][] {
  const xp = (p.seasonStats as (Player['seasonStats'] & { xp?: number[] }) | undefined)?.xp ?? [];
  return xp.map((v, i) => [XP_SRC_LABEL[XP_SRC[i]] ?? XP_SRC[i], v / 100] as [string, number]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
}
