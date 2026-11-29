// =============================================================================
// Scout zu einem Spieler schicken – mit wählbarer Dauer (Wunsch Pascal: „Bei Aufträgen
// für einzelne Spieler soll die Dauer auch wählbar sein“). Fenster von überall über
// `openScoutOrder(args)` (Rechtsklick „Scout schicken“, Spielerinfo-Box, Vereinsprofil
// › Jugend); Host `ScoutOrderHost` hängt im PlayerMenuProvider. Dauer `ui/WeekPick.tsx`,
// Prognose = Ergebnis (game/scoutingGame.ts `scoutTerms`): Kenntnis jetzt | dazu | offen.
// CSS `.sco-*` in 28-scoutx.css.
// =============================================================================
import { useEffect, useState } from 'react';
import WeekPick from '../../ui/WeekPick';
import { fmtPrice } from '../../ui/format';
import { CalendarEngine } from '../../engine/calendar';
import { knowWord } from '../../game/playerPool';
import { knowledgeOf } from '../../game/knowledge';
import { busySlots, queueScouting, SCOUT_WEEKS, scoutSlots, scoutTerms, suggestedScoutWeeks, type ScoutArgs, type ScoutTerms } from '../../game/scoutingGame';
import type { Game } from '../../game/state';

export const SCOUT_ORDER_EVENT = 'fm:scout-order';
export type ScoutOrderReq = Omit<ScoutArgs, 'weeks'> & { /** Rückmeldung an den Aufrufer (Text) */ done?: (msg: string | null) => void };

export function openScoutOrder(req: ScoutOrderReq): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<ScoutOrderReq>(SCOUT_ORDER_EVENT, { detail: req }));
}

const pct = (x: number) => `${Math.round(Math.max(0, Math.min(1, x)) * 100)}%`;
const kText = (k: number) => String(Math.round(k * 100)) + ' %';

/** Prognose: Balken jetzt bekannt | kommt dazu | bleibt offen + Satz. */
export function ScoutForecast({ t, full }: { t: ScoutTerms; full: boolean }) {
  const gain = Math.max(0, t.after - t.now);
  return (
    <div className="wkp-fc dnote sco-fc" role="status">
      <b>Prognose:</b> {gain > 0.005
        ? <>danach {knowWord(t.after)} ({kText(t.after)}, heute {knowWord(t.now)} {kText(t.now)})</>
        : <>kein Gewinn – du kennst ihn schon {t.now >= 0.9 ? 'genau' : `besser, als der Bericht wäre (${kText(t.now)})`}</>}
      {full ? ' · alle Scouts unterwegs: wird vorgemerkt und startet, sobald einer frei ist.' : '.'}
      <span className="wkp-bar" title={`heute ${kText(t.now)} · Bericht ${kText(t.k)} · danach ${kText(t.after)}`}>
        <i className="kn" style={{ width: pct(t.now) }} /><i className="se" style={{ width: pct(gain) }} />
      </span>
    </div>
  );
}

function ScoutOrderModal({ g, req, onClose, onChange }: { g: Game; req: ScoutOrderReq; onClose: () => void; onChange: () => void }) {
  const [weeks, setWeeks] = useState(() => suggestedScoutWeeks(g, req.abroad, req.youth));
  const [err, setErr] = useState<string | null>(null);
  const now = knowledgeOf(g, req.id);
  const t = scoutTerms(g, req, weeks, now);
  const full = busySlots(g) >= scoutSlots(g);
  const back = CalendarEngine.formatDate(CalendarEngine.addDays(g.calendar.currentDate, t.days));
  const go = () => {
    const r = queueScouting(g, { id: req.id, name: req.name, clubName: req.clubName, abroad: req.abroad, youth: req.youth, weeks });
    if (r !== 'started' && r !== 'queued') { setErr(r); return; }
    onChange();
    req.done?.(r === 'started' ? `Ein Scout ist zu ${req.name} unterwegs – zurück am ${back}.` : `${req.name} ist vorgemerkt – der nächste freie Scout fährt los (${weeks} ${weeks === 1 ? 'Woche' : 'Wochen'}).`);
    onClose();
  };
  return (
    <div className="modal-overlay sco-overlay" onClick={onClose}>
      <div className="sco-panel" role="dialog" aria-label={`Scout schicken: ${req.name}`} onClick={(e) => e.stopPropagation()}>
        <div className="sco-head">
          <span className="sco-title">Scout schicken</span>
          <span className="sco-sp" />
          <button type="button" className="sco-x" onClick={onClose} aria-label="Schließen">×</button>
        </div>
        <div className="sco-body">
          <div className="sco-who">
            <b>{req.name}</b>
            <span className="muted">{req.clubName}{req.abroad ? ' · Ausland' : ' · Inland'}{req.youth ? ' · Jugend' : ''}</span>
          </div>
          <div className="sco-lbl">Dauer</div>
          <WeekPick weeks={SCOUT_WEEKS} value={weeks} onChange={(w) => { setWeeks(w); setErr(null); }} cost={(w) => fmtPrice(scoutTerms(g, req, w, now).cost)} />
          <ScoutForecast t={t} full={full} />
          <div className="sco-facts">
            <span><b>{t.days} Tage</b>{full ? '' : ` · zurück am ${back}`}</span>
            <span>Reisekosten <b>{fmtPrice(t.cost)}</b></span>
            <span className="muted">üblich {t.std} Tage</span>
          </div>
          {err && <div className="dnote sco-err">{err}</div>}
        </div>
        <div className="sco-foot">
          <button type="button" className="b3" onClick={onClose}>Abbrechen</button>
          <button type="button" className="b3 b3-primary" onClick={go}>{full ? 'Vormerken' : 'Scout losschicken'}</button>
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
  return <ScoutOrderModal key={req.id} g={g} req={req} onClose={() => setReq(null)} onChange={onChange} />;
}
