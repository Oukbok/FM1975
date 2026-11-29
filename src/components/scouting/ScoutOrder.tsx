// =============================================================================
// Scout zu einem oder mehreren Spielern schicken (Wunsch Pascal: „Mehrere Spieler
// gleichzeitig zum Scouten auswählen … statt Wochenwahl ein Balken in 10-%-Schritten,
// wie weit man den/die Spieler ca. scouten möchte; Minimum 50 %“). Fenster von überall
// über `openScoutOrder(args)` bzw. `openScoutOrder({ players })` (Rechtsklick „Scout
// schicken“ einzeln/Gruppe, Spielerinfo-Box, Vereinsprofil › Jugend, Mehrfachauswahl
// in den Spielerlisten); Host `ScoutOrderHost` hängt im PlayerMenuProvider. Ziel
// `ui/PctBar.tsx`, Prognose = Ergebnis (game/scoutingGame.ts `scoutPlan`): ein Scout fährt
// die Spieler nacheinander ab; je Spieler und je weitere 10 % dauert es länger, die
// letzten Prozente am längsten. CSS `.sco-*` in 28-scoutx.css.
// =============================================================================
import { useEffect, useMemo, useState } from 'react';
import PctBar from '../../ui/PctBar';
import { fmtPrice } from '../../ui/format';
import { CalendarEngine } from '../../engine/calendar';
import { knowWord } from '../../game/playerPool';
import { knowledgeOf } from '../../game/knowledge';
import {
  busySlots, DEFAULT_TARGET, MAX_GROUP, orderScouting, SCOUT_TARGETS, scoutPlan, scoutSlots, type ScoutArgs, type ScoutPlan,
} from '../../game/scoutingGame';
import type { Game } from '../../game/state';

export const SCOUT_ORDER_EVENT = 'fm:scout-order';
type One = Omit<ScoutArgs, 'weeks' | 'target' | 'grp'>;
export type ScoutOrderReq = (One | { players: One[] }) & { /** Rückmeldung an den Aufrufer (Text) */ done?: (msg: string | null) => void };

export function openScoutOrder(req: ScoutOrderReq): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<ScoutOrderReq>(SCOUT_ORDER_EVENT, { detail: req }));
}

const playersOf = (req: ScoutOrderReq): One[] => ('players' in req ? req.players : [req]).slice(0, MAX_GROUP);
const pct = (x: number) => `${Math.round(Math.max(0, Math.min(1, x)) * 100)}%`;
const kText = (k: number) => `${Math.round(k * 100)} %`;
const daysText = (d: number) => `${d} ${d === 1 ? 'Tag' : 'Tage'}`;

/** Prognose: Balken jetzt bekannt | kommt dazu + Satz (ein Spieler bzw. Gruppe). */
export function ScoutForecast({ plan, full }: { plan: ScoutPlan; full: boolean }) {
  const rows = plan.rows;
  const one = rows.length === 1 ? rows[0] : null;
  const skip = rows.filter((r) => r.skip).length;
  const now = rows.reduce((s, r) => s + r.now, 0) / Math.max(1, rows.length);
  const after = rows.reduce((s, r) => s + r.after, 0) / Math.max(1, rows.length);
  return (
    <div className="wkp-fc dnote sco-fc" role="status">
      <b>Prognose:</b>{' '}
      {one ? (one.skip
        ? <>kein Gewinn – du kennst ihn schon {one.now >= 0.9 ? 'genau' : `besser (${kText(one.now)})`}. Wähle ein höheres Ziel.</>
        : <>danach {knowWord(one.after)} ({kText(one.after)}, heute {knowWord(one.now)} {kText(one.now)})</>)
        : <>{plan.count} Spieler danach zu etwa {kText(plan.k)} bekannt (heute im Schnitt {kText(now)}){skip ? ` · ${skip} kennst du schon so gut` : ''}</>}
      {plan.count && full ? ' · alle Scouts unterwegs: wird vorgemerkt und startet, sobald einer frei ist.' : plan.count ? '.' : ''}
      <span className="wkp-bar" title={`heute ${kText(now)} · danach ${kText(after)}`}>
        <i className="kn" style={{ width: pct(now) }} /><i className="se" style={{ width: pct(after - now) }} />
      </span>
    </div>
  );
}

function ScoutOrderModal({ g, req, onClose, onChange }: { g: Game; req: ScoutOrderReq; onClose: () => void; onChange: () => void }) {
  const list = useMemo(() => playersOf(req).map((p) => ({ ...p })), [req]);
  const nowOf = useMemo(() => { const m = new Map(list.map((a) => [a.id, knowledgeOf(g, a.id)])); return (id: string) => m.get(id) ?? 0; }, [g, list]);
  const plans = useMemo(() => new Map(SCOUT_TARGETS.map((t) => [t, scoutPlan(g, list, t, nowOf)])), [g, list, nowOf]);
  const first = SCOUT_TARGETS.find((t) => t >= DEFAULT_TARGET && plans.get(t)!.count) ?? SCOUT_TARGETS.find((t) => plans.get(t)!.count) ?? DEFAULT_TARGET;
  const [target, setTarget] = useState<number>(first);
  const [err, setErr] = useState<string | null>(null);
  const plan = plans.get(target as typeof SCOUT_TARGETS[number])!;
  const full = busySlots(g) >= scoutSlots(g);
  const back = CalendarEngine.formatDate(CalendarEngine.addDays(g.calendar.currentDate, plan.days));
  const many = list.length > 1;
  const go = () => {
    const r = orderScouting(g, list, target, nowOf);
    if (r !== 'started' && r !== 'queued') { setErr(r); return; }
    onChange();
    const who = plan.count === 1 ? plan.rows.find((x) => !x.skip)!.a.name : `${plan.count} Spielern`;
    req.done?.(r === 'started' ? `Ein Scout ist zu ${who} unterwegs – zurück am ${back}.` : `Vorgemerkt (${who}) – der nächste freie Scout fährt los.`);
    onClose();
  };
  const title = many ? `${list.length} Spieler scouten` : `Scout schicken: ${list[0]?.name ?? ''}`;
  return (
    <div className="modal-overlay sco-overlay" onClick={onClose}>
      <div className={`sco-panel${many ? ' many' : ''}`} role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sco-head">
          <span className="sco-title">{many ? 'Spieler scouten' : 'Scout schicken'}</span>
          <span className="sco-sp" />
          <button type="button" className="sco-x" onClick={onClose} aria-label="Schließen">×</button>
        </div>
        <div className="sco-body">
          {many ? (
            <div className="sco-list" aria-label="Ausgewählte Spieler">
              <div className="sco-lhead"><span>Spieler</span><span>heute</span><span>danach</span><span>fertig</span></div>
              {plan.rows.map((r) => (
                <div key={r.a.id} className={`sco-lrow${r.skip ? ' skip' : ''}`} title={r.skip ? 'Den kennst du schon so gut – kein Auftrag' : undefined}>
                  <span className="sco-lname"><b>{r.a.name}</b><span className="muted"> · {r.a.clubName}{r.a.abroad ? ' · Ausland' : ''}{r.a.youth ? ' · Jugend' : ''}</span></span>
                  <span className="num">{kText(r.now)}</span>
                  <span className="num">{r.skip ? '–' : kText(r.after)}</span>
                  <span className="num">{r.skip ? 'bekannt' : `Tag ${r.end}`}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="sco-who">
              <b>{list[0]?.name}</b>
              <span className="muted">{list[0]?.clubName}{list[0]?.abroad ? ' · Ausland' : ' · Inland'}{list[0]?.youth ? ' · Jugend' : ''}</span>
            </div>
          )}
          <div className="sco-lbl">Wie genau? <span className="muted">(Kenntnis nach dem Bericht)</span></div>
          <PctBar steps={SCOUT_TARGETS} value={target} onChange={(t) => { setTarget(t); setErr(null); }} label="Scouting-Ziel"
            sub={(t) => { const p = plans.get(t as typeof SCOUT_TARGETS[number])!; return p.count ? daysText(p.days) : 'bekannt'; }} />
          <ScoutForecast plan={plan} full={full} />
          <div className="sco-facts">
            <span>Dauer <b>{daysText(plan.days)}</b>{full || !plan.count ? '' : ` · zurück am ${back}`}</span>
            <span>Reisekosten <b>{fmtPrice(plan.cost)}</b></span>
            {many && <span className="muted">ein Scout, nacheinander · Spieler desselben Vereins gehen schneller</span>}
          </div>
          {err && <div className="dnote sco-err">{err}</div>}
        </div>
        <div className="sco-foot">
          <button type="button" className="b3" onClick={onClose}>Abbrechen</button>
          <button type="button" className="b3 b3-primary" onClick={go} disabled={!plan.count} aria-disabled={!plan.count}>{full ? 'Vormerken' : 'Scout losschicken'}</button>
        </div>
      </div>
    </div>
  );
}

/** Hört auf `openScoutOrder` (einmal in der Spiel-Shell, im PlayerMenuProvider). */
export function ScoutOrderHost({ g, onChange }: { g: Game; onChange: () => void }) {
  const [req, setReq] = useState<ScoutOrderReq | null>(null);
  useEffect(() => {
    const on = (e: Event) => setReq((e as CustomEvent<ScoutOrderReq>).detail);
    window.addEventListener(SCOUT_ORDER_EVENT, on);
    return () => window.removeEventListener(SCOUT_ORDER_EVENT, on);
  }, []);
  useEffect(() => {
    if (!req) return;
    // Esc schließt nur dieses Fenster (nicht zusätzlich Seite/Profil dahinter).
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); setReq(null); } };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [req]);
  if (!req) return null;
  return <ScoutOrderModal key={playersOf(req).map((p) => p.id).join(',')} g={g} req={req} onClose={() => setReq(null)} onChange={onChange} />;
}
