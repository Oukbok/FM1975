// =============================================================================
// VORSCHAU „NÄCHSTES SPIEL“ (Wunsch Pascal): Vollbild vor jedem eigenen Pflichtspiel. Redesign 12/2026
// (Variante A, Stil wie das Briefing-Popup): Papierfenster auf der Tischplatte, Navy-Kopf; links Bühne mit
// Stadionfoto + Anstoßzeit, darunter Fakten und direkter Vergleich; rechts Anreise-Karte, Stadt, Zuschauer, Wetter. Unten rechts die Wahl der Spielart:
// „Simulieren“ (sofortiges Ergebnis) oder „Textmodus“ – beide starten exakt
// die bisherigen Abläufe in shell/GameShell.tsx. Daten: game/prematch.ts.
// Ein-/Ausschalten nur in den Einstellungen (AppSettings.prematchScreen) – kein Schalter im Bildschirm (Wunsch Pascal).
// (dann wieder die zwei Knöpfe oben rechts); die gewählte Art merkt sich `lastMatchMode`.
// =============================================================================
import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../../components/Icon';
import { autoFillLineup } from '../../engine/lineupAI';
import { promiseLineupPrefs } from '../../game/seasonPromisesGame';
import { eraRules } from '../../engine/match/era';
import type { AppSettings } from '../../engine/save';
import type { OwnMatchInfo } from '../../game/ownMatch';
import { buildPrematch } from '../../game/prematch';
import type { Game } from '../../game/state';
import { fmtDateFull } from '../../ui/format';
import { InfoTip } from '../../ui/InfoTip';
import { RestTip, infoRest } from '../../ui/RestTip';
import { CitySkyline } from './CitySkyline';
import { cityPhoto } from '../../data/prematchImages';
import { PrematchFacts, PrematchHistory } from './PrematchFacts';
import { PrematchMap } from './PrematchMap';
import { PrematchStage } from './PrematchStage';
import { OppReportSheet } from './OppReportSheet';
import { buildOppReport, markReport, prepFitOf } from '../../game/oppReport';
import Select from '../../ui/Select';
import { t, tr } from '../../i18n';
import { WeatherGlyph } from '../../components/WeatherGlyph';
import { effectiveFormation } from '../../components/lineup/lineupOps';

type QuickLineup = 'keep' | 'auto' | 'goto';
export type MatchMode = 'sim' | 'text';

const fmtInt = (n: number) => n.toLocaleString('de-DE');


export function PrematchScreen({ g, info, settings, onSettings, onStart, onLineup, onClose }: {
  g: Game; info: OwnMatchInfo; settings: AppSettings; onSettings: (s: AppSettings) => void;
  onStart: (mode: MatchMode) => void; onLineup: () => void; onClose: () => void;
}) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const d = useMemo(() => buildPrematch(g, info), [g, info.matchId]);
  const [quick, setQuick] = useState<QuickLineup>('keep');
  // Gegnerbericht je Epoche (game/oppReport.ts): Blatt über dem Fensterinhalt.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const report = useMemo(() => buildOppReport(g, d.opp.id), [g, d.opp.id]);
  const [showReport, setShowReport] = useState(false);
  // Gelesen = Vorteil im Spiel, sofern die Taktik zu den Empfehlungen passt (game/oppReport.ts prepBonusOf).
  useEffect(() => { if (showReport) markReport(g, info.matchId, true); }, [showReport, g, info.matchId]);
  const fit = report ? prepFitOf(report, g.clubs[g.managedClubId]?.tactics) : undefined;
  const reportRef = useRef(showReport);
  reportRef.current = showReport;
  const primary: MatchMode = settings.lastMatchMode ?? 'text';
  // Freie Plätze in der gespeicherten Aufstellung (leer gezogen oder verletzt/gesperrt):
  // beim Anpfiff besetzt sie der Co-Trainer slotgenau mit dem Passendsten (engine/match/team.ts).
  const open = (() => {
    const t = g.clubs[g.managedClubId]?.tactics;
    if (!t?.lineupMap) return 0;
    const ok = (id?: string) => { const p = id ? g.players[id] : undefined; return !!p && p.availability === 'available' && !p.injury && !(p.suspensionMatches > 0); };
    return effectiveFormation(t).slots.filter((s) => !ok(t.lineupMap![s.id])).length;
  })();

  const start = (mode: MatchMode) => {
    if (quick === 'auto') {
      const club = g.clubs[g.managedClubId];
      if (club.tactics) Object.assign(club.tactics, autoFillLineup(club, g.players, club.tactics, eraRules(d.year).benchSize, promiseLineupPrefs(g)));
    }
    if (settings.lastMatchMode !== mode) onSettings({ ...settings, lastMatchMode: mode });
    onStart(mode);
  };
  const startRef = useRef(start);
  startRef.current = start;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); if (reportRef.current) setShowReport(false); else onClose(); return; }
      // Leertaste = „Weiter“: Anpfiff in der hervorgehobenen (zuletzt gewählten) Spielart.
      if (e.code === 'Space' && !e.repeat) {
        const t = e.target as HTMLElement | null;
        if (t?.closest?.('input, textarea, select, [role="listbox"], [role="combobox"]')) return;
        e.preventDefault();
        startRef.current(primary);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, primary]);

  const oppCity = d.about.city;
  const cityPic = cityPhoto(oppCity, d.about.country ?? d.opp.country);
  return (
    <div className="pm-root" role="dialog" aria-label="Nächstes Spiel">
      <div className="pmw">
        <header className="pmw-head">
          <span className="pmw-t">Nächstes Spiel</span>
          <span className="pmw-c">{info.label}</span>
          <span className="pmw-d">{fmtDateFull(info.date)}</span>
          <button type="button" className="pmw-close" onClick={onClose} aria-label="Schließen" title="Esc"><Icon name="close" size={17} /></button>
        </header>

        <div className="pmw-body">
          {showReport && report && <OppReportSheet r={report} oppName={d.opp.name} form={d.opp.form} fit={fit} onClose={() => setShowReport(false)} />}
          {/* ---------------- Links: Bühne, Fakten, direkter Vergleich ---------------- */}
          <main className="pmw-main">
            <PrematchStage d={d} />
            <div className="pmw-low">
              <PrematchFacts d={d} />
              <PrematchHistory d={d} />
            </div>
          </main>

          {/* ---- Rechts (Wahl Pascal 12/2026: Variante 2 als Papierkarten wie 7): Stadtfoto als Banner,
               Anreise-Karte, Zuschauer | Wetter – jede Gruppe eine Papierkarte mit fester Höhe ---- */}
          <aside className="pmw-side">
            <section className="pm-scard pm-about">
              <h3 className="pm-h">Über die Stadt</h3>
              <div className={`pm-city ${cityPic ? '' : 'pm-dark'}`}>
                {cityPic ? <img src={cityPic} alt="" /> : <CitySkyline city={oppCity} tags={d.about.tags} year={d.year} />}
              </div>
              <div className="pm-about-txt">
                <div className="pm-about-city">{oppCity}</div>
                <p>{d.about.text}</p>
              </div>
            </section>
            <section className="pm-scard pm-anreise">
              <h3 className="pm-h">Anreise
                <span className="pm-h-note">{d.distance != null ? <>Luftlinie <b>{fmtInt(Math.round(d.distance))} km</b></> : 'Distanz unbekannt'}</span>
              </h3>
              <PrematchMap d={d} />
            </section>
            <div className="pm-scard pm-info">
              <section>
                <h3 className="pm-h">Zuschauer <InfoTip k="prematch_zuschauer" /></h3>
                <div className="pm-kv"><span>Kapazität</span><b>{d.capacity ? fmtInt(d.capacity) : '–'}</b></div>
                <div className="pm-kv"><span>Erwartet</span><b>{d.expected ? fmtInt(d.expected) : '–'}</b></div>
                <div className="pm-meter" aria-hidden>
                  <span style={{ width: `${d.capacity > 0 ? Math.min(100, (d.expected / d.capacity) * 100) : 0}%` }} />
                </div>
              </section>
              <section>
                <h3 className="pm-h">Wetter</h3>
                <div className="pm-weather">
                  <WeatherGlyph w={d.weather} />
                  <div>
                    <div className="pm-wx-l">{d.weatherLabel}</div>
                    <div className="pm-wx-n" title={d.weatherNote}>{d.weatherNote}</div>
                  </div>
                </div>
              </section>
            </div>
          </aside>
        </div>

        <footer className="pmw-foot">
          <RestTip as="span" className="pm-quick-l" tip={infoRest('prematch_aufstellung')}>Schnelle Aufstellung</RestTip>
          <Select className="pm-select" value={quick} onChange={(raw) => {
            const v = raw as QuickLineup;
            if (v === 'goto') onLineup(); else setQuick(v);
          }}>
            <option value="keep">Aktuelle Aufstellung übernehmen</option>
            <option value="auto">Co-Trainer stellt die beste Elf auf</option>
            <option value="goto">Zur Aufstellung wechseln …</option>
          </Select>
          <span className="pm-quick-warn" title="Freie Plätze besetzt der Co-Trainer beim Anpfiff mit dem Passendsten">
            {open > 0 && quick === 'keep' ? `Aufstellung unvollständig (${11 - open}/11)` : ''}
          </span>
          {report && (
            <button type="button" className={`b3 b3-l pm-report-btn${showReport ? ' on' : ''}`} onClick={() => setShowReport((x) => !x)}
              title={fit ? t('{0}. Empfehlungen umgesetzt: {1} von {2}', tr(report.basis), fit.done, fit.total) : report.basis}>
              <Icon name="briefing" size={20} /><span>Gegnerbericht</span>{fit && <span className="pm-report-fit">{fit.done}/{fit.total}</span>}
            </button>
          )}
          <div className="pm-go">
            <button className={`pm-go-btn ${primary === 'sim' ? 'primary' : ''}`} onClick={() => start('sim')} title="Sofortiges Ergebnis, danach der Spielbericht">
              <Icon name="skip" size={21} /><span>Simulieren</span>
            </button>
            <button className={`pm-go-btn ${primary === 'text' ? 'primary' : ''}`} onClick={() => start('text')} title="Spiel live verfolgen und eingreifen">
              <Icon name="whistle" size={21} /><span>Textmodus</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
