// =============================================================================
// Seitenlinie im Textmodus: Aufwärmen (nur Ticker), Co-Trainer-Wechsel, Umstellung der
// Formation, Einzelgespräche. Nur für vom Menschen gecoachte Teams – KI-Teams
// und die Schnellsimulation nutzen nichts davon (Balance bleibt unverändert).
// =============================================================================
import type { FormationSlot } from '../../data/formations';
import { getFormation } from '../../data/formations';
import { POSITION_GROUPS } from '../../types';
import { refreshSkills } from './skills';
import { bench, lineupChanged, onPitch, type TeamState } from './state';
import { matchBase } from './team';
import type { MPlayer, PlayerTalk, Side, TalkUnit } from './types';
import type { MatchSim } from './sim';

/**
 * Aufwärmen hat keine Spielwirkung mehr (Wahl Pascal 6.12.2026: Messung ergab mit Bonus keinen
 * messbaren Unterschied, Vergessen sollte nichts kosten). Es bleibt nur die Ticker-Zeile: Der
 * Co-Trainer schickt einen Ersatz vorher los, sonst meldet `substitute` das Warmmachen selbst.
 */
export function warmUp(sim: MatchSim, side: Side, id: string, on: boolean): boolean {
  const t = sim.team(side);
  const m = bench(t).find((x) => x.id === id);
  if (!m || sim.finished || sim.phase === 'shootout') return false;
  if (on === (m.warmSince != null)) return false;
  m.warmSince = on ? sim.minute : null;
  if (on) sim.emit('warmup', { side, player: id });
  return true;
}

/** Beim Einwechseln (beide Seiten): Wer sich nicht schon warm gemacht hat, tut es im Ticker jetzt (ohne Wirkung). */
export function warmBeforeSub(sim: MatchSim, side: Side, m: MPlayer): void {
  if (sim.live && m.warmSince == null) sim.emit('warmup', { side, player: m.id }); // nur im Live-Spiel (Ticker)
  m.warmSince = null;
}

/**
 * Co-Trainer: unter dieser Energie wärmt er einen Ersatz auf, darunter wechselt er aus. An der
 * Leistungskurve (`match/fatigue.ts`) ausgerichtet: unter 65 verliert ein Spieler ≈ 3,5 % je Duell,
 * unter 55 ≈ 6,7 % und mehr, dazu steigt das Verletzungsrisiko (Feldspieler nach 90 Min. meist 45–62).
 */
export const CO_WARM_AT = 65;
export const CO_SUB_BELOW = 55;

/**
 * Co-Trainer des menschlichen Trainers (Option „Automatische Auswechslungen“):
 * wärmt bei nachlassender Energie einen Ersatz auf und wechselt Erschöpfte bzw.
 * angeschlagen Weiterspielende aus. Ausrichtung und Taktik bleiben unangetastet.
 */
export function assistantCoach(sim: MatchSim, t: TeamState): void {
  const min = sim.minute;
  if (sim.stoppage || min < 46 || min % 2 !== 0 || sim.subsLeft(t) <= 0) return;
  const cands = onPitch(t).filter((m) => m.group !== 'GK' || m.injured)
    .map((m) => ({ m, need: m.injured ? 9 : (CO_WARM_AT - m.energy) / 6 + (min >= 75 ? 0.3 : 0) }))
    .sort((a, b) => b.need - a.need);
  const c = cands[0];
  if (!c || c.need <= 0) return;
  const rep = bestWarmReplacement(sim, t, c.m);
  if (!rep) return;
  // Letzten Wechsel bis zur Schlussphase für Notfälle aufheben
  if (!c.m.injured && sim.subsLeft(t) === 1 && min < 80) return;
  if (!c.m.injured && c.m.energy >= CO_SUB_BELOW) {
    if (rep.warmSince == null) warmUp(sim, t.side, rep.id, true);
    return;
  }
  sim.substitute(t.side, c.m.id, rep.id, c.m.injured ? 'verletzt' : 'muede');
}

function bestWarmReplacement(sim: MatchSim, t: TeamState, out: MPlayer): MPlayer | undefined {
  const best = sim.bestReplacement(t, out);
  const warm = bench(t).find((b) => b.warmSince != null && (out.group === 'GK') === (b.p.naturalPosition === 'TW')
    && best && matchBase(b.p, out.pos) >= matchBase(best.p, out.pos) - 3);
  return warm ?? best;
}

/**
 * Umstellung: Formation und Slot-Belegung (Slot-ID → Spieler-ID) übernehmen.
 * Spieler auf dem Platz bekommen die Position ihres Slots; liefert die Zahl der Positionswechsel.
 */
export function reshape(sim: MatchSim, side: Side, formation: string, slots: FormationSlot[], map: Record<string, string>): number {
  const t = sim.team(side);
  if (sim.finished || sim.phase === 'shootout') return 0;
  const on = new Map(onPitch(t).map((m) => [m.id, m]));
  const clean: Record<string, string> = {};
  const used = new Set<string>();
  for (const s of slots) {
    const id = map[s.id];
    if (id && on.has(id) && !used.has(id)) { clean[s.id] = id; used.add(id); }
  }
  let moved = 0;
  for (const s of slots) {
    const m = clean[s.id] ? on.get(clean[s.id])! : null;
    if (!m || m.pos === s.position) continue;
    m.pos = s.position;
    m.group = POSITION_GROUPS[s.position];
    m.base = matchBase(m.p, s.position);
    moved++;
  }
  const changed = formation !== t.formation;
  t.formation = formation;
  t.layout = { formation, slots, map: clean };
  if (moved) lineupChanged(t);
  if (changed || moved) sim.emit('reshape', { side, value: getFormation(formation).label, detail: changed ? 'formation' : 'positions' });
  return moved;
}

/** Gruppe einer Position für die Ansprache an Mannschaftsteile (Torwart: keine). */
export function talkUnitOf(pos: string): TalkUnit | null {
  if (pos === 'TW') return null;
  if (pos === 'LIB' || pos === 'IV' || pos === 'RV' || pos === 'LV') return 'def';
  if (pos === 'DM' || pos === 'ZM' || pos === 'RM' || pos === 'LM' || pos === 'OM') return 'mid';
  return 'att';
}

/**
 * Wirkung eines Worts an einen Spieler (Faktor auf die Tagesleistung): Lob hilft Spielern, die gut
 * spielen; Fordern weckt schwache, kränkt aber starke; Beruhigen hilft Verwarnten und Nervösen;
 * Mut machen hilft Verunsicherten, die schwach spielen oder wenig Nerven haben.
 */
function talkFactor(sim: MatchSim, m: MPlayer, kind: PlayerTalk, gradeNow: number): number {
  const a = m.p.attributes;
  const r = (sim.rng() - 0.5) * 0.006;
  let f = 1;
  // Live-Note 0–10 (höher = besser, engine/match/rating.ts)
  if (kind === 'loben') f = gradeNow >= 5.8 ? 1.015 : gradeNow >= 4.2 ? 1.005 : 0.995;
  if (kind === 'fordern') f = gradeNow <= 4.2 ? 1.016 + (a.workRate ?? 50) / 10000 : gradeNow >= 6.6 ? 0.99 : 1.003;
  if (kind === 'beruhigen') f = m.yellow > 0 || (a.composure ?? 50) < 50 || sim.pressureNow() > 0.6 ? 1.012 : 1.002;
  if (kind === 'mut') f = gradeNow <= 4.6 || (a.composure ?? 50) < 45 ? 1.013 : gradeNow >= 6.4 ? 0.998 : 1.002;
  return f + r;
}

function applyTalk(sim: MatchSim, t: TeamState, m: MPlayer, kind: PlayerTalk, f: number, unit?: TalkUnit): 'gut' | 'neutral' | 'schlecht' {
  m.talked = sim.period;
  m.day = (m.day ?? 1) * f;
  t.dirty = true;
  const res = f >= 1.006 ? 'gut' : f < 0.998 ? 'schlecht' : 'neutral';
  m.talkRes = { kind, res, pct: Math.round((f - 1) * 1000) / 10, period: sim.period, ...(unit ? { unit } : {}) };
  return res;
}

/**
 * Einzelgespräch (einmal je Halbzeit und Spieler). Kleine Wirkung auf die Tagesleistung.
 * Liefert 'gut' | 'neutral' | 'schlecht'.
 */
export function playerTalk(sim: MatchSim, side: Side, id: string, kind: PlayerTalk, gradeNow: number): 'gut' | 'neutral' | 'schlecht' | null {
  const t = sim.team(side);
  const m = onPitch(t).find((x) => x.id === id);
  if (!m || sim.finished || (m.talked ?? 0) === sim.period) return null;
  const f = talkFactor(sim, m, kind, gradeNow);
  const res = f >= 1.008 ? 'gut' : f < 0.998 ? 'schlecht' : 'neutral';
  applyTalk(sim, t, m, kind, f);
  m.talkRes!.res = res;
  refreshSkills();
  sim.emit('ptalk', { side, player: id, value: kind, detail: res });
  return res;
}

/**
 * Ansprache an einen Mannschaftsteil (Halbzeit): wirkt auf jeden Spieler dieses Teils wie ein
 * Einzelgespräch, aber nur zu 60 % (ein Wort an viele trifft den Einzelnen weniger). Wer in dieser
 * Halbzeit schon einzeln angesprochen wurde, hört vor allem darauf und bleibt außen vor.
 * Liefert die Ergebnisse je Spieler.
 */
export function unitTalk(sim: MatchSim, side: Side, unit: TalkUnit, kind: PlayerTalk, gradeOf: (m: MPlayer) => number): Record<string, 'gut' | 'neutral' | 'schlecht'> {
  const t = sim.team(side);
  const out: Record<string, 'gut' | 'neutral' | 'schlecht'> = {};
  if (sim.finished) return out;
  const group = onPitch(t).filter((m) => talkUnitOf(m.pos) === unit && (m.talked ?? 0) !== sim.period);
  if (!group.length) return out;
  let sum = 0;
  for (const m of group) {
    const f = 1 + (talkFactor(sim, m, kind, gradeOf(m)) - 1) * 0.6;
    out[m.id] = applyTalk(sim, t, m, kind, f, unit);
    sum += f;
  }
  refreshSkills();
  const avg = sum / group.length;
  sim.emit('talk', { side, value: `unit:${unit}:${kind}`, detail: avg >= 1.005 ? 'gut' : avg < 0.999 ? 'schlecht' : 'neutral' });
  return out;
}
