// =============================================================================
// TEXTMODUS – eigene Oberfläche ohne Menü (Aufbau nach dem EA-Textmodus).
// Links: Kopf-Bühne (Wappen, Ergebnis, Chancen-Meter, Uhr, Zeitleiste) und die
// Ereignisliste mit Szenen-Blöcken. Rechts ein Raster 2 × 2 (Wunsch Pascal 12/2026,
// Mockup 4): Aufstellung mit Reitern Team/Gegner/Taktik/Tabelle | Statistik mit
// Schiedsrichter / Tabelle live (auch Ligaphase, Gruppe) | Konferenz (andere Spiele
// des Spieltags, game/conference.ts); darunter Knöpfe. Wechsel und Umstellungen laufen über
// den eigenen Wechsel-Bildschirm (changes/ChangesScreen.tsx).
// =============================================================================
import { WeatherGlyph } from '../../components/WeatherGlyph';
import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../../components/Icon';
import PlayerModal from '../../components/PlayerModal';
import type { MatchSim } from '../../engine/match/sim';
import type { MatchOutcome } from '../../engine/match/types';
import { Narrator, type Line } from '../../data/ticker/narrator';
import type { OwnMatchInfo } from '../../game/ownMatch';
import type { Game } from '../../game/state';
import type { AppSettings } from '../../engine/save';
import { fmtDateFull } from '../../ui/format';
import { StatsPanel, TacticsPanel } from './MatchPanels';
import { EndTab, verdictOf } from './MatchDialogs';
import { useTicker, SPEEDS, type TextSpeed } from './useTicker';
import { Stage } from './board/Stage';
import { SidelineBox } from './board/Sideline';
import { TickerList } from './board/TickerList';
import { LineupBoard } from './board/LineupBoard';
import { OptionsBox, optOn, SpeedButtons } from './board/OptionsBox';
import { RefereeBox, TablePanel } from './board/SidePanels';
import { ConferenceView, LiveTableView } from './board/InfoBoxes';
import { buildConference } from '../../game/conference';
import { makeStopCheck, type StopOpts } from './board/stops';
import { ChangesScreen, type ChangesTab } from './changes/ChangesScreen';

const WEATHER: Record<string, string> = {
  sonnig: 'Sonnig', bewoelkt: 'Bewölkt', regen: 'Regen', schnee: 'Schnee', hitze: 'Hitze', wind: 'Windig', nebel: 'Nebel',
};
type RTab = 'end' | 'team' | 'taktik' | 'gegner' | 'tabelle';
const RTABS: [RTab, string][] = [['end', 'Abpfiff'], ['team', 'Team'], ['gegner', 'Gegner'], ['taktik', 'Taktik'], ['tabelle', 'Tabelle']];

export function MatchScreen({ g, sim, info, settings, onSettings, onComplete, onFinish }: {
  g: Game; sim: MatchSim; info: OwnMatchInfo; settings: AppSettings;
  onSettings: (s: AppSettings) => void;
  /** Abpfiff: Ergebnis verbuchen (einmalig) – mit allen gezeigten Zeilen für den Spielbericht. */
  onComplete: (lines: Line[]) => MatchOutcome;
  /** „Weiter“ nach dem Abschluss. */
  onFinish: () => void;
}) {
  const side = info.side;
  const opp = side === 'home' ? 'away' : 'home';
  const suspense = optOn(settings, 'matchSuspense');
  const nar = useMemo(() => new Narrator(sim, { mySide: side, suspense, markup: true }), [sim, side]);
  // „Langsam“ gibt es seit 12/2026 nicht mehr (Pause + 3 Stufen, Wunsch Pascal) → alte Einstellung wird „Normal“
  const [speed, setSpeed] = useState<TextSpeed>(settings.matchTextSpeed && SPEEDS.includes(settings.matchTextSpeed) ? settings.matchTextSpeed : 'normal');
  const [rtab, setRtab] = useState<RTab>('team');
  const [btab, setBtab] = useState<'tabelle' | 'konferenz'>('tabelle');
  // Andere Spiele des Spieltags, einmal beim Anpfiff durchgerechnet (Wunsch Pascal 4.12.2026)
  const conf = useMemo(() => buildConference(g, info), [info.matchId]); // eslint-disable-line react-hooks/exhaustive-deps
  const [optsOpen, setOptsOpen] = useState(false);
  const [cs, setCs] = useState<{ tab?: ChangesTab; pane?: 'system' | 'taktik'; wasPaused: boolean } | null>(null);
  const [profile, setProfileRaw] = useState<string | null>(null);
  const profPaused = useRef(false);
  const stopOpts = useRef<StopOpts>({ stopSubs: true, stopLate: false, stopBehind: false, autoSubs: false });
  stopOpts.current = {
    stopSubs: optOn(settings, 'matchStopSubs'), stopLate: optOn(settings, 'matchStopLate'),
    stopBehind: optOn(settings, 'matchStopBehind'), autoSubs: optOn(settings, 'matchAutoSubs'),
  };
  const stopCheck = useMemo(() => makeStopCheck(sim, side, () => stopOpts.current), [sim, side]);
  const { state, act, setPaused, finishHalftime, skip } = useTicker(sim, nar, {
    speed, suspense, halftimeTalk: optOn(settings, 'matchHalftimeTalk'), stopCheck,
  });
  const [outcome, setOutcome] = useState<MatchOutcome | null>(null);
  useEffect(() => { if (state.ended && !outcome) setOutcome(onComplete(state.all)); }, [state.ended]);
  // Abpfiff: Reiter „Abpfiff“ mit Noten öffnen (früher eigenes Fenster).
  useEffect(() => { if (state.ended) setRtab('end'); }, [state.ended]);

  // Co-Trainer (Option „Automatische Auswechslungen“) in der Engine setzen
  const t = sim.team(side);
  t.coach = { autoSubs: stopOpts.current.autoSubs };

  // Tempo merken (gilt auch beim nächsten Spiel)
  useEffect(() => { if (speed !== settings.matchTextSpeed) onSettings({ ...settings, matchTextSpeed: speed }); }, [speed]);

  // Leertaste = Pause (nicht, solange der Wechsel-Bildschirm offen ist)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.code !== 'Space' && e.code !== 'End') || cs || state.halftimePending || state.stop || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      // Ende = bis zur Pause bzw. zum Abpfiff vorspulen (früher runder Knopf, seit 12/2026 nur noch Taste)
      e.preventDefault(); if (e.code === 'End') skip(); else setPaused(!state.paused);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state, setPaused, skip, cs]);

  /** Spielerprofil öffnen: Ticker hält solange an. */
  function setProfile(id: string | null) {
    if (id && !profile) { profPaused.current = state.paused; setPaused(true); }
    if (!id && profile && !changesOpen) setPaused(profPaused.current);
    setProfileRaw(id);
  }
  const forced = !state.ended && (state.halftimePending || !!state.stop);
  const changesOpen = forced || !!cs;
  const openChanges = (tab?: ChangesTab, pane?: 'system' | 'taktik') => {
    if (state.ended || sim.finished || sim.phase === 'shootout') return;
    setCs({ tab, pane, wasPaused: state.paused });
    setPaused(true);
  };
  const closeChanges = (apply?: () => void) => {
    if (apply) act(apply);
    const was = cs?.wasPaused ?? false;
    setCs(null);
    if (forced) finishHalftime(); else setPaused(was);
  };
  const prof = profile ? g.players[profile] : null;

  return (
    <div className="ms-root tm-root">
      <div className="ms-top">
        <div className="ms-top-l">
          <span className="ms-comp">Textmodus</span>
          <span className="ms-dim">{fmtDateFull(info.date)}</span>
          <span className="ms-dim ms-wx"><WeatherGlyph w={sim.weather} size={30} /> {WEATHER[sim.weather] ?? sim.weather}</span>
          <span className="ms-dim">{sim.attendance.toLocaleString('de-DE')} Zuschauer</span>
          {sim.derby && <span className="ms-pill">Derby</span>}
          {state.paused && !changesOpen && <span className="ms-pill">Pause</span>}
        </div>
        <div className="ms-top-r">
          <button type="button" className="b3 b3-primary tm-change-btn" onClick={() => openChanges()} disabled={state.ended || sim.phase === 'shootout'}>
            <Icon name="swap" size={22} /> Wechsel / Taktik
          </button>
        </div>
      </div>

      <div className="tm-main">
        <div className="tm-left">
          <Stage g={g} sim={sim} info={info} score={state.score} pens={state.pens} clock={state.clock}
            revealing={state.revealing} shownSeq={state.shownSeq} history={state.history} current={state.current} />
          <TickerList sim={sim} history={state.history} current={state.current} revealing={state.revealing} mySide={side} onPlayer={setProfile} />
        </div>
        <div className="tm-right">
          <div className="tm-quad">
            <div className="ms-panel tm-rpanel">
              <div className="tm-tabs" role="tablist">
                {RTABS.filter(([id]) => id !== 'end' || state.ended).map(([id, label]) => (
                  <button key={id} role="tab" aria-selected={rtab === id} className={rtab === id ? 'on' : ''} onClick={() => setRtab(id)}>{label}</button>
                ))}
              </div>
              <div className="tm-rbody">
                {rtab === 'end' && state.ended && <EndTab g={g} sim={sim} side={side} outcome={outcome} />}
                {rtab === 'team' && <LineupBoard sim={sim} mySide={side} view={side} act={act} onPlayer={setProfile} />}
                {rtab === 'gegner' && <LineupBoard sim={sim} mySide={side} view={opp} act={act} onPlayer={setProfile} />}
                {rtab === 'taktik' && <div className="tm-pad"><TacticsPanel sim={sim} side={side} act={act} /></div>}
                {rtab === 'tabelle' && <TablePanel g={g} sim={sim} info={info} live={false} />}
              </div>
            </div>
            <div className="ms-panel tm-qbox">
              <div className="tm-box-head"><span>Seitenlinie</span></div>
              <SidelineBox sim={sim} side={side} act={act} />
            </div>
            <div className="ms-panel tm-qbox">
              <div className="tm-tabs" role="tablist">
                {([['tabelle', 'Tabelle live'], ['konferenz', 'Konferenz']] as const).map(([id, label]) => (
                  <button key={id} role="tab" aria-selected={btab === id} className={btab === id ? 'on' : ''} onClick={() => setBtab(id)}>{label}</button>
                ))}
              </div>
              {btab === 'tabelle'
                ? <div className="tm-qbody tm-qfull"><LiveTableView g={g} sim={sim} info={info} live conf={conf} /></div>
                : <div className="tm-qbody"><ConferenceView g={g} sim={sim} info={info} conf={conf} /></div>}
            </div>
            <div className="ms-panel tm-qbox">
              <div className="tm-box-head"><span>Statistik</span></div>
              <div className="tm-qstat">
                <StatsPanel sim={sim} seq={state.ended ? undefined : state.doneSeq} />
                <RefereeBox sim={sim} info={info} bare seq={state.ended ? undefined : state.doneSeq} />
              </div>
            </div>
          </div>
          {state.ended ? (
            <div className="tm-actions tm-end-bar">
              <span className={`tm-end-verdict ${verdictOf(sim, side, outcome).tone}`}>{verdictOf(sim, side, outcome).text}</span>
              <button type="button" className="b3 b3-primary tm-end-btn ms-continue" onClick={onFinish}>Weiter</button>
            </div>
          ) : (
          <div className="tm-actions">
            <SpeedButtons speed={speed} paused={state.paused}
              onPause={() => setPaused(!state.paused)}
              onSpeed={(s) => { setSpeed(s); if (state.paused) setPaused(false); }} />
            <div className="tm-act-grid">
              <button type="button" className="ms-btn" onClick={() => openChanges('gespraeche')} disabled={state.ended}><Icon name="talk" size={20} />Anweisungen</button>
              <button type="button" className="ms-btn" onClick={() => openChanges('aufstellung', 'system')} disabled={state.ended}><Icon name="lineup" size={20} />Aufstellung</button>
              <button type="button" className="ms-btn" onClick={() => openChanges('aufstellung', 'taktik')} disabled={state.ended}><Icon name="tactics" size={20} />Taktik</button>
              <button type="button" className={`ms-btn ${optsOpen ? 'on' : ''}`} onClick={() => setOptsOpen(!optsOpen)}><Icon name="settings" size={20} />Einstellungen</button>
            </div>
          </div>
          )}
          {optsOpen && (
            <div className="tm-opt-pop">
              <OptionsBox settings={settings} onSettings={onSettings} speed={speed} onSpeed={setSpeed} />
            </div>
          )}
        </div>
      </div>

      {changesOpen && !state.ended && (
        <ChangesScreen sim={sim} side={side} reason={state.stop} halftime={state.halftimePending}
          initialTab={cs?.tab} initialPane={cs?.pane}
          autoSubs={stopOpts.current.autoSubs} onAutoSubs={(v) => onSettings({ ...settings, matchAutoSubs: v })}
          onConfirm={(apply) => closeChanges(apply)} onCancel={() => closeChanges()} onPlayer={setProfile} />
      )}
      {prof && (
        <div className="tm-profile">
          <PlayerModal player={prof} club={g.clubs[prof.clubId]} today={g.calendar.currentDate} season={g.season} onClose={() => setProfile(null)} />
        </div>
      )}
    </div>
  );
}
