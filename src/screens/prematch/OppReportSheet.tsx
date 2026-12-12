// =============================================================================
// Vorschau „Nächstes Spiel“ – GEGNERBERICHT (Wunsch Pascal 12/2026). Papierblatt über dem
// Fensterinhalt, geöffnet über den Knopf „Gegnerbericht“ im Fuß. Inhalt je Epoche und Stab
// aus game/oppReport.ts: Notiz von der Tribüne → Videoanalyse → Datenbericht. Drei Spalten:
// Aufstellung & Spielweise | Gefährliche Spieler, Schwachstelle, Standards | Zahlen & Empfehlung.
// Werte monochrom, keine Kästen mit farbigem Rand. CSS `28-prematch.css` (`.pmr-*`).
// =============================================================================
import Icon from '../../components/Icon';
import PosBadge from '../../components/PosBadge';
import { PlayerLink } from '../../components/playerMenu/PlayerLink';
import type { OppReport, PrepFit } from '../../game/oppReport';
import { InfoTip } from '../../ui/InfoTip';
import { t } from '../../i18n';

/** Was ein besserer Bericht zeigen würde (ehrlicher Hinweis je Stufe). */
const MORE: Record<OppReport['tier'], string | null> = {
  1: 'Ab 1993 schneidet ein Videoanalyst Szenen der letzten Spiele zusammen: sichere Formation, Stärken jedes Spielers, Standards und eine Empfehlung.',
  2: 'Ab 2013 liefern Daten- und Spielanalysten Zahlen zu Pressing, Abwehrlinie, Flügelspiel und Saisonwerten der Spieler.',
  3: null,
};

const XI_LABEL = ['Tor', 'Abwehr', 'Mittelfeld', 'Angriff'];
const FORM_DE = { W: 'S', D: 'U', L: 'N' } as const;

/** Bonus in Prozent (eine Nachkommastelle, deutsch). */
export const fmtPrep = (x: number) => `${(x * 100).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;

export function OppReportSheet({ r, oppName, form, fit, onClose, standalone }: {
  r: OppReport; oppName: string; form: ('W' | 'D' | 'L')[]; fit?: PrepFit; onClose?: () => void;
  /** Eigenes Fenster vor dem Spiel (OppReportWindow): Blatt im Fluss statt über der Vorschau. */
  standalone?: boolean;
}) {
  return (
    <div className={`pmr pmr-t${r.tier}${standalone ? ' pmr-solo' : ''}`} role="region" aria-label="Gegnerbericht">
      <header className="pmr-head">
        <div className="pmr-head-l">
          <span className="pmr-kind">{r.title} <InfoTip k="gegnerbericht" /></span>
          <span className="pmr-opp">{oppName}</span>
        </div>
        <div className="pmr-head-r">
          <span><b>{r.by}</b></span>
          <span>{r.basis}</span>
        </div>
        {onClose && <button type="button" className="b3 b3-l pmr-back" onClick={onClose}><Icon name="navPrev" size={18} /><span>Zurück zur Vorschau</span></button>}
      </header>
      <div className="pmr-body">
        <section className="pmr-col">
          <h3 className="pm-h">Aufstellung & Spielweise</h3>
          <div className="pm-card pmr-card sb-keep">
            <div className="pmr-form">
              <span className="pmr-form-l">{r.formation.sure ? 'Formation' : 'Vermutlich'}</span>
              <b>{r.formation.label}</b>
            </div>
            {form.length > 0 && (
              <div className="pmr-formrow"><span>Zuletzt</span>
                <span className="pmr-chips">{form.map((f, i) => <i key={i} className={`pmr-chip ${f}`}>{FORM_DE[f]}</i>)}</span>
              </div>
            )}
            <ul className="pmr-style">
              {r.style.map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          </div>
        </section>
        <section className="pmr-col">
          <h3 className="pm-h">Gefährliche Spieler</h3>
          <div className="pm-card pmr-card sb-keep">
            <ol className="pmr-players">
              {r.danger.map((p) => (
                <li key={p.id}>
                  <PosBadge pos={p.pos} />
                  <div className="pmr-pl">
                    <PlayerLink id={p.id} mark={false}>{p.name}</PlayerLink>
                    <span>{p.note}</span>
                  </div>
                  {p.stat && <span className="pmr-stat">{p.stat}</span>}
                </li>
              ))}
              {r.danger.length === 0 && <li className="pm-dim">Keine Spieler erkannt.</li>}
            </ol>
            {r.weak && <div className="pmr-kv"><span>Schwachstelle</span><p>{r.weak}</p></div>}
            {r.setPiece && <div className="pmr-kv"><span>Standards</span><p>{r.setPiece}</p></div>}
          </div>
        </section>
        <section className="pmr-col">
          <h3 className="pm-h">{r.numbers ? 'Zahlen' : 'Empfehlung'}</h3>
          <div className="pm-card pmr-card sb-keep">
            {r.numbers && (
              <div className="pmr-nums">
                {r.numbers.map((n) => (
                  <div key={n.k} className="pmr-num">
                    <span>{n.k}</span><b>{n.v}</b>
                    {n.bar != null && <div className="pm-meter" aria-hidden><span style={{ width: `${n.bar}%` }} /></div>}
                  </div>
                ))}
              </div>
            )}
            {r.advice && (
              <>
                {r.numbers && <h4 className="pmr-sub">Empfehlung</h4>}
                {fit ? (
                  <ul className="pmr-advice pmr-fit">
                    {fit.tips.map((a, i) => (
                      <li key={i} className={a.ok ? 'ok' : ''} title={a.ok ? 'Deine Taktik passt schon dazu' : 'Noch nicht umgesetzt (Taktik)'}>
                        <Icon name={a.ok ? 'check' : 'close'} size={16} /><span>{a.text}</span>
                      </li>
                    ))}
                  </ul>
                ) : <ul className="pmr-advice">{r.advice.map((a, i) => <li key={i}>{a}</li>)}</ul>}
                {fit && (
                  <p className="pmr-prep">
                    {t('Umgesetzt {0} von {1} · Vorteil im Spiel {2} von höchstens {3}', fit.done, fit.total, fmtPrep(fit.bonus), fmtPrep(fit.max))}
                  </p>
                )}
              </>
            )}
            {!r.advice && !r.numbers && <p className="pmr-none">Für eine Empfehlung hat der Beobachter zu wenig gesehen.</p>}
            {MORE[r.tier] && <p className="pmr-more">{MORE[r.tier]}</p>}
          </div>
        </section>
        <section className="pmr-xi">
          <h3 className="pm-h">{r.formation.sure ? 'Voraussichtliche Elf' : 'Vermutliche Elf'}</h3>
          <div className="pm-card pmr-xi-card">
            {r.xi.map((line, i) => (
              <div key={i} className="pmr-xi-line">
                <span className="pmr-xi-l">{XI_LABEL[i]}</span>
                <ul>
                  {line.map((p) => (
                    <li key={p.id}><PosBadge pos={p.pos} /><PlayerLink id={p.id} mark={false}>{p.name}</PlayerLink></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
