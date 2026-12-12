// Bausteine im Reiter Entwicklung: Attribut-Veränderungen (seit wählbarem Tag), Bewertungen mit Gründen
import { useRef, useState } from 'react';
import Icon from '../Icon';
import { gainGroups } from './gainText';
import { isBrake } from '../../engine/ratingReasons';
import { type Player } from '../../types';
import { CAUSE_LABEL, type AttrChange } from '../../engine/attrTraining';
import type { Game } from '../../game/state';
import { utcDate,  GK_GROUP, GROUPS, type AttrKey } from './shared';
import { useClubProfile } from '../club/ClubLink';
import { profileWeeksOf } from '../../game/profileWeeks';
import { dayNo, isoOfDay, joinedDay } from '../../engine/harmony';
import Seg from '../../ui/Seg';
import { attrLabel } from '../../data/attrNames';

export type SinceMode = 'join' | 'season' | 'date';

/** Messpunkte mit Fähigkeiten: Bewertungs-Momentaufnahmen und Monatspunkte (eigener Kader), nach Datum. */
function attrPoints(p: Player, g: Game | undefined): { d: string; get: (k: AttrKey) => number | undefined }[] {
  const out: { d: string; get: (k: AttrKey) => number | undefined }[] = [];
  for (const s of p.history?.attributeSnapshots ?? []) out.push({ d: s.date.slice(0, 10), get: (k) => s.attributes[k] });
  const ak = profileWeeksOf(g)?.ak;
  if (ak) for (const m of p.history?.months ?? []) out.push({ d: m.d.slice(0, 10), get: (k) => { const i = ak.indexOf(k); return i >= 0 ? m.a[i] : undefined; } });
  return out.sort((a, b) => a.d.localeCompare(b.d));
}

/** Tag der Verpflichtung (letzter fester Wechsel, sonst Aufnahme aus der Jugend). */
function joinDate(p: Player, g: Game | undefined, today: string): string {
  const club = p.clubId && g ? g.clubs[p.clubId] : undefined;
  const t = dayNo(today);
  return isoOfDay(Math.min(t, joinedDay(p, club?.harmony?.t0 ?? t)));
}

/**
 * Attribut-Veränderungen seit einem wählbaren Tag (Wunsch Pascal 12/2026): seit Verpflichtung,
 * seit Saisonbeginn oder ein Tag aus dem Kalender. Vergleichsstand = letzter Messpunkt an oder vor
 * dem Tag; liegt keiner davor, der erste danach (dann steht dabei, ab wann es Daten gibt).
 */
export function AttributeChanges({ p }: { p: Player }) {
  const g = useClubProfile()?.game;
  const today = (g?.calendar.currentDate ?? new Date().toISOString()).slice(0, 10);
  const [mode, setMode] = useState<SinceMode>('season');
  const [pick, setPick] = useState<string>('');
  const dateRef = useRef<HTMLInputElement>(null);
  const pts = attrPoints(p, g);
  if (pts.length === 0) return <div className="pp-note">Der Verlauf startet mit der nächsten Bewertung bzw. am nächsten Monatsersten.</div>;
  const seasonStart = (g?.calendar.seasonStartDate ?? today).slice(0, 10);
  const since = mode === 'join' ? joinDate(p, g, today) : mode === 'season' ? seasonStart : (pick || seasonStart);
  const at = [...pts].reverse().find((x) => x.d <= since);
  const base = at ?? pts[0];
  const valOf = (k: AttrKey): number | undefined => {
    const v = base.get(k);
    if (v != null) return v;
    // Momentaufnahme ohne diesen Wert: nächster Messpunkt, der ihn hat
    return pts.find((x) => x.d >= base.d && x.get(k) != null)?.get(k);
  };
  const changes = [...new Set([...GROUPS, GK_GROUP].flatMap((gr) => gr.keys))]
    .filter((k) => typeof p.attributes[k] === 'number')
    .map((k) => ({ k, from: valOf(k), to: Math.round(p.attributes[k]) }))
    .filter((c): c is { k: AttrKey; from: number; to: number } => c.from != null && c.to !== c.from)
    .sort((a, b) => Math.abs(b.to - b.from) - Math.abs(a.to - a.from) || attrLabel(a.k).localeCompare(attrLabel(b.k), 'de'));
  const sum = changes.reduce((n, c) => n + (c.to - c.from), 0);
  return (
    <div className="pp3-since">
      <div className="pp3-since-head">
        <Seg size="s" value={mode} onChange={(v) => { if (v === 'date' && !pick) dateRef.current?.showPicker?.(); setMode(v); }} aria-label="Seit wann"
          options={[{ v: 'join', label: 'Seit Verpflichtung' }, { v: 'season', label: 'Seit Saisonbeginn' }, { v: 'date', label: 'Seit Datum' }]} />
        {/* Kalender: verstecktes Datumsfeld, angezeigt wird das Datum deutsch (Knopf öffnet den Kalender). */}
        <label className={`pp3-date${mode === 'date' ? ' on' : ''}`} title="Tag im Kalender wählen">
          <Icon name="kalender" size={14} />
          <span>{mode === 'date' ? utcDate(since) : 'Kalender'}</span>
          <input ref={dateRef} type="date" aria-label="Datum wählen" min={pts[0].d} max={today} value={mode === 'date' ? since : ''}
            onClick={(e) => { try { e.currentTarget.showPicker(); } catch { /* ältere Browser: Feld selbst */ } }}
            onChange={(e) => { if (e.target.value) { setPick(e.target.value); setMode('date'); } }} />
        </label>
      </div>
      <div className="pp-note pp3-since-note">
        Vergleich mit dem Stand vom {utcDate(base.d)}{!at ? ` – ältere Werte hat das Spiel nicht festgehalten (gewählt: ${utcDate(since)})` : ''}
        {changes.length > 0 && <> · {changes.length} {changes.length === 1 ? 'Fähigkeit' : 'Fähigkeiten'} verändert, zusammen <b className={sum > 0 ? 'pos' : sum < 0 ? 'neg' : ''}>{sum > 0 ? '+' : sum < 0 ? '−' : '±'}{Math.abs(sum)}</b></>}
      </div>
      {changes.length === 0 ? <div className="pp-note">Seitdem keine Veränderung.</div> : (
        <div className="pp-changes">
          {changes.map((c) => (
            <div key={c.k} className="pp-change">
              <span className="pp-line-lbl">{attrLabel(c.k)}</span>
              <span>{c.from} → <b>{c.to}</b> <b className={c.to > c.from ? 'pp3-up' : 'pp3-down'}>{c.to > c.from ? '+' : '−'}{Math.abs(c.to - c.from)}</b></span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Letzte Bewertungen mit Begründung (nur eigener Kader, engine/ratingReasons.ts). */
export function RatingHistory({ p }: { p: Player }) {
  const log = (p.development.ratingLog ?? []).slice().reverse();
  if (!log.length) return <div className="pp-note">Die Begründungen erscheinen ab der nächsten Bewertungsrunde (nur dein Kader).</div>;
  return (
    <div className="pp-ratings">
      {log.map((e) => (
        <div key={e.date} className="pp-rating">
          <div className="pp-rating-head">
            <span>{e.label} <span className="dim">· {utcDate(e.date)}</span></span>
            <span>{e.old} → <b>{e.new}</b> <b style={{ color: e.change > 0 ? 'var(--pos)' : e.change < 0 ? 'var(--neg)' : 'var(--text-3)' }}>{e.change > 0 ? `+${e.change}` : e.change < 0 ? `−${-e.change}` : '±0'}</b></span>
          </div>
          <ul className="pp-rating-why">
            {e.reasons.map((x, i) => (
              <li key={x.k + i} className={isBrake(x) ? 'brake' : x.v > 0 ? 'plus' : x.v < 0 ? 'minus' : 'note'} title={isBrake(x) ? 'Bremse: verlangsamt das Wachstum, kein Abzug' : undefined}><span>{isBrake(x) ? '‖' : x.v > 0 ? '+' : x.v < 0 ? '−' : '·'}</span> {x.text}</li>
            ))}
            {gainGroups(e.gains).map((g) => (
              <li key={'g' + g.why} className="note"><span>·</span> {g.why}: {g.items}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Wöchentliche Wertänderungen aus Training, Spielpraxis und Alter (engine/attrTraining.ts `tLog`, nur eigener Kader). */
export function TrainingLog({ p }: { p: Player }) {
  const log = p.development.tLog ?? [];
  if (!log.length) return <div className="pp-note">Hier erscheint jede Woche, welcher Wert durch Training, Spielpraxis oder Alter gestiegen oder gesunken ist (nur dein Kader).</div>;
  const weeks = new Map<string, AttrChange[]>();
  for (const c of log) { const w = weeks.get(c.d) ?? []; w.push(c); weeks.set(c.d, w); }
  return (
    <div className="pp-ratings">
      {[...weeks.entries()].reverse().map(([d, cs]) => (
        <div key={d} className="pp-rating">
          <div className="pp-rating-head"><span>Woche bis {utcDate(d)}</span></div>
          <ul className="pp-rating-why">
            {cs.map((c, i) => (
              <li key={c.k + i} className={c.v > 0 ? 'plus' : 'minus'}><span>{c.v > 0 ? '+' : '−'}</span> {attrLabel(c.k)} {c.to - c.v} → {c.to} <span className="dim">({CAUSE_LABEL[c.c]})</span></li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
