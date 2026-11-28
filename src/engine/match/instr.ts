// =============================================================================
// Einzelanweisungen und Gegenspieler im Fokus in der Match-Engine
// (Regeln: engine/playerInstr.ts). Alles hier ist so gebaut, dass ohne Anweisung
// exakt die alten Zahlen herauskommen: Faktoren 1, Verschiebungen 0, keine
// zusätzlichen Zufallszahlen. Größenordnung: ein Spieler verschiebt seine eigenen
// Aktionen um grob 10–25 %, nicht das Spiel.
//   setInstr   je Mannschaft nach den Rollen (state.ts refresh): Anweisungen je Spieler,
//              Beteiligung (aF/dF/pF), Energie (xd), Mannschafts-Summen (Wege, Pressing, Lücken)
//   linkMarks  beide Mannschaften: Manndecker ↔ direkter Gegenspieler, Fokus ↔ Bewacher
//   aiFocus    KI-Trainer nehmen gelegentlich den klar besten Offensivspieler in den Fokus
//   kleine Abfragen für attack.ts / actions.ts / sim.ts (passBiasI, dBias, foulF …)
// =============================================================================
import type { OppFocus } from '../../types';
import { directOpponent, focusMarker, focusParts, instrDrain, markerDrain, MAN_TIGHT, resolveInstr } from '../playerInstr';
import type { MatchSim } from './sim';
import { fieldPlayers, onPitch, tacticsOf, type TeamState } from './state';
import type { MPlayer } from './types';

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** Güte −1 … +1 um einen soliden Erstligaspieler. */
const q = (v: number, ref = 64) => clamp((v - ref) / 12, -1, 1);
const passQ = (m: MPlayer) => { const a = m.p.attributes; return q(a.passing * 0.55 + a.vision * 0.3 + a.decisions * 0.15); };

/** Anweisungen der Spieler auf dem Platz setzen; `bySlot` = Spieler-ID → Slot (nur eigener Verein). */
export function setInstr(t: TeamState, bySlot: Record<string, string> | null): void {
  const user = t.own ? tacticsOf(t)?.playerInstr : undefined;
  let dr = 0, st = 0, press = 0, gap = 0, foul = 0, any = false, marks = false;
  for (const m of onPitch(t)) {
    const u = user && bySlot ? user[bySlot[m.id] ?? ''] : undefined;
    // Neu bestimmen nur, wenn sich Rolle, Position oder die Wahl des Nutzers geändert hat
    const key = u ? `${m.roleKey}|${u.pa}${u.dr}${u.sh}${u.ls}${u.ru}${u.po}${u.pr}${u.tk}${u.mk}` : m.roleKey ?? '';
    const gk = m.group === 'GK';
    if (m.insKey !== key) {
      m.insKey = key;
      const n = resolveInstr(u, m.role, m.pos, t.year) ?? undefined;
      m.ins = n;
      if (!n) { m.aF = m.dF = m.pF = m.xd = 1; m.iu = undefined; }
      else {
        // Beteiligung: Frei = öfter vorn dabei, seltener hinten; Halten umgekehrt. Mehr anlaufen = mehr Balleroberungen.
        m.aF = gk ? 1 : 1 + (n.po > 0 ? 0.15 : n.po < 0 ? -0.2 : 0);
        m.dF = gk ? 1 : (1 + (n.po > 0 ? -0.15 : n.po < 0 ? 0.12 : 0)) * (1 + 0.2 * n.pr);
        m.pF = gk ? 1 : 1 - 0.12 * n.ru;
        m.xd = instrDrain(n, gk);
        // Anteil an Angriff / Kontrolle / Abwehr der Mannschaft (team.ts computeUnits)
        m.iu = !n.po ? undefined : gk ? (n.po > 0 ? [1, 1.3, 1] : [1, 0.8, 1]) : n.po > 0 ? [1.12, 1.03, 0.88] : [0.9, 1, 1.08];
      }
    }
    const i = m.ins;
    if (!i) continue;
    any = true;
    if (gk) continue;
    dr += i.dr; st += i.ru; press += i.pr; foul += i.tk;
    gap += (i.po > 0 ? 0.03 : i.po < 0 ? -0.015 : 0) + (i.pr > 0 ? 0.012 : 0);
    if (i.mk > 0) marks = true;
  }
  t.insAny = any;
  t.rDr = 1 + 0.04 * dr;
  t.rSt = 1 + 0.05 * st;
  t.foulF = 1 + 0.03 * foul;
  t.manMarks = marks;
  if (!any) return;
  // Mannschaft: Anlaufen aller zusammen ≈ gut eine halbe Pressing-Stufe; freie Rollen/Anlaufen öffnen Räume für Konter.
  t.plan.pressBias += 0.012 * press;
  if (gap) t.mods = { ...t.mods, exposed: t.mods.exposed * clamp(1 + gap, 0.9, 1.25) };
  const gkI = onPitch(t).find((m) => m.group === 'GK')?.ins;
  if (gkI?.po) t.plan.sweep = gkI.po > 0 ? Math.max(t.plan.sweep, 0.08) : t.plan.sweep * 0.5;
}

/** Gilt für diese Mannschaft ein Fokus? (KI: eigene Wahl; eigener Verein: Taktik.) */
const focusOf = (t: TeamState): OppFocus | undefined => t.focus ?? (t.own ? tacticsOf(t)?.oppFocus : undefined);
export const wantsMarks = (t: TeamState): boolean => !!t.manMarks || !!focusOf(t);

function clearMarks(t: TeamState): void {
  for (const m of t.players) { m.mkF = 1; m.md = 1; m.hurtF = 1; m.mkT = 0; m.mkH = 0; m.mkBy = undefined; m.mkOn = undefined; }
  t.loose = 0; t.hardBy = undefined;
}
function mark(T: TeamState, marker: MPlayer, x: MPlayer, tight: number, hard: number): void {
  marker.mkOn = x; marker.md *= markerDrain(tight, hard);
  x.mkBy = marker; x.mkT = tight; x.mkH = hard;
  x.mkF = 1 - 0.25 * tight;            // seltener am Ball
  if (hard) { x.md *= 1.05; x.hurtF = 1.2; T.hardBy = marker; }
  T.loose += 0.015 * tight; // Raum an anderer Stelle
}
/** Zuordnungen beider Mannschaften neu bestimmen (nach Wechseln/Umstellungen; nur wenn jemand deckt). */
export function linkMarks(H: TeamState, A: TeamState): void {
  clearMarks(H); clearMarks(A);
  for (const [T, O] of [[H, A], [A, H]] as const) {
    const own = fieldPlayers(T), opp = fieldPlayers(O);
    const takenOwn = new Set<string>(), takenOpp = new Set<string>();
    const f = focusOf(T);
    const x = f ? opp.find((m) => m.id === f.playerId) : undefined;
    if (f && x) {
      const mk = focusMarker(x.pos, own);
      if (mk) { const { tight, hard } = focusParts(f.mode); mark(T, mk, x, tight, hard); takenOwn.add(mk.id); takenOpp.add(x.id); }
    }
    if (T.manMarks) for (const m of own) {
      if (!m.ins?.mk || takenOwn.has(m.id)) continue;
      const o = directOpponent(m.pos, opp, takenOpp);
      if (o) { mark(T, m, o, MAN_TIGHT, 0); takenOwn.add(m.id); takenOpp.add(o.id); }
    }
    if (T.loose > 0.08) T.loose = 0.08;
  }
}

function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}
/** Wie gern ein Trainerstil einen Gegenspieler aus dem Spiel nimmt. */
const FOCUS_P: Record<string, number> = { defensiv: 0.5, konter: 0.4, ausgewogen: 0.25, offensiv: 0.12 };
/**
 * KI-Trainer: Fokus auf den klar besten Offensivspieler des Gegners (auch gegen den Nutzer) – gelegentlich,
 * nach Trainerstil. Fest aus Startwert und Verein, ohne die Zufallsfolge des Spiels zu berühren.
 */
export function aiFocus(sim: MatchSim, T: TeamState, O: TeamState): void {
  if (T.own || T.human) return;
  const off = fieldPlayers(O).filter((m) => m.group === 'ATT' || m.pos === 'OM');
  if (off.length < 2) return;
  let best = off[0], sum = 0;
  for (const m of off) { sum += m.base; if (m.base > best.base) best = m; }
  const rest = (sum - best.base) / (off.length - 1);
  if (best.base < 70 || best.base - rest < 5) return;
  const style = T.club.coach?.style ?? 'ausgewogen';
  const key = `${sim.seed}|${T.club.id}`;
  if (hash01(`${key}|f`) >= (FOCUS_P[style] ?? 0.25) * (best.base - rest >= 9 ? 1.4 : 1)) return;
  const r = hash01(`${key}|m`);
  const hardP = style === 'defensiv' ? 0.2 : style === 'konter' ? 0.35 : 0.25;
  T.focus = { playerId: best.id, mode: r < hardP ? 'hard' : r < hardP + 0.25 ? 'both' : 'tight' };
}

// --- Abfragen für die Szenen (ohne Anweisung: 0 bzw. 1) -------------------------------
/** Passspiel: riskant kostet Sicherheit (weniger mit gutem Passspiel/Übersicht), sicher bringt sie. */
export const passBiasI = (m: MPlayer): number => { const i = m.ins; return !i || !i.pa ? 0 : i.pa > 0 ? -0.25 + 0.15 * passQ(m) : 0.2; };
/** Riskantes Passspiel/freie Rolle des Passgebers: mehr Großchancen (nur wer es kann), sicher: weniger. */
export const bigI = (m: MPlayer): number => {
  const i = m.ins;
  if (!i) return 0;
  return (i.pa > 0 ? 0.035 + 0.045 * passQ(m) : i.pa < 0 ? -0.04 : 0) + (i.po > 0 ? 0.02 * q((m.p.attributes.flair + m.p.attributes.vision) / 2) : 0);
};
/** Güte der Chance nach einem riskanten Steilpass (Faktor). */
export const steilQ = (m: MPlayer): number => { const i = m.ins; return !i || !i.pa ? 1 : i.pa > 0 ? 1.05 + 0.05 * passQ(m) : 0.96; };
/** Gewicht als Steilpassgeber / Läufer in die Tiefe / Dribbler (Faktor). */
export const steilPassF = (m: MPlayer): number => (m.ins ? 1 + 0.3 * m.ins.pa : 1);
export const runF = (m: MPlayer): number => (m.ins ? 1 + 0.35 * m.ins.ru : 1);
export const dribF = (m: MPlayer): number => (m.ins ? 1 + 0.3 * m.ins.dr : 1);
/** Fernschüsse: wie oft er aus der Distanz abzieht (Faktor auf die Neigung). */
export const longF = (m: MPlayer): number => (m.ins ? 1 + 0.4 * m.ins.ls : 1);
/** Schüsse: selbst abschließen statt ablegen – Faktor auf „legt ab/bricht ab“ und Güte des erzwungenen Abschlusses. */
export const layF = (m: MPlayer): number => (m.ins ? 1 - 0.4 * m.ins.sh : 1);
export const shotQ = (m: MPlayer): number => (m.ins ? 1 - 0.1 * m.ins.sh : 1);
/** „Schüsse: selten“ – legt er aus guter Lage ab? (Zufallszahl nur mit dieser Anweisung.) */
/** „Schüsse: oft“ – er zieht auch aus bedrängter Lage noch ab (schwacher Abschluss statt Ballverlust). */
export const forcesShot = (sim: MatchSim, m: MPlayer): boolean => !!m.ins && m.ins.sh > 0 && sim.rng() < 0.22;
export const laysOff = (sim: MatchSim, m: MPlayer): boolean => !!m.ins && m.ins.sh < 0 && sim.rng() < 0.4;
/** Abseits: wer oft in die Tiefe startet, steht öfter im Abseits (Faktor). */
export const offF = (m: MPlayer): number => (m.ins ? 1 + 0.12 * m.ins.ru : 1);
/** Vorteil des Verteidigers im Zweikampf (Logit): hart/fair, mehr/weniger anlaufen, Bewachung des Gegenspielers. */
export function dBias(def: MPlayer, att: MPlayer): number {
  let b = def.ins ? 0.12 * def.ins.tk + 0.06 * def.ins.pr : 0;
  if (att.mkBy === def) b += att.mkT * (0.25 + (def.p.attributes.marking - 62) / 100 * 0.3) + 0.1 * att.mkH;
  return b;
}
/** Bewacher eines Angreifers, wenn er auf dem Platz steht (übernimmt das Duell meist selbst). */
export const markerOf = (sim: MatchSim, att: MPlayer): MPlayer | undefined => {
  const m = att.mkBy;
  return m && m.onPitch && sim.rng() < 0.45 + 0.35 * att.mkT ? m : undefined;
};
/** Foulneigung eines Verteidigers gegen diesen Angreifer (Faktor). */
export const foulF = (def: MPlayer, att?: MPlayer): number => (def.ins ? 1 + 0.25 * def.ins.tk : 1) * (att && att.mkBy === def ? 1 + 0.5 * att.mkH : 1);
/** Kartenrisiko eines Spielers (Faktor auf die Schwere des Fouls). */
export const cardF = (m: MPlayer): number => (m.ins ? 1 + 0.25 * m.ins.tk : 1) * (m.mkOn && m.mkOn.mkH ? 1.2 : 1);
/** Torwart weit vor dem Tor (mitspielen) ist für Distanzschüsse anfälliger, auf der Linie sicherer (Faktor). */
export const gkLongF = (keeper: MPlayer | undefined): number => (keeper?.ins ? 1 + 0.08 * keeper.ins.po : 1);
/** Torwart: Anteil langer Bälle vom Torwart (sicher = flach auf die Abwehr, riskant = lang nach vorn). */
export const gkKickF = (keeper: MPlayer): number => (keeper.ins ? 1 + 0.3 * keeper.ins.pa : 1);
