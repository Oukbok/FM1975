// Kalender › Ergebnis eines geplanten Termins (Wunsch Pascal 12/2026): Teambuilding (wie gelungen, Reaktionen,
// lohnt sich noch ein Event?) und Fanclubbesuche (Zusammenfassung des Tages). Teil der Fensterkette
// (shell/usePopupQueue.ts `planOn`); Daten aus game/calendarPlanFinish.ts (`g.planResults`).
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import FaceThumb from '../../../components/FaceThumb';
import Icon from '../../../components/Icon';
import type { PlanResult } from '../../../game/calendarPlans';
import type { Game } from '../../../game/state';
import { modalHost } from '../../../ui/modalHost';
import { H4, Hero, Kv } from './plans/planParts';

export function PlanResultModal({ g, r, onClose }: { g: Game; r: PlanResult; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return createPortal(
    <div className="modal-overlay cpl-overlay">
      <div className={`modal modal-xl cpl-modal cpl-result cpl-${r.type}`} role="dialog" aria-label={r.title}>
        <div className="mx-head cpl-head">
          <div><div className="mx-sub">{r.sub}</div><h2>{r.title}</h2></div>
          <button className="modal-close" onClick={onClose} aria-label="Schließen">×</button>
        </div>
        <div className="mx-body cpl-body">
          <section className="cpl-left sb-keep">
            <Hero photo={r.photo} />
            <div className="pl8-verdict"><span className={`pl8-grade ${r.gradeTone}`}>{r.grade}</span><p>{r.text}</p></div>
            <Kv rows={r.kv} />
          </section>
          <section className="cpl-right sb-keep">
            <H4 t={r.rowsTitle} />
            <div className="pl8-list">
              {r.rows.map((x) => {
                const p = x.pid ? g.players[x.pid] : undefined;
                return (
                  <div key={x.name} className="pl8-pr">
                    {p ? <FaceThumb p={p} size={40} className="pl8-face" /> : <span className="pl8-face" />}
                    <span><b>{x.name}</b><i>{x.sub}</i>{x.note && <em>{x.note}</em>}</span>
                    <span className={`pl8-dl ${x.tone}`}>{x.delta}</span>
                  </div>
                );
              })}
            </div>
            {r.quotes?.length ? <>
              <H4 t={r.quotesTitle ?? 'Stimmen'} />
              <div className="pl8-fanq">{r.quotes.map((q) => <p key={q.text} className={q.tone}>{q.text}<i>{q.who}</i></p>)}</div>
            </> : null}
            {r.advice && <>
              <H4 t={r.adviceTitle ?? 'Rat'} />
              <div className="pl8-adv"><Icon name="talk" size={22} /><p>{r.advice}<i>{r.adviceWho}</i></p></div>
            </>}
            {r.sat?.length ? (
              <div className="pl8-sat pl8-sat-s">{r.sat.map((m, i) => <span key={i} className={m === 'voll' ? 'full' : 'used'}><b>{m}</b></span>)}</div>
            ) : null}
          </section>
        </div>
        <div className="mx-foot cpl-foot">
          <span className="cpl-sum"><b>{r.foot}</b>{r.footSub && <i>{r.footSub}</i>}</span>
          <button className="b3 b3-primary" onClick={onClose}>Fertig</button>
        </div>
      </div>
    </div>,
    modalHost(),
  );
}
