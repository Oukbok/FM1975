// =============================================================================
// Taktik-Seite, Mitte (Wahl Pascal: Mockup runde4/06): die Mannschafts-Anweisungen als
// Kacheln mit großem Symbol (tactics/TacticSymbol.tsx), gruppiert in Mit Ball / Gegen den
// Ball / Umschalten und Kraft. Spielraum (Wunsch Pascal: verständlich statt Striche):
// Pfeile ‹ › nur dort, wohin man ohne neue Taktik verstellen darf; Schloss = fest bis zur
// nächsten neuen Taktik. Klick auf die Kachel öffnet das Fenster der Anweisung. Symbol und Leiste
// färben sich je Stufe von Hellblau (links) bis Lila (rechts) (Wahl Pascal 12.12.2026, Mockup D).
// =============================================================================
import type { Tactics } from '../../types';
import { tacticLimits } from '../../engine/tacticEra';
import Icon from '../Icon';
import { INSTR_BY_KEY, instructionState, type InstrKey } from './instructions';
import { FIXED_KEYS, FREE_KEYS, roomLocks, type TacticBase } from './tacticBase';
import { TacticSymbol, stepColor } from './TacticSymbol';

export const GROUPS: { id: string; label: string; keys: InstrKey[] }[] = [
  { id: 'ball', label: 'Mit Ball', keys: ['style', 'buildup', 'tempo', 'width', 'cross'] },
  { id: 'gegen', label: 'Gegen den Ball', keys: ['dstyle', 'pressing', 'line', 'hard', 'marking'] },
  { id: 'kraft', label: 'Umschalten und Kraft', keys: ['cpress', 'trap', 'effort'] },
];
/** Gruppe einer Anweisung, ohne Anweisungen, die die Epoche nicht kennt. */
export function groupOf(k: InstrKey, t: Tactics, year: number): InstrKey[] {
  const lim = tacticLimits(t, year);
  return (GROUPS.find((x) => x.keys.includes(k))?.keys ?? [k]).filter((x) => x !== 'cpress' || lim.counterPress);
}

/** Wohin darf eine Anweisung gestellt werden (Epoche + Spielraum)? */
export function allowed(k: InstrKey, t: Tactics, year: number, base: TacticBase | null): { i: number; ok: boolean[]; reason: (string | null)[]; fixed: boolean } {
  const st = instructionState(t, year)[k];
  const room = roomLocks(base, t, year)[k];
  const reason = st.locks.map((l, i) => l ?? room?.[i] ?? null);
  return { i: st.i, ok: reason.map((r) => !r), reason, fixed: !!base && FIXED_KEYS.includes(k) };
}

function Tile({ k, t, year, base, onOpen, set }: { k: InstrKey; t: Tactics; year: number; base: TacticBase | null; onOpen: (k: InstrKey) => void; set: (p: Partial<Tactics>) => void }) {
  const d = INSTR_BY_KEY[k];
  const a = allowed(k, t, year, base);
  const step = (dir: -1 | 1) => { const n = a.i + dir; if (a.ok[n]) set(d.set(n)); };
  const canL = a.i > 0 && a.ok[a.i - 1], canR = a.i < d.opts.length - 1 && a.ok[a.i + 1];
  const free = FREE_KEYS.includes(k);
  return (
    <div className="tix" data-instr={k}>
      <button type="button" className="tix-open" onClick={() => onOpen(k)} aria-label={`${d.label}: ${d.opts[a.i].label}`}>
        <span className="tix-lab">{d.label}</span>
        <TacticSymbol k={k} lv={a.i} size={78} tone={d.opts.length} />
        <span className="tix-val">{d.opts[a.i].label}</span>
      </button>
      {a.fixed && <span className="tix-lock" title="Fest bis zur nächsten neuen Taktik."><Icon name="lockClosed" size={16} /></span>}
      {(
        <span className={`tix-room${base && free ? ' free' : ''}${a.fixed ? ' fixed' : ''}`}>
          <button type="button" className="tix-arr" data-dir="-1" disabled={!canL} aria-label={`${d.label} eine Stufe zurück`} title={canL ? d.opts[a.i - 1].label : a.reason[a.i - 1] ?? undefined} onClick={() => step(-1)}><Icon name="navPrev" size={16} /></button>
          <span className="tix-pips tone">{d.opts.map((_, i) => <i key={i} className={i === a.i ? 'on' : a.ok[i] ? 'ok' : ''} style={{ background: stepColor(i, d.opts.length) }} />)}</span>
          <button type="button" className="tix-arr" data-dir="1" disabled={!canR} aria-label={`${d.label} eine Stufe weiter`} title={canR ? d.opts[a.i + 1].label : a.reason[a.i + 1] ?? undefined} onClick={() => step(1)}><Icon name="navNext" size={16} /></button>
        </span>
      )}
    </div>
  );
}

export function InstrTiles({ t, year, base, onOpen, set }: { t: Tactics; year: number; base: TacticBase | null; onOpen: (k: InstrKey) => void; set: (p: Partial<Tactics>) => void }) {
  const lim = tacticLimits(t, year);
  return (
    <section className="card tax-box tix-box" aria-label="Anweisungen der Mannschaft">
      {GROUPS.map((gr) => {
        const keys = gr.keys.filter((k) => k !== 'cpress' || lim.counterPress);
        return (
          <div key={gr.id} className="tix-group" data-group={gr.id}>
            <div className="tix-h">{gr.label}</div>
            <div className="tix-row">
              {keys.map((k) => <Tile key={k} k={k} t={t} year={year} base={base} onOpen={onOpen} set={set} />)}
              {gr.id === 'kraft' && (
                <div className="tix-room-note" style={{ gridColumn: `span ${5 - keys.length}` }}>
                  <div className="tix-h">Spielraum</div>
                  {base ? (
                    <p>Mentalität und Einsatz stellst du je Spiel frei ein. Die Pfeile <Icon name="navPrev" size={13} /><Icon name="navNext" size={13} /> zeigen, wohin du sonst ohne neue Taktik verstellen darfst: eine Stufe um deine Grundidee <b>{base.name}</b>. Das Schloss <Icon name="lockClosed" size={13} /> heißt: fest bis zur nächsten neuen Taktik.</p>
                  ) : (
                    <p>Noch keine Grundidee: alles ist frei. Mit „Neue Taktik erstellen“ legst du eine Grundidee fest; danach stellst du im Alltag nur noch eine Stufe um sie herum.</p>
                  )}
                  <span className="tix-room-ex"><span className="tix-pips tone">{['', 'ok', 'on', 'ok', ''].map((c, i) => <i key={i} className={c} style={{ background: stepColor(i, 5) }} />)}</span> kräftig = gewählt, blass = erreichbar. Farbe = Stufe: links Hellblau, rechts Lila.</span>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
