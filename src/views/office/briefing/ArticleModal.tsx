// =============================================================================
// ZENTRALE › BRIEFING — Artikel im Popup (Wunsch Pascal 12/2026)
//   Klick auf Aufmacher, Nebenthema oder Karte „Neu im Spiel“ öffnet den ganzen
//   Artikel: Papierblatt auf der Tischplatte, dunkelblauer Kopf, Rubrik mit Schrägstrich,
//   große Schlagzeile, Vorspann, großes Foto, Text in zwei Spalten, „Damals & heute“;
//   rechts oben fest alle Artikel der Saison, darunter „Was es für dich bedeutet“ und Epochen-Tipp.
//   Schließen per X, Esc oder Klick daneben; ← / → blättert.
// Inhalt: game/briefingArticle.ts · CSS: styles/28-briefing-article.css (.bfa-*).
// =============================================================================
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Icon, { type IconName } from '../../../components/Icon';
import type { Article } from '../../../game/briefingArticle';
import type { SeasonBriefing } from '../../../game/seasonBriefing';
import type { Screen } from '../../../shell/navigation';
import { modalHost } from '../../../ui/modalHost';
import { BriefingPhoto } from './BriefingParts';
import { screenOfWhere } from './TasksPanel';

function WhereLink({ where, onGo }: { where?: string; onGo?: (w: string) => void }) {
  if (!where || !onGo || !screenOfWhere(where)) return null;
  return <button type="button" className="b3 b3-s bfa-go" onClick={() => onGo(where)}>Zu {where}</button>;
}

export function ArticleModal({ b, list, index, onIndex, onClose, onGoto }: {
  b: SeasonBriefing;
  list: Article[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  onGoto?: (s: Screen) => void;
}) {
  const a = list[index];
  const main = useRef<HTMLElement>(null);
  const prev = index > 0 ? index - 1 : null;
  const next = index < list.length - 1 ? index + 1 : null;

  // Tasten im Capture-Modus: Esc schließt, Pfeile blättern, Leertaste startet nicht die Zeit.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key;
      if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); }
      else if (k === 'ArrowLeft' && prev != null) { e.preventDefault(); e.stopPropagation(); onIndex(prev); }
      else if (k === 'ArrowRight' && next != null) { e.preventDefault(); e.stopPropagation(); onIndex(next); }
      else if (k === ' ') { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, onIndex, prev, next]);
  useEffect(() => { main.current?.scrollTo({ top: 0 }); }, [index]);

  if (!a) return null;
  const go = onGoto ? (w: string) => { const s = screenOfWhere(w); if (s) { onClose(); onGoto(s); } } : undefined;
  const [first, ...more] = a.paras;

  return createPortal(
    <div className="modal-overlay bfa-overlay" onClick={onClose}>
      <div className="bfa-win" role="dialog" aria-label={a.title} onClick={(e) => e.stopPropagation()}>
        <header className="bfa-head">
          <span className="bfa-head-t">Briefing · Saison {b.season}</span>
          <span className="bfa-head-h">{b.headline}</span>
          <span className="bfa-head-nav">
            <button type="button" className="bfa-nav" disabled={prev == null} onClick={() => prev != null && onIndex(prev)} aria-label="Vorheriger Artikel"><Icon name="navPrev" size={20} /></button>
            <span className="bfa-count">{index + 1} / {list.length}</span>
            <button type="button" className="bfa-nav" disabled={next == null} onClick={() => next != null && onIndex(next)} aria-label="Nächster Artikel"><Icon name="navNext" size={20} /></button>
          </span>
          <button type="button" className="bfa-close" onClick={onClose} aria-label="Schließen"><Icon name="close" size={22} /></button>
        </header>

        <div className="bfa-body">
          <article className="bfa-main sb-out" ref={main}>
            <div className="bfa-kick">
              <span><span className="bf2-slash">/</span> {a.rubric} · {a.section}</span>
              <span className="bfa-date">{a.dateLine} · Saison {b.season}</span>
            </div>
            <h1 className="bfa-title">{a.title}</h1>
            <p className="bfa-lead">{a.lead}</p>
            <figure className="bfa-fig">
              <BriefingPhoto src={a.photo} icon={a.icon} label={a.title} />
              <figcaption><Icon name={a.icon as IconName} size={18} /><b>{a.section}</b><span>{a.caption}</span></figcaption>
            </figure>
            <div className="bfa-text">
              {first && <p className="bfa-p1">{first.text}</p>}
              {more.map((p, i) => (
                <div key={i} className="bfa-para">
                  {p.head && <h4><span className="bf2-slash">/</span> {p.head}</h4>}
                  <p>{p.text}</p>
                </div>
              ))}
            </div>
            {a.compare.length > 0 && (
              <section className="bfa-cmp">
                <h3 className="bfa-sec">Damals &amp; heute</h3>
                {a.compare.map((c, i) => (
                  <div key={i} className="bfa-cmp-row">
                    <div className="bfa-cmp-h"><b>{c.title}</b><small>{c.span}</small></div>
                    <div className="bfa-cmp-col"><span>Damals</span><p>{c.then}</p></div>
                    <div className="bfa-cmp-col"><span>Heute</span><p>{c.today}</p></div>
                  </div>
                ))}
              </section>
            )}
          </article>

          <aside className="bfa-side sb-out">
            {/* Liste zuerst: steht beim Blättern immer an derselben Stelle (Wunsch Pascal 12/2026). */}
            <section className="bfa-more">
              <h3 className="bfa-sec">Mehr aus dieser Saison</h3>
              {list.map((x, i) => (
                <button key={x.id} type="button" className={`bfa-more-item ${i === index ? 'sel' : ''}`} onClick={() => onIndex(i)}>
                  <BriefingPhoto src={x.photo} icon={x.icon} label={x.title} className="bfa-thumb" />
                  <span><small>{x.rubric} · {x.section}</small><b>{x.title}</b></span>
                </button>
              ))}
            </section>
            {a.impact && (
              <section className="bfa-box">
                <h3 className="bfa-sec">Was es für dich bedeutet</h3>
                <p className="bfa-impact">{a.impact.text}</p>
                {a.impact.source && <small className="bfa-src">Quelle: {a.impact.source}</small>}
                <WhereLink where={a.impact.where} onGo={go} />
              </section>
            )}
            {a.tip && (
              <section className="bfa-box">
                <h3 className="bfa-sec">Typisch für die Zeit</h3>
                <b className="bfa-tip-t">{a.tip.title}</b>
                <p>{a.tip.text}</p>
                <p className="bfa-impact">{a.tip.inGame}</p>
                <WhereLink where={a.tip.where} onGo={go} />
              </section>
            )}
          </aside>
        </div>
      </div>
    </div>,
    modalHost(),
  );
}
