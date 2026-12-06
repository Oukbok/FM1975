// =============================================================================
// Taktik-Seite, Mitte: Spielfeld hochkant (eigenes Tor unten) mit den Spielern als
// Karten wie in der Aufstellung (lineup/LineupCard.tsx, darunter der Rollenname).
// Ebenen von unten nach oben: Rasen · Einzeichnungen (SVG: Weiß = Mannschaft,
// Grün = Harmonie, Orange = gewählter Spieler) · Karten · Beschriftungen, Harmonie-
// Stufen und Legenden. Ein Klick wählt einen Spieler; sein Rahmen zeigt in der Farbe
// der Eignung, wie gut er auf die Position passt (wie beim Ziehen in der Aufstellung).
// Zeichnungen: draw/team.tsx, draw/player.tsx; Beschriftungen suchen sich eine freie Stelle.
// =============================================================================
import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Player, PlayerInstrKey, Tactics } from '../../types';
import type { Formation } from '../../data/formations';
import { positionSuitability, suitabilityColor } from '../../engine/positions';
import { GRADE_LABEL } from '../../engine/harmony';
import { roleFor } from '../../engine/tacticRoles';
import type { LinkHarmony } from '../../game/harmonyGame';
import { EmptyCard, LineupCard } from '../lineup/LineupCard';
import PitchSVG from '../lineup/PitchSVG';
import { useDelayedPlayerCard } from '../playerCard/PlayerCardFloat';
import { Defs, SIGN_LABEL, SignGlyph, type Lbl, type Sign } from './draw/bits';
import { type Box, type Pt, type Size, at, clamp, exitPoint, grow, place, placeCost, r1, unit } from './draw/geo';
import { playerDraw, type SpotIn } from './draw/player';
import { teamBall, teamDef, type FocusSpot, type MarkSpot } from './draw/team';
import { instructionState } from './instructions';
import { coachHints, hintBox, hintPin, hintShapes, type Hint } from './draw/hints';
import { playerInstrState } from './playerInstructions';

export type Phase = 'ball' | 'gegen';
/** Gegenspieler im Fokus für die Zeichnung: Lage in Prozent des Felds (schon gespiegelt), Slot des Bewachers. */
export interface FocusView { name: string; mode: string; x: number; y: number; markerSlot: string | null }

interface Dim { w: number; h: number }

export function TacticPitch({ t, year, formation, players, phase, sel, onSelect, pairs, focus }: {
  t: Tactics; year: number; formation: Formation; players: Record<string, Player>;
  phase: Phase; sel: string | null; onSelect: (slotId: string) => void;
  /** Harmonie der Nachbar-Paare der Startelf (game/harmonyGame.ts `lineupHarmony`). */
  pairs: readonly LinkHarmony[];
  focus: FocusView | null;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const fieldRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size | null>(null);
  const [dims, setDims] = useState<Record<string, Dim>>({});
  const map = t.lineupMap ?? {};
  const hoverCard = useDelayedPlayerCard(false);

  // Feldgröße messen (Zeichnungen rechnen in Pixeln, damit Striche und Schrift nie verzerrt sind)
  useLayoutEffect(() => {
    const el = fieldRef.current;
    if (!el) return;
    const measure = () => { const w = el.clientWidth, h = el.clientHeight; if (w > 50 && h > 50) setSize((s) => (s && s.w === w && s.h === h ? s : { w, h })); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const face = size && size.w < 880 ? 42 : 50;
  const lift = size && fieldRef.current?.closest('[data-fs]') ? 17.6 / 15 : 1;
  const faceUp = Math.round((face * 600) / 512) - 6;
  const rolesKey = formation.slots.map((s) => `${s.id}:${s.position}:${map[s.id] ?? ''}:${t.roles?.[s.id] ?? ''}`).join('|');
  // Kartengrößen messen (Rollennamen können zweizeilig sein)
  useLayoutEffect(() => {
    const el = fieldRef.current;
    if (!el) return;
    const next: Record<string, Dim> = {};
    el.querySelectorAll<HTMLElement>('.tax-slot').forEach((n) => { next[n.dataset.slot ?? ''] = { w: n.offsetWidth, h: n.offsetHeight }; });
    setDims((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
  }, [rolesKey, size]);

  const stretch = size ? clamp(size.w / size.h / (68 / 105), 1, 1.6) : 1;
  const tKey = JSON.stringify([t.style, t.buildup, t.tempo, t.widthFocus, t.crossStyle, t.pressing, t.defensiveLine, t.offsideTrap, t.marking, t.playerInstr, t.roles]);
  const drawn = useMemo(() => {
    if (!size) return null;
    const u = unit(size);
    const st = instructionState(t, year);
    const spots: SpotIn[] = formation.slots.map((s) => {
      const c = at(size, s.x, s.y), d = dims[s.id] ?? { w: 150, h: 70 };
      return { id: s.id, x: s.x, y: s.y, gk: s.position === 'TW', c, body: { x: c.x - d.w / 2, y: c.y - d.h / 2, w: d.w, h: d.h } };
    });
    const cardOf = (sp: SpotIn): Box => ({ x: sp.body.x, y: sp.body.y - faceUp, w: sp.body.w, h: sp.body.h + faceUp });
    const cards = spots.map(cardOf);
    const me = sel ? spots.find((x) => x.id === sel) : undefined;
    const meSlot = sel ? formation.slots.find((x) => x.id === sel) : undefined;
    const v: Partial<Record<PlayerInstrKey, number>> = {};
    if (meSlot) for (const r of playerInstrState(t, meSlot.id, meSlot.position, year)) v[r.def.key] = r.opts[r.i].v;

    // Mannschaft (weiß)
    let team;
    if (phase === 'ball') team = teamBall(id, size, { buildup: st.buildup.i, tempo: st.tempo.i, width: st.width.i, cross: st.cross.i }, cards);
    else {
      const zone = st.marking.i === 1;
      const marks: MarkSpot[] = spots.filter((x) => !x.gk).map((x) => ({ id: x.id, c: x.c, card: cardOf(x) }));
      const fs: FocusSpot | null = focus ? { name: focus.name, mode: focus.mode, at: freeSpot(size, at(size, focus.x, focus.y), cards, 16 * u), marker: spots.find((x) => x.id === focus.markerSlot)?.c ?? null } : null;
      team = teamDef(id, size, { pressing: st.pressing.i, line: st.line.i, trap: st.trap.i === 1, zone }, marks, cards,
        fs, (slot) => (slot === sel && v.mk === 1 ? 'p' : !zone && (spots.find((x) => x.id === slot)?.y ?? 0) > 30 ? 't' : null));
    }
    // Co-Trainer: höchstens drei Hinweise aus Anweisungen + Werten der Startelf
    const hints: Hint[] = coachHints({ phase, slots: formation.slots, players, map,
      st: { style: st.style.i, buildup: st.buildup.i, tempo: st.tempo.i, width: st.width.i, cross: st.cross.i, pressing: st.pressing.i, line: st.line.i } });
    // Gewählter Spieler (orange)
    const pd = me ? playerDraw({ id, s: size, phase, me, others: spots.filter((x) => x.id !== me.id), faceHalf: face / 2, v }) : { shapes: [] as ReactNode[], signs: [] as Sign[] };

    // Harmonie: Linien zu den Nachbarn, Stufe auf der Linienmitte
    const links: ReactNode[] = [];
    const tags: { key: string; text: string; grade: string; box: Box }[] = [];
    const blocked: Box[] = cards.map((b) => grow(b, 2));
    const legendL: Box = { x: 0, y: size.h - (48 + Math.max(1, pd.signs.length) * 26) - 12, w: 250, h: 48 + Math.max(1, pd.signs.length) * 26 + 12 };
    const legendR: Box = hints.length ? hintBox(size, hints.length) : { x: size.w - 200, y: size.h - 86, w: 200, h: 86 };
    blocked.push(legendL, legendR);
    if (me) for (const p of pairs) {
      const otherId = p.slotA === me.id ? p.slotB : p.slotB === me.id ? p.slotA : null;
      const o = otherId ? spots.find((x) => x.id === otherId) : undefined;
      if (!o) continue;
      const text = GRADE_LABEL[p.grade];
      links.push(
        <g key={`h${o.id}`}>
          <line x1={r1(me.c.x)} y1={r1(me.c.y)} x2={r1(o.c.x)} y2={r1(o.c.y)} className="tax-case" strokeWidth={r1(2.5 * u + 2.4)} />
          <line x1={r1(me.c.x)} y1={r1(me.c.y)} x2={r1(o.c.x)} y2={r1(o.c.y)} className={`tax-link ${p.grade === 'reibung' ? 'bad' : ''}`} strokeWidth={r1(2.5 * u)} />
        </g>,
      );
      // Größe der Stufe wie gerendert: bei angehobener Schrift (data-fs, 1366×768) 17,6 statt 15 px –
      // mit der alten Schätzung lagen die Stufen auf Karten und Pfeilen.
      const w = text.length * 9.6 * lift + 22, h = Math.round(28 * lift);
      const L = Math.hypot(o.c.x - me.c.x, o.c.y - me.c.y) || 1, nx = -(o.c.y - me.c.y) / L, ny = (o.c.x - me.c.x) / L;
      const spot = (k: number, off: number): Box => ({ x: me.c.x + (o.c.x - me.c.x) * k + nx * off - w / 2, y: me.c.y + (o.c.y - me.c.y) * k + ny * off - h / 2, w, h });
      // auf der Linienmitte; ist dort kein Platz (Karten dicht beieinander), entlang der Linie, dann direkt
      // an der Nachbarkarte bzw. an der eigenen Karte dort, wo die Linie sie verlässt (bleibt eindeutig
      // zugeordnet), zuletzt knapp neben der Linie
      const cands = [...[0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74].map((k) => spot(k, 0)),
        ...besideCard(o.c, me.c, cardOf(o), w, h, 3 * u), ...besideCard(me.c, o.c, cardOf(me), w, h, 3 * u),
        ...[24, -24, 44, -44, 64, -64, 88, -88].flatMap((d) => [spot(0.5, d * u), spot(0.38, d * u), spot(0.62, d * u)])];
      const box = cands[place(size, cands, blocked)];
      blocked.push(grow(box, 2));
      tags.push({ key: o.id, text, grade: p.grade, box });
    }
    // Beschriftungen: erste freie Stelle
    const labels = team.labels.map((l: Lbl) => {
      let text = l.text, hit = placeCost(size, l.cands, blocked), box = l.cands[hit.i];
      if (hit.cost > 0 && l.short) {
        const alt = placeCost(size, l.short.cands, blocked);
        if (alt.cost < hit.cost) { hit = alt; text = l.short.text; box = l.short.cands[alt.i]; }
      }
      blocked.push(grow(box, 3));
      return { key: l.key, text, box };
    });
    return { team: [...hintShapes(size, hints), ...team.shapes], player: pd.shapes, signs: pd.signs, links, tags, labels, hints, pins: hints.map((h) => hintPin(size, h)) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, dims, tKey, year, formation, phase, sel, pairs, focus, id, face, faceUp, lift, players, t.lineupMap]);

  const selP = sel ? players[map[sel] ?? ''] : undefined;
  return (
    <div className="tax-pitch lu-pitch wide">
      <div className="lu-field tax-field" ref={fieldRef} data-phase={phase}>
        <PitchSVG stretch={stretch} />
        {size && drawn && (
          <svg className="tax-svg" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden="true">
            <Defs id={id} />
            <g className="tax-g-team">{drawn.team}</g>
            <g className="tax-g-links">{drawn.links}</g>
            <g className="tax-g-player">{drawn.player}</g>
          </svg>
        )}
        {formation.slots.map((s) => {
          const p = players[map[s.id] ?? ''];
          const on = sel === s.id;
          const role = roleFor(t.roles?.[s.id], s.position, year).label;
          const fit = on && p ? suitabilityColor(positionSuitability(p, s.position)) : undefined;
          return (
            <button key={s.id} type="button" className={`lu-slot tax-slot ${on ? 'sel' : ''} ${fit ? 'fit' : ''} ${s.position === 'TW' ? 'gk' : ''}`}
              style={{ left: `${s.x}%`, top: `${s.y}%`, ...(fit ? ({ '--fit': fit } as CSSProperties) : {}) }}
              data-slot={s.id} data-pid={p?.id ?? ''} aria-pressed={on}
              aria-label={p ? `${p.lastName}, ${s.position}, ${role}` : `${s.position}, frei`}
              onClick={() => onSelect(s.id)} {...hoverCard.bind(p)}>
              {p ? <LineupCard p={p} pos={s.position} captain={t.captainId === p.id} sub={role} face={face} /> : <EmptyCard pos={s.position} sub={role} />}
            </button>
          );
        })}
        {drawn && (
          <div className="tax-over" aria-hidden="true">
            {drawn.tags.map((x) => <span key={x.key} className={`tax-htag g-${x.grade}`} data-grade={x.grade} style={{ left: r1(x.box.x + x.box.w / 2), top: r1(x.box.y + x.box.h / 2) }}>{x.text}</span>)}
            {drawn.labels.map((l) => <span key={l.key} className="tax-lbl" data-lbl={l.key} style={{ left: r1(l.box.x + l.box.w / 2), top: r1(l.box.y + l.box.h / 2) }}>{l.text}</span>)}
            {drawn.pins.map((p, i) => <span key={`pin${i}`} className={`tax-hint-n pin ${drawn.hints[i].tone}`} style={{ left: r1(p.x), top: r1(p.y) }}>{i + 1}</span>)}
          </div>
        )}
        <div className="tax-legend l" data-legend="player">
          <div className="tax-legend-h">{selP ? selP.lastName : 'Kein Spieler gewählt'}</div>
          {drawn?.signs.length ? drawn.signs.map((sg) => <div key={sg} className="tax-legend-r" data-sign={sg}><SignGlyph sign={sg} />{SIGN_LABEL[sg]}</div>)
            : <div className="tax-legend-r none">{sel ? 'Keine Linien in dieser Phase' : 'Spieler anklicken'}</div>}
        </div>
        {drawn?.hints.length ? (
          <div className="tax-hints" data-legend="hints">
            <div className="tax-hints-h">Co-Trainer</div>
            {drawn.hints.map((h, i) => <div key={i} className="tax-hints-r" data-tone={h.tone}><span className={`tax-hint-n ${h.tone}`}>{i + 1}</span><span>{h.text}</span></div>)}
          </div>
        ) : (
          <div className="tax-legend r" data-legend="tones">
            <div className="tax-legend-r"><i className="tax-chip t" />Mannschaft</div>
            <div className="tax-legend-r"><i className="tax-chip p" />Spieler</div>
          </div>
        )}
      </div>
      {hoverCard.card}
    </div>
  );
}

/** Stellen für eine Beschriftung (w × h) direkt außerhalb von `card` an der Kante, über die die Strecke
 *  from → to die Karte verlässt (`from` liegt in der Karte): mittig auf dem Austrittspunkt und zur Seite
 *  von `to` hin versetzt. */
function besideCard(from: Pt, to: Pt, card: Box, w: number, h: number, gap: number): Box[] {
  const e = exitPoint(from, to, card);
  const sx = Math.sign(to.x - from.x) || 1, sy = Math.sign(to.y - from.y) || 1;
  const eps = 0.5;
  if (Math.abs(e.y - card.y) < eps || Math.abs(e.y - (card.y + card.h)) < eps) {
    const y = sy > 0 ? card.y + card.h + gap : card.y - gap - h;
    return [e.x - w / 2, e.x - w / 2 + (sx * w) / 2, e.x - w / 2 - (sx * w) / 2].map((x) => ({ x, y, w, h }));
  }
  const x = sx > 0 ? card.x + card.w + gap : card.x - gap - w;
  return [e.y - h / 2, e.y - h / 2 + (sy * h) / 2, e.y - h / 2 - (sy * h) / 2].map((y) => ({ x, y, w, h }));
}

/** Stelle nahe `c`, die keine Karte verdeckt (Gegenspieler im Fokus). */
function freeSpot(s: Size, c: Pt, cards: readonly Box[], r: number): Pt {
  const cands: Pt[] = [c];
  for (const d of [1, 2, 3]) for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) cands.push({ x: c.x + dx * d * r * 2.2, y: c.y + dy * d * r * 2.2 });
  return cands[place(s, cands.map((p) => ({ x: p.x - r * 1.5, y: p.y - r * 1.5, w: r * 3, h: r * 3 })), cards)];
}
