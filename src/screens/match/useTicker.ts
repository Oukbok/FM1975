// =============================================================================
// Taktgeber des Textmodus: holt Minute für Minute neue Ereignisse aus der
// Simulation, lässt den Erzähler Zeilen bauen und spielt sie mit Lesezeit ab.
// Spannungsmomente halten die Auflösung zurück; Eingriffe des Trainers werden
// sofort erzählt.
// =============================================================================
import { useCallback, useEffect, useReducer, useRef } from 'react';
import type { MatchSim } from '../../engine/match/sim';
import type { SimEvent } from '../../engine/match/types';
import { plainText, type Line, type Narrator } from '../../data/ticker/narrator';
import type { StopReason } from './board/stops';

export type TextSpeed = 'langsam' | 'normal' | 'schnell' | 'rasant';
/** Wählbare Stufen (seit 12/2026 ohne „langsam“; der Typ behält es für alte Einstellungen). */
export const SPEEDS: TextSpeed[] = ['normal', 'schnell', 'rasant'];

const TIMING: Record<TextSpeed, { base: number; perChar: number; suspense: number; quiet: number }> = {
  // Wunsch Pascal: Text muss gut lesbar sein – alle Stufen deutlich ruhiger als zuvor.
  langsam: { base: 2400, perChar: 62, suspense: 3400, quiet: 900 },
  normal: { base: 1600, perChar: 42, suspense: 2700, quiet: 550 },
  schnell: { base: 900, perChar: 24, suspense: 1800, quiet: 280 },
  rasant: { base: 320, perChar: 8, suspense: 950, quiet: 90 },
};

export interface TickerCfg {
  speed: TextSpeed; suspense: boolean;
  /** Zur Halbzeit anhalten (Wechsel-Bildschirm mit Ansprache). */
  halftimeTalk: boolean;
  /** Prüft neue Ereignisse: Grund zum Anhalten (Option) oder null. */
  stopCheck?: (evs: SimEvent[]) => StopReason | null;
}

interface TickerState {
  queue: Line[];
  history: Line[];
  /** Alle gezeigten Zeilen, älteste zuerst (Spielbericht, game/matchTicker.ts). */
  all: Line[];
  current: Line | null;
  revealing: boolean;
  score: [number, number];
  pens: [number, number] | null;
  clock: string;
  paused: boolean;
  halftimePending: boolean;
  halftimeDone: boolean;
  ended: boolean;
  /** Angehalten wegen einer Option (Grund) – der Wechsel-Bildschirm öffnet sich. */
  stop: StopReason | null;
  pendingStop: StopReason | null;
  /** Höchste bereits erzählte Ereignisnummer (Spielereignisse/Zeitleiste ohne Vorgriff). */
  shownSeq: number;
  /**
   * Letzte Ereignisnummer, deren Zeilen vollständig erzählt sind (Statistik ohne Vorgriff: ein Schuss
   * zählt erst mit seinem Ausgang, eine Ecke erst mit ihrer Ansage).
   */
  doneSeq: number;
  timer: ReturnType<typeof setTimeout> | null;
}

function clockOf(sim: MatchSim): string {
  if (sim.phase === 'halftime') return 'HZ';
  if (sim.phase === 'done') return 'Ende';
  if (sim.phase === 'shootout') return 'i. E.';
  return sim.stoppage ? `${sim.minute}+${sim.stoppage}'` : `${sim.minute}'`;
}

export function useTicker(sim: MatchSim, nar: Narrator, cfg: TickerCfg) {
  const [, force] = useReducer((x: number) => x + 1, 0);
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;
  nar.opts.suspense = cfg.suspense;
  const ref = useRef<TickerState>({
    queue: [], history: [], all: [], current: null, revealing: false, score: [0, 0], pens: null, clock: "0'",
    paused: false, halftimePending: false, halftimeDone: false, ended: false, timer: null,
    stop: null, pendingStop: null, shownSeq: 0, doneSeq: 0,
  });

  const schedule = useCallback((ms: number) => {
    const s = ref.current;
    if (s.timer) clearTimeout(s.timer);
    s.timer = setTimeout(() => tickRef.current(), ms);
  }, []);

  /** Erzählt ist alles vor der ältesten noch wartenden Zeile; ohne wartende Zeilen alles bisher Geschehene. */
  const settle = () => {
    const s = ref.current;
    let m = Infinity;
    for (const l of s.queue) if (l.seq && l.seq < m) m = l.seq;
    if (s.revealing && s.current?.seq && s.current.seq < m) m = s.current.seq;
    const last = sim.events.length ? sim.events[sim.events.length - 1].seq : 0;
    s.doneSeq = Math.max(s.doneSeq, m === Infinity ? last : m - 1);
  };

  const publish = (line: Line) => {
    const s = ref.current;
    if (line.score) s.score = line.score;
    if (line.pens) s.pens = line.pens;
    if (line.minute && line.minute !== 'i. E.') s.clock = line.minute;
    if (line.seq && line.seq > s.shownSeq) s.shownSeq = line.seq;
    s.history.unshift(line);
    s.all.push(line);
    if (s.history.length > 260) s.history.length = 260;
    settle();
  };

  const delayFor = (line: Line) => {
    const t = TIMING[cfgRef.current.speed];
    return (t.base + plainText(line.text).length * t.perChar) * (line.hold ?? 1);
  };

  const tick = () => {
    const s = ref.current;
    s.timer = null;
    if (s.paused || s.halftimePending || s.ended || s.stop) return;
    if (!s.queue.length) {
      if (sim.finished) { s.ended = true; s.clock = 'Ende'; force(); return; }
      if (s.pendingStop) { s.stop = s.pendingStop; s.pendingStop = null; force(); return; }
      if (sim.phase === 'halftime' && !s.halftimeDone) {
        s.halftimeDone = true;
        if (cfgRef.current.halftimeTalk) { s.halftimePending = true; force(); return; }
      }
      const evs = sim.step();
      const why = cfgRef.current.stopCheck?.(evs);
      if (why && !s.pendingStop) s.pendingStop = why;
      s.queue.push(...nar.narrate(evs));
      if (!s.queue.length) {
        settle();
        s.clock = clockOf(sim);
        force();
        schedule(TIMING[cfgRef.current.speed].quiet);
        return;
      }
    }
    const line = s.queue.shift()!;
    if (line.suspense) {
      if (!cfgRef.current.suspense) { tick(); return; }
      s.current = line;
      s.revealing = true;
      if (line.minute) s.clock = line.minute;
      force();
      s.timer = setTimeout(() => {
        s.revealing = false;
        publish(line);
        force();
        schedule(TIMING[cfgRef.current.speed].base * 0.9);
      }, TIMING[cfgRef.current.speed].suspense);
      return;
    }
    s.current = line;
    publish(line);
    force();
    schedule(delayFor(line));
  };
  const tickRef = useRef(tick);
  tickRef.current = tick;

  useEffect(() => {
    schedule(600);
    return () => { const s = ref.current; if (s.timer) clearTimeout(s.timer); };
  }, [schedule]);

  /** Eingriff ausführen und sofort erzählen (vor allen wartenden Zeilen). */
  const act = useCallback((fn: () => unknown) => {
    const from = sim.events.length;
    const r = fn();
    const lines = nar.narrate(sim.events.slice(from));
    const s = ref.current;
    // Angehalten (Pause/Wechsel-Bildschirm): eigene Eingriffe sofort in die Liste, sonst vor alle wartenden Zeilen.
    if (s.paused || s.halftimePending || s.stop) { for (const l of lines) if (!l.suspense) publish(l); }
    else s.queue.unshift(...lines);
    if (!s.timer && !s.paused && !s.halftimePending && !s.stop && !s.revealing) schedule(150);
    force();
    return r;
  }, [sim, nar, schedule]);

  const setPaused = useCallback((p: boolean) => {
    const s = ref.current;
    s.paused = p;
    if (!p && !s.timer && !s.revealing) schedule(200);
    force();
  }, [schedule]);

  /** Halbzeit bzw. Halt wegen einer Option beenden – weiter geht's. */
  const finishHalftime = useCallback(() => {
    const s = ref.current;
    s.halftimePending = false;
    s.stop = null;
    schedule(300);
    force();
  }, [schedule]);

  /** Bis zur nächsten Unterbrechung vorspulen (ohne Lesepausen). */
  const skip = useCallback(() => {
    const s = ref.current;
    if (s.timer) clearTimeout(s.timer);
    s.timer = null;
    s.revealing = false;
    for (const l of s.queue) if (!l.suspense) publish(l);
    s.queue = [];
    let guard = 0;
    let why: StopReason | null = s.pendingStop;
    s.pendingStop = null;
    while (!why) {
      const evs = sim.step();
      why = cfgRef.current.stopCheck?.(evs) ?? null;
      for (const l of nar.narrate(evs)) if (!l.suspense) publish(l);
      if (sim.finished || (sim.phase !== 'play' && sim.phase !== 'shootout') || guard++ >= 400) break;
    }
    if (why && !sim.finished) s.stop = why;
    if (sim.events.length) s.shownSeq = sim.events[sim.events.length - 1].seq;
    settle();
    s.score = sim.score();
    s.clock = clockOf(sim);
    s.current = s.history[0] ?? null;
    if (sim.phase === 'halftime' && !s.halftimeDone) {
      s.halftimeDone = true;
      if (cfgRef.current.halftimeTalk) s.halftimePending = true;
    }
    if (sim.finished) s.ended = true;
    force();
    if (!s.ended && !s.halftimePending && !s.stop && !s.paused) schedule(400);
  }, [sim, nar, schedule]);

  return { state: ref.current, act, setPaused, finishHalftime, skip };
}
