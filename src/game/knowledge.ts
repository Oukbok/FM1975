// =============================================================================
// WISSENSSYSTEM (Wunsch Pascal: „ein einziges Wissenssystem“)
// -----------------------------------------------------------------------------
// Wie gut kennt dein Verein einen Spieler – und welche Spannen sieht man deshalb?
// EINE Quelle für jede Anzeige (Kader, Profil, Infokarte, Transfermarkt, Spielerpool,
// Spielerinfo-Box, Beobachtung, Rechtsklick-Menü, Verhandlung, Jugend fremder Vereine):
//
//   knowledgeOf(g, p)   Kenntnis 0..1
//     eigener (auch verliehener) Spieler = 1
//     fremde Spieler = Regeln aus game/playerPool.ts `knowledge` (Liga, Medien je Epoche,
//       Ruhm, Duelle der letzten drei Jahre, Scouting-Stab, Software/Abos, Scouts im
//       Ausland, laufende Verhandlung + Gesprächsrunden, Scouting-Bericht)
//   knowledgeView(g, p) Spannen für Stärke, Potenzial (Sterne) und Marktwert
//     = playerPool `estimate(zeile, k)` mit festem Schätzfehler je Spieler-ID;
//     Potenzial eigener Spieler = Spanne aus game/potentialKnowledge.ts (Scouts/Trainer-
//     team + Jahre im Verein, nach drei vollen Saisons genau); fremde volle Spieler =
//     gespeicherte Scout-Spanne (engine/scouting.ts), ab Kenntnis 0,75 auf ±0,25 verengt.
//   potentialSpan(g, p) nur die Sterne-Spanne (Viertelsterne) – dieselbe wie im Transfermarkt.
//
// Schwellen (alle auf derselben Kenntnis): Charakter-Typ ab 0,35, Charakterwerte grob ab
// 0,45 / genau ab 0,9 (game/characterView.ts), Wünsche/Haltung ab 0,55.
// Nur Anzeige: Engine und KI lesen weder Kenntnis noch Spannen (die gespeicherten
// Scout-Spannen schreibt weiterhin engine/scouting.ts bzw. game/potentialKnowledge.ts).
// =============================================================================
import type { Player } from '../types';
import type { Game } from './state';
import { estimate, knowCtx, knowledge, poolRowOf, type Estimate, type KnowCtx, type PoolRow } from './playerPool';
import { scoutRange, starRangeText } from '../engine/scouting';
import { isForeignId } from '../engine/world';
import { marketValueFor } from '../engine/clubEconomy';
import { worldClubs } from './worldPool';

/** Schwellen der Kenntnis (eine Skala für alles). */
export const KNOW = {
  /** Charakter-Typ (Persönlichkeit) im Profil und auf der Infokarte. */
  persona: 0.35,
  /** Charakterwerte grob (= „bekannt“). */
  rough: 0.45,
  /** Wünsche, Haltung und Gründe in der Verhandlung. */
  wishes: 0.55,
  /** genau bekannt */
  exact: 0.9,
} as const;

export type { Estimate, KnowCtx };

/** Gehört der Spieler zu deinem Verein (verliehene zählen mit)? */
export function isOwn(g: Game, p: Player): boolean {
  return p.clubId === g.managedClubId || p.loan?.fromClubId === g.managedClubId;
}

/** Zeile für einen vollen Spieler außerhalb des Pools (vereinslos, alte Europapokal-Kader `w_*`). */
export function rowForPlayer(g: Game, p: Player): PoolRow {
  const r = poolRowOf(g, p.id);
  if (r) return r;
  const wc = worldClubs(g).get(p.clubId);
  const year = Number(g.calendar.currentDate.slice(0, 4));
  return {
    id: p.id, kind: 'pro', name: p.fullName, clubId: p.clubId, country: wc?.country ?? 'Deutschland', level: wc?.level ?? 1, nat: p.nationality, face: p.face ?? '', age: p.age,
    born: Number(p.dateOfBirth?.slice(0, 4)) || year - p.age, pos: p.naturalPosition, ov: p.overall, pot: p.development?.potentialAbility ?? p.overall,
    value: isForeignId(p.clubId) ? marketValueFor(p, year) : p.contract?.transferValue ?? 0,
    youth: false, foot: p.preferredFoot, height: p.height, contractEnd: p.contract?.expiryDate, player: p,
  };
}

const rowOf = (g: Game, who: Player | string): PoolRow | undefined => (typeof who === 'string' ? (poolRowOf(g, who) ?? (g.players[who] ? rowForPlayer(g, g.players[who]) : undefined)) : rowForPlayer(g, who));

/** Kenntnis einer Pool-Zeile (für Listen mit einem gemeinsamen `knowCtx`). */
export function knowledgeOfRow(ctx: KnowCtx, r: PoolRow): number {
  return knowledge(ctx, r);
}

/** Kenntnis 0..1 deines Vereins über einen Spieler (Spieler oder ID, auch Weltspieler). */
export function knowledgeOf(g: Game, who: Player | string, ctx?: KnowCtx): number {
  if (typeof who !== 'string' && isOwn(g, who)) return 1;
  const r = rowOf(g, who);
  if (!r) return 0.03;
  return knowledge(ctx ?? knowCtx(g), r);
}

/** Spannen (Stärke, Potenzial, Marktwert) einer Pool-Zeile bei Kenntnis k. */
export function viewOfRow(r: PoolRow, k: number): Estimate {
  return estimate(r, k);
}

/** Kenntnis + Spannen für einen Spieler (null = weder im Pool noch als voller Spieler bekannt). */
export function knowledgeView(g: Game, who: Player | string, ctx?: KnowCtx): Estimate | null {
  const r = rowOf(g, who);
  if (!r) return null;
  // Weltspieler bleiben Weltspieler-Zeilen (auch wenn für eine Verhandlung ein voller Spieler angelegt
  // ist) – so zeigt jede Seite dieselbe Spanne wie der Spielerpool.
  const p = typeof who === 'string' ? r.player : who;
  const k = p && isOwn(g, p) ? 1 : knowledge(ctx ?? knowCtx(g), r);
  return estimate(r, k);
}

const q4 = (x: number) => Math.round(x * 4) / 4;
/** Sterne-Spanne in Viertelsternen (wie die Sterne im Transfermarkt). */
export function starSpan(e: Pick<Estimate, 'stLo' | 'stHi'>): [number, number] {
  const c = (x: number) => Math.max(0.5, Math.min(5, q4(x)));
  return [c(e.stLo), c(e.stHi)];
}

/** Potenzial einer Schätzung als Text („3,5–4,5 ★“), gerundet wie die Sterne. */
export function potentialText(e: Pick<Estimate, 'stLo' | 'stHi'>): string {
  const [a, b] = starSpan(e);
  return starRangeText(a, b);
}

/**
 * Potenzial-Spanne, die überall angezeigt wird. Ohne Spielstand (Editor, Vorschau) die
 * gespeicherte Scout-Spanne; eigener Spieler = Spanne aus potentialKnowledge.ts.
 */
export function potentialSpan(g: Game | undefined | null, p: Player): [number, number] {
  if (!g || isOwn(g, p) || !p.clubId) return scoutRange(p);
  const e = knowledgeView(g, p);
  return e ? starSpan(e) : scoutRange(p);
}

/** Kennt man den Charakter-Typ (Profil, Infokarte)? */
export function personaKnown(g: Game | undefined | null, p: Player): boolean {
  return !!g && (isOwn(g, p) || knowledgeOf(g, p) >= KNOW.persona);
}

// =============================================================================
// GESCHÄTZTE WERTE FREMDER SPIELER (Wunsch Pascal: Stärke und Attribute als Spanne, die wahre
// Zahl nicht immer in der Mitte). Eigener Kader immer genau. Breite aus der Kenntnis, Lage fest
// je Spieler + Wert (`spanAround` in playerPool.ts); bei steigender Kenntnis schrumpft die Spanne
// um die wahre Zahl. Für die Anzeige gibt `shownPlayer` eine Lese-Sicht des Spielers zurück:
// `overall`, `attributes` und `positionRatings` liefern dort die Mitte der Spanne – so sortieren,
// färben und vergleichen alle Bausteine nach der Schätzung, nie nach dem wahren Wert. Die Spannen
// selbst liefern `ovSpan`/`attrSpan`/`suitSpan` (für Sicht und echten Spieler gleich).
// Schreiben geht an den echten Spieler durch; die Sicht nie speichern oder an die Engine geben.
// =============================================================================
import type { Position, PlayerAttributes } from '../types';
import { h01, spanAround, type Span } from './playerPool';
import { positionSuitability } from '../engine/positions';
import { skillOf } from '../engine/positionSkill';
import { ATTR_CLASS, CLASS_RULE, FAMILIARITY, OV_EXACT, SCALE_JITTER, THR_JITTER, THR_MAX } from '../data/attrKnowledge';
export type { Span };

/**
 * Erkenntnis-Regel je Spieler und Attribut (Wunsch Pascal: sichtbare Werte wie Abschluss/Tempo
 * schneller genau als Ausdauer/Konzentration): Schwelle `thr` (ab hier genau) und Breite `scale`
 * aus der Attributklasse (data/attrKnowledge.ts) mit festem Zufall je Spieler. Breite =
 * scale × (thr − k)/(thr − 0,03), also monoton fallend in k und ab `thr` genau.
 */
export function attrRule(id: string, key: keyof PlayerAttributes): { thr: number; scale: number } {
  const c = CLASS_RULE[ATTR_CLASS[key] ?? 'mittel'];
  const thr = Math.min(THR_MAX, Math.max(0.5, c.thr + (h01(`${id}|kt|${key}`) - 0.5) * 2 * THR_JITTER));
  const scale = c.scale * (1 + (h01(`${id}|ks|${key}`) - 0.5) * 2 * SCALE_JITTER);
  return { thr, scale };
}
/** Regel der Positionsvertrautheit (Nebenpositionen) je Spieler und Position. */
export function famRule(id: string, pos: Position): { thr: number; scale: number } {
  const thr = Math.min(THR_MAX, Math.max(0.5, FAMILIARITY.thr + (h01(`${id}|ft|${pos}`) - 0.5) * 2 * THR_JITTER));
  return { thr, scale: FAMILIARITY.scale * (1 + (h01(`${id}|fs|${pos}`) - 0.5) * 2 * SCALE_JITTER) };
}

export interface KnownPlayer {
  k: number;
  /** Talent im eigenen Jugendcamp (Schätzung der Trainer vor Ort) */
  camp?: true;
  ov: Span;
  attr(key: keyof PlayerAttributes): Span;
  /** Eignung für eine Position (Stammposition = Spanne der Stärke, wenn gleich). */
  suit(pos: Position): Span;
  /** Positionsvertrautheit 0–100 (Stammposition genau). */
  fam(pos: Position): Span;
}

/**
 * Talente in den eigenen Jugendcamps (Wunsch Pascal 12/2026: „es soll immer ein gewisser Gamble
 * sein, was man bekommt“): bis zur Übernahme nie genau. Stärke ±3 bis ±5 (Breite 6–10 fest je
 * Spieler), Einzelwerte breiter nach Klasse (sichtbar 10–14, mittel 14–18, verdeckt 18–24),
 * Lage der Spanne fest je Spieler und Wert – der echte Wert liegt nicht immer in der Mitte.
 * Die Vorschau aus game/youthCamps.ts `campKidPreview` meldet sich hier über `markCampGuess` an.
 */
const CAMP_GUESS = new WeakSet<Player>();
export const markCampGuess = (p: Player): void => { CAMP_GUESS.add(p); };
/** Camp-Talent (Vorschau oder seine Lese-Sicht)? Profil: kein Vertrag, keine Rückennummer. */
export const isCampGuess = (p: Player): boolean => CAMP_GUESS.has(p) || SPANS.get(p)?.camp === true;
const CAMP_ATTR_W: Record<string, [number, number]> = { sichtbar: [10, 14], mittel: [14, 18], verdeckt: [18, 24] };
function campSpans(p: Player): KnownPlayer {
  const id = `camp|${p.id}`;
  const wide = (key: string, [a, b]: [number, number]) => a + Math.round(h01(`${id}|w|${key}`) * (b - a));
  // k = 0,03 und Schwelle 0,97: Breite der Spanne = `scale` (playerPool `spanWidth`)
  const around = (key: string, v: number, w: number, min = 1, max = 99) => spanAround(id, key, v, 0.03, w, min, max, 0.97);
  const ovW = wide('ov', [6, 10]);
  return {
    k: 0.03, camp: true,
    ov: around('ov', p.overall, ovW, 20, 99),
    attr: (key) => around(`a|${key}`, p.attributes[key] ?? 0, wide(`a|${key}`, CAMP_ATTR_W[ATTR_CLASS[key] ?? 'mittel'])),
    fam: (pos) => (pos === p.naturalPosition ? exactSpan(skillOf(p, pos)) : around(`f|${pos}`, skillOf(p, pos), wide(`f|${pos}`, [14, 18]), 0, 100)),
    // Stammposition = Spanne der Stärke (wie bei fremden Spielern)
    suit: (pos) => (pos === p.naturalPosition ? around('ov', p.overall, ovW, 20, 99) : around(`pos|${pos}`, positionSuitability(p, pos), wide(`pos|${pos}`, [8, 12]))),
  };
}

const exactSpan = (v: number): Span => { const t = Math.round(v); return { lo: t, hi: t, mid: t, exact: true }; };
const SPANS = new WeakMap<object, KnownPlayer>();
const VIEWS = new WeakMap<Player, { key: string; view: Player }>();

/** Spannen für einen fremden Spieler (null = eigener Spieler, ohne Spielstand oder genau bekannt). */
export function knownSpans(g: Game | undefined | null, p: Player): KnownPlayer | null {
  if (g && CAMP_GUESS.has(p)) return campSpans(p);
  if (!g || isOwn(g, p) || !p.clubId) return null;
  const v = knowledgeView(g, p);
  if (!v) return null;
  const k = v.k;
  const ov: Span = { lo: v.ovLo, hi: v.ovHi, mid: v.ov, exact: v.ovLo === v.ovHi };
  if (ov.exact && k >= 0.97) return null;
  return {
    k, ov,
    attr: (key) => { const r = attrRule(p.id, key); return spanAround(p.id, `a|${key}`, p.attributes[key] ?? 0, k, r.scale, 1, 100, r.thr); },
    fam: (pos) => {
      const v = skillOf(p, pos);
      if (pos === p.naturalPosition) return exactSpan(v);
      const r = famRule(p.id, pos);
      return spanAround(p.id, `f|${pos}`, v, k, r.scale, 0, 100, r.thr);
    },
    suit: (pos) => {
      const t = positionSuitability(p, pos);
      return pos === p.naturalPosition && t === Math.round(p.overall) ? spanAround(p.id, 'ov', p.overall, k, 20, 20, 99, OV_EXACT) : spanAround(p.id, `pos|${pos}`, t, k, 20, 1, 99);
    },
  };
}

/**
 * Lese-Sicht eines Spielers für die Anzeige: eigener (oder genau bekannter) Spieler = er selbst,
 * fremder = Proxy mit geschätzten Werten (Mitte der Spannen). Je Spieler und Tag zwischengespeichert.
 */
export function shownPlayer(g: Game | undefined | null, p: Player): Player {
  if (!g || !p) return p;
  if (SPANS.has(p)) return p; // schon eine Sicht
  const key = `${g.calendar.currentDate}|${g.managedClubId}|${p.clubId}`;
  const c = VIEWS.get(p);
  if (c && c.key === key) return c.view;
  const kp = knownSpans(g, p);
  if (!kp) { VIEWS.set(p, { key, view: p }); return p; }
  const attrs = new Proxy(p.attributes, {
    get: (t, prop, r) => (typeof prop === 'string' && typeof (t as unknown as Record<string, unknown>)[prop] === 'number' ? kp.attr(prop as keyof PlayerAttributes).mid : Reflect.get(t, prop, r)),
  });
  const ratings = new Proxy(p.positionRatings ?? {}, {
    get: (t, prop, r) => (typeof prop === 'string' && typeof (t as Record<string, unknown>)[prop] === 'number' ? kp.suit(prop as Position).mid : Reflect.get(t, prop, r)),
  });
  const view = new Proxy(p, {
    get: (t, prop, r) => (prop === 'overall' ? kp.ov.mid : prop === 'attributes' ? attrs : prop === 'positionRatings' ? ratings : Reflect.get(t, prop, r)),
    set: (t, prop, v) => Reflect.set(t, prop, v),
  });
  SPANS.set(view, kp);
  VIEWS.set(p, { key, view });
  return view;
}

/** Spannen einer Sicht (null = genau: eigener Spieler oder genau bekannt). */
export const spansOf = (p: Player): KnownPlayer | null => SPANS.get(p) ?? null;
/** Ist die Anzeige dieses Spielers eine Schätzung? */
export const isEstimated = (p: Player): boolean => SPANS.has(p);

/** Stärke als Spanne (Sicht oder Spieler mit Spielstand). */
export function ovSpan(p: Player, g?: Game | null): Span {
  const kp = spansOf(g ? shownPlayer(g, p) : p);
  return kp ? kp.ov : exactSpan(p.overall);
}
/** Attribut als Spanne. */
export function attrSpan(p: Player, key: keyof PlayerAttributes, g?: Game | null): Span {
  const kp = spansOf(g ? shownPlayer(g, p) : p);
  return kp ? kp.attr(key) : exactSpan(p.attributes[key] ?? 0);
}
/** Eignung für eine Position als Spanne. */
export function suitSpan(p: Player, pos: Position, g?: Game | null): Span {
  const kp = spansOf(g ? shownPlayer(g, p) : p);
  return kp ? kp.suit(pos) : exactSpan(positionSuitability(p, pos));
}
/** Positionsvertrautheit als Spanne (Stammposition und eigene Spieler genau). */
export function famSpan(p: Player, pos: Position, g?: Game | null): Span {
  const kp = spansOf(g ? shownPlayer(g, p) : p);
  return kp ? kp.fam(pos) : exactSpan(skillOf(p, pos));
}
/** Text einer Spanne: „62–70“ bzw. „66“. */
export const spanText = (s: Span): string => (s.lo === s.hi ? String(s.lo) : `${s.lo}–${s.hi}`);
