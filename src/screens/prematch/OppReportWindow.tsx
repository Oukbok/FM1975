// =============================================================================
// GEGNERBERICHT VOR DEM SPIEL (Wunsch Pascal 12/2026): Vor jedem eigenen Pflichtspiel kommt zuerst der
// Bericht des Stabs (game/oppReport.ts), danach geht es automatisch zur Aufstellung. Wer ihn liest und die
// Taktik nach den Empfehlungen stellt, bekommt einen kleinen Vorteil im Spiel (`prepBonusOf`).
// „Überspringen“ öffnet gleich die Vorschau „Nächstes Spiel“ (ohne Vorteil, der Bericht bleibt dort über den
// Knopf „Gegnerbericht“ erreichbar – wer ihn dort liest, bekommt den Vorteil doch). Abschaltbar in den
// Einstellungen (AppSettings.oppReportFirst). Gleicher Fensterrahmen wie die Vorschau (`.pmw`, 28-prematch.css).
// =============================================================================
import { useEffect, useMemo, useRef } from 'react';
import Icon from '../../components/Icon';
import { buildOppReport, prepFitOf } from '../../game/oppReport';
import type { OwnMatchInfo } from '../../game/ownMatch';
import { buildPrematch } from '../../game/prematch';
import type { Game } from '../../game/state';
import { fmtDateFull } from '../../ui/format';
import { t } from '../../i18n';
import { OppReportSheet, fmtPrep } from './OppReportSheet';

export function OppReportWindow({ g, info, onLineup, onSkip }: {
  g: Game; info: OwnMatchInfo;
  /** Gelesen: weiter zur Aufstellung. */
  onLineup: () => void;
  /** Übersprungen: weiter zur Vorschau. */
  onSkip: () => void;
}) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const d = useMemo(() => buildPrematch(g, info), [g, info.matchId]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const r = useMemo(() => buildOppReport(g, d.opp.id), [g, d.opp.id]);
  const fit = r ? prepFitOf(r, g.clubs[g.managedClubId]?.tactics) : undefined;
  const acts = useRef({ onLineup, onSkip });
  acts.current = { onLineup, onSkip };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); acts.current.onSkip(); return; }
      // Leertaste/Enter = Hauptknopf „Weiter zur Aufstellung“.
      if ((e.code === 'Space' || e.key === 'Enter') && !e.repeat) {
        const t = e.target as HTMLElement | null;
        if (t?.closest?.('input, textarea, select, [role="listbox"], [role="combobox"]')) return;
        e.preventDefault();
        acts.current.onLineup();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Ohne Bericht (Gegner fehlt) gleich weiter zur Vorschau.
  useEffect(() => { if (!r) acts.current.onSkip(); }, [r]);
  if (!r) return null;

  return (
    <div className="pm-root opr-root" role="dialog" aria-label="Gegnerbericht">
      <div className="pmw">
        <header className="pmw-head">
          <span className="pmw-t">Gegnerbericht</span>
          <span className="pmw-c">{info.label}</span>
          <span className="pmw-d">{fmtDateFull(info.date)}</span>
          <button type="button" className="pmw-close" onClick={onSkip} aria-label="Überspringen" title="Esc"><Icon name="close" size={17} /></button>
        </header>
        <div className="pmw-body">
          <OppReportSheet r={r} oppName={d.opp.name} form={d.opp.form} fit={fit} standalone />
        </div>
        <footer className="pmw-foot">
          <p className="opr-hint">
            {t('Stell die Taktik nach den Empfehlungen ein: Jede umgesetzte bringt einen kleinen Vorteil im Spiel (bis {0}). Wie groß er ist, hängt vom Bericht und deinen Analysten ab.', fmtPrep(fit?.max ?? 0))}
          </p>
          <div className="opr-go">
            <button type="button" className="b3 b3-l opr-skip" onClick={onSkip} title="Gleich zur Vorschau, ohne Vorteil im Spiel">
              <span>Überspringen</span>
            </button>
            <button type="button" className="b3 b3-l b3-primary opr-next" onClick={onLineup} title="Leertaste">
              <span>Weiter zur Aufstellung</span><Icon name="navNext" size={18} />
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
