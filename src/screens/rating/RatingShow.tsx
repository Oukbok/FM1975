// =============================================================================
// BEWERTUNGS-SHOW – Fenster „Auf- und Abwertungsrunde“ im Aufbau „Analyse“ (Mockup 06,
// Wahl Pascal 12/2026): Papierfenster mit dunkelblauem Kopf; links Überblick aller Spieler,
// rechts oben der aktuelle Spieler mit Treppendiagramm (Stärkepunkte je Grund), rechts
// unten die veränderten Fähigkeiten nach Ursache. Fußleiste mit Einzelbestätigung, Tempo,
// „Spieler vor“ und OK. Spieler alphabetisch, Begründung aus engine/ratingReasons.ts.
// Werte sind bereits angewandt – die Show enthüllt sie nur. Bausteine RatingBoard.tsx,
// Ablauf useRatingPlayer.ts.
// =============================================================================
import { useEffect, useMemo, useState } from 'react';
import Icon from '../../components/Icon';
import type { RatingResult } from '../../engine/development';
import type { AppSettings } from '../../engine/save';
import type { Game } from '../../game/state';
import { fmtDateFull } from '../../ui/format';
import type { DrawSpeed } from '../draw/useDrawPlayer';
import { buildRows } from './ratingScript';
import type { PrevRound } from './RatingParts';
import { ChangesBox, Overview, StageBox, SummaryBox, TopBox } from './RatingBoard';
import { DashBox } from '../../ui/DashPage';
import ClubCrest from '../../components/ClubCrest';
import { RatingIntro } from './RatingIntro';
import { useRatingPlayer } from './useRatingPlayer';

export function RatingShow({ g, results, anlass, settings, onSettings, onClose }: {
  g: Game; results: RatingResult[]; anlass: string; settings: AppSettings;
  onSettings: (s: AppSettings) => void; onClose: () => void;
}) {
  const [speed, setSpeed] = useState<DrawSpeed>(settings.ratingSpeed ?? settings.drawSpeed ?? 'normal');
  const rows = useMemo(() => buildRows(g, results), [g, results]);
  const steps = useMemo(() => rows.map((r) => ({ delta: r.delta, big: Math.abs(r.delta) >= 2 || (!!r.r.tag && r.delta !== 0) })), [rows]);
  const [manual, setManual] = useState(!!settings.ratingStepwise);
  const [hideNext, setHideNext] = useState(false);
  const p = useRatingPlayer(steps, speed, manual);
  const [picked, setPicked] = useState<number | null>(null);
  const date = g.calendar.currentDate;
  const club = g.clubs[g.managedClubId];
  const prev: PrevRound | null = useMemo(() => {
    const rs = (g.ratingRounds ?? []).filter((r) => r.date < date);
    return rs.length ? rs[rs.length - 1] : null;
  }, [g, date]);

  useEffect(() => {
    if (speed !== settings.ratingSpeed) onSettings({ ...settings, ratingSpeed: speed });
  }, [speed]);

  // Leertaste = Pause, Esc = bis zum Ende springen bzw. schließen.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('.cmx-overlay, .pp-overlay')) return;
      if (p.phase === 'intro' && !p.started) {
        if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); p.start(); }
        else if (e.key === 'Escape') { e.preventDefault(); p.skipAll(); }
        return;
      }
      if (e.code === 'Space') { e.preventDefault(); if (p.phase !== 'done') p.togglePause(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (p.phase !== 'done') p.advance(); }
      else if (e.key === 'Escape') { e.preventDefault(); if (p.phase === 'done') onClose(); else p.skipAll(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [p, onClose]);

  const intro = p.phase === 'intro';
  const done = p.phase === 'done';
  const row = !intro && !done ? rows[p.step] : picked != null ? rows[picked] : undefined;
  const countMs = speed === 'langsam' ? 1400 : speed === 'schnell' ? 500 : 900;

  const prevLine = prev && prev.n
    ? `Letzte Runde (${prev.label}): ${prev.ups} besser, ${prev.downs} schlechter, Ø ${(prev.sum / prev.n >= 0 ? '+' : '−')}${Math.abs(prev.sum / prev.n).toFixed(2).replace('.', ',')}.`
    : null;
  const close = () => { if (hideNext) onSettings({ ...settings, ratingShow: 'aus' }); onClose(); };

  const progress = <span className="rv-prog"><span className="rv-prog-bar"><i style={{ width: `${Math.round((Math.min(p.shown, rows.length) / Math.max(1, rows.length)) * 100)}%` }} /></span>{Math.min(p.shown, rows.length)} / {rows.length} bewertet</span>;
  const shownIdx = !intro && !done ? p.step : picked;

  return (
    <div className={`rv-overlay ${p.paused ? 'paused' : ''}`} role="dialog" aria-label={`Bewertungsrunde ${anlass}`}>
      <div className="rv">
        <header className="rv-head">
          {club && <ClubCrest club={club} size={40} />}
          <div className="rv-titles">
            <h2 className="rv-title">Auf- und Abwertungsrunde</h2>
            <div className="rv-subtitle">{club?.name} · {anlass} · {fmtDateFull(date)}</div>
          </div>
          <div className="rv-head-r">
            {p.started && !done && (
              <button className="rv-hbtn" onClick={p.togglePause} title="Leertaste">
                <Icon name={p.paused ? 'play' : 'pause'} size={18} /> {p.paused ? 'Fortsetzen' : 'Pause'}
              </button>
            )}
            {!done && <button className="rv-hbtn" onClick={p.skipAll} title="Esc"><Icon name="skip" size={18} /> Bis zum Ende springen</button>}
          </div>
        </header>

        <div className={`rv-body ${intro ? 'is-intro' : ''}`}>
          <Overview rows={rows} shown={p.shown} current={done ? -1 : p.step} picked={done ? picked : null} right={progress}
            onPick={(i) => { if (done) setPicked(picked === i ? null : i); }} />
          {intro && (
            <DashBox className="rv-intro" title="So wird bewertet" rows={2}>
              <RatingIntro g={g} label={anlass} date={date} count={rows.length} onStart={p.start} onSkip={p.skipAll} />
            </DashBox>
          )}
          {!intro && (row && shownIdx != null
            ? <StageBox row={row} club={club} phase={done ? 'done' : p.phase} reduced={p.reduced} countMs={countMs} index={shownIdx} total={rows.length} />
            : <SummaryBox rows={rows} prevLine={prevLine} onPick={(i) => setPicked(i)} />)}
          {!intro && (done && picked == null
            ? <TopBox rows={rows} club={club} onPick={(i) => setPicked(i)} />
            : <ChangesBox row={row} holding={done || p.phase === 'hold'} />)}
        </div>

        <footer className="rv-foot">
          <label className="rv-check"><input type="checkbox" checked={manual} onChange={(e) => { setManual(e.target.checked); onSettings({ ...settings, ratingSpeed: speed, ratingStepwise: e.target.checked }); }} /> Jeden Spieler einzeln bestätigen</label>
          <span className="rv-foot-lbl">Geschwindigkeit</span>
          <div className="seg-group">
            {(['langsam', 'normal', 'schnell'] as DrawSpeed[]).map((v) => (
              <button key={v} className={`seg-btn ${speed === v ? 'active' : ''}`} onClick={() => setSpeed(v)}>
                {v === 'langsam' ? 'Langsam' : v === 'normal' ? 'Normal' : 'Schnell'}
              </button>
            ))}
          </div>
          <label className="rv-check"><input type="checkbox" checked={hideNext} onChange={(e) => setHideNext(e.target.checked)} /> Künftig nur die kurze Liste zeigen</label>
          <span className="rv-foot-sp" />
          {done
            ? <>{picked != null && <button className="b3 b3-l" onClick={() => setPicked(null)}>Zur Bilanz</button>}<button className="b3 b3-l b3-primary rv-ok" onClick={close} title="Esc">OK</button></>
            : <button className="b3 b3-l b3-primary rv-ok" onClick={p.advance} title="Enter">{intro ? 'Starten' : 'Spieler vor'}</button>}
        </footer>
      </div>
    </div>
  );
}
