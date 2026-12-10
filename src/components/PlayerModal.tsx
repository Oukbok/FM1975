// =============================================================================
// PlayerModal — großes Spielerprofil nach dem Vorbild EA Fussball Manager („Profil 2“)
//   oben links  Nummer + Name, Verein, Wappen mit Gesicht, Steckbrief (player/ProfileHead)
//   oben rechts Positionsfeld, Saisonbilanz, Vertragsstatus (player/ProfileTop)
//   unten links Fähigkeiten – immer sichtbar (player/SkillsPanel)
//   unten rechts Reiter: [Zusatz] · Allgemein · Details · Statistik · Entwicklung · Historie · Vertrag · Kaderstatus (Reiter Wünsche/Bericht entfernt, Wunsch Pascal 12/2026:
//               die Wünsche stehen am Verhandlungstisch, der Scoutbericht öffnet über die Aktionsleiste),
//               ein Klick auf eine Fähigkeit links zeigt sie im Reiter Entwicklung,
//               darunter die Aktionsleiste (player/ActionBar: Gespräch, Vertrag, Transferliste, Leihe, Verein)
//   Knöpfe oben rechts: vorheriger/nächster Spieler im Kader (wenn `squad` übergeben), Schließen.
//   Die Teile liegen in src/components/player/, CSS in styles/28-profile2.css.
// =============================================================================
import { isCampGuess } from '../game/knowledge';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Player, Club, Position } from '../types';
import Icon from './Icon';
import { clubAccent } from '../ui/clubAccent';
import { preloadFace } from './PlayerAvatar';
import ProfileHead from './player/ProfileHead';
import ProfileBand from './player/ProfileBand';
import ProfileTop from './player/ProfileTop';
import SkillsPanel from './player/SkillsPanel';
import { bestPositions } from './player/profileData';
import GeneralTab from './player/GeneralTab';
import DetailsTab from './player/DetailsTab';
import StatsTab from './player/StatsTab';
import DevTab from './player/DevTab';
import ContractTab, { Negotiation } from './player/ContractTab';
import ReportTab from './player/ReportTab';
import CareerTab from './player/CareerTab';
import RoleTab from './player/RoleTab';
import ActionBar from './player/ActionBar';
import { useClubProfile } from './club/ClubLink';
import { isEstimated, shownPlayer } from '../game/knowledge';
import { useCloseOnAction } from '../ui/closeProfiles';
import { isRetired } from '../game/formerProfile';
import { useProfilePage } from '../ui/profilePage';
import { ProfileTalkBar } from '../ui/ProfileTalkBar';
import { frameFit } from '../ui/floating';

export type Tab = 'extra' | 'general' | 'details' | 'stats' | 'dev' | 'career' | 'contract' | 'role' | 'wishes' | 'report'
  // frühere Reiter (Aufrufer/alte Links) – werden abgebildet
  | 'character' | 'overview' | 'attributes' | 'matches' | 'season' | 'development' | 'medical';
const TABS: [Tab, string][] = [
  ['general', 'Allgemein'], ['details', 'Details'], ['stats', 'Statistik'], ['dev', 'Entwicklung'], ['career', 'Historie'],
  ['contract', 'Vertrag'], ['role', 'Kaderstatus'],
];
const OLD_TAB: Partial<Record<Tab, Tab>> = {
  overview: 'general', attributes: 'general', character: 'general', matches: 'stats', season: 'stats', development: 'dev', wishes: 'contract', medical: 'details',
};
const mapTab = (t: Tab): Tab => OLD_TAB[t] ?? t;

export default function PlayerModal({ player, club, squad, today, season, onClose, negotiation, initialTab, extraTab, tag, zIndex }: {
  player: Player; club?: Club; squad?: Player[]; today?: string; season?: string; onClose: () => void;
  /** Stapelhöhe (ui/stackZ.ts), wenn von überall geöffnet. */
  zIndex?: number;
  /** Zusätzlicher erster Reiter (z. B. Jugend: Hochziehen/Fördervertrag bzw. Talent ansprechen). */
  extraTab?: { label: string; content: ReactNode };
  /** Ersetzt das Etikett „Jugend“ (z. B. „A-Jugend · U19“). */
  tag?: string;
  /** Vertragsverhandlung (nur eigener Verein). */
  negotiation?: Negotiation;
  initialTab?: Tab;
}) {
  const [cur, setCur] = useState<Player>(player);
  // Aktion öffnet eine neue Ansicht (Gespräch, Verhandlungstisch): Profil schließen (ui/closeProfiles.ts).
  useCloseOnAction(onClose);
  useEffect(() => setCur(player), [player]);
  const p = cur;
  // Fremde Spieler: Anzeige nur über die Schätzung (game/knowledge.ts `shownPlayer`, Mitte der Spannen);
  // Aktionen/Verträge/Einstellungen bekommen den echten Spieler.
  const g = useClubProfile()?.game;
  const v = shownPlayer(g, p);
  const [tab, setTab] = useState<Tab>(mapTab(initialTab ?? 'general'));
  const [, bump] = useState(0);
  const changed = () => bump((n) => n + 1);
  const best = useMemo(() => bestPositions(v), [v]);
  // Gewählte Position je Spieler: beim Blättern sofort die beste Position des neuen Spielers
  // (ohne Zwischenbild mit der Auswahl des vorigen – sonst blitzt „Position trainieren“ auf).
  const [pick, setPick] = useState<{ id: string; pos: Position } | null>(null);
  const sel: Position = pick && pick.id === p.id ? pick.pos : (best[0]?.pos ?? p.naturalPosition);
  const setSel = (pos: Position) => setPick({ id: p.id, pos });
  // Anzeige im Diagramm (Reiter Entwicklung); ein Klick auf eine Fähigkeit links wählt sie.
  const [devView, setDevView] = useState('zustand');
  const pickAttr = (k: string) => { setDevView(`attr:${k}`); setTab('dev'); };

  // Blättern im Kader – nicht bei Zusatz-Reiter (gehört genau zu diesem Spieler)
  const list = !extraTab && squad ? squad.filter(Boolean) : [];
  const idx = list.findIndex((x) => x.id === p.id);
  const canNav = idx >= 0 && list.length > 1;
  const go = (d: number) => { if (canNav) setCur(list[(idx + d + list.length) % list.length]); };
  // Fotos der Nachbarn vorab laden – beim Blättern steht das neue Gesicht sofort.
  useEffect(() => {
    if (!canNav) return;
    for (const d of [1, -1, 2, -2]) preloadFace(list[(idx + d + list.length * 2) % list.length]);
    // danach der übrige Kader im Leerlauf
    const t = setTimeout(() => list.forEach((x) => preloadFace(x)), 600);
    return () => clearTimeout(t);
  }, [p.id, canNav, idx, list.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      // Kästchen (z. B. „Trainingsfortschritt zeigen“) nehmen Esc/Pfeile nicht – nur Eingabefelder.
      const box = t instanceof HTMLInputElement && (t.type === 'checkbox' || t.type === 'radio');
      if (t && !box && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
      if (e.key === 'Escape') { if (pg.isTop()) onClose(); }
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Fenster-Portale gehen in den DisplayFrame (ui/modalHost.ts). Liegt das Fenster doch außerhalb
  // (kein DisplayFrame): dann dessen Skalierung nachbilden, damit es genauso aussieht wie im Spiel.
  const ref = useRef<HTMLDivElement>(null);
  // Profil als eigene Seite (ui/profilePage.ts): Bereichskopf zeigt „Spielerprofil“, Zurück schließt.
  const pg = useProfilePage('player', p.fullName, onClose, ref);
  const [zoom, setZoom] = useState<number | undefined>(undefined);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || el.closest('.display-content')) return;
    const inner = document.querySelector('.display-inner') as HTMLElement | null;
    const content = document.querySelector('.display-content') as HTMLElement | null;
    if (!inner || !content || !inner.offsetWidth) return;
    const fit = frameFit(inner);
    const z = parseFloat(getComputedStyle(content).zoom || '1') || 1;
    if (fit > 0) setZoom(fit * z);
  }, []);

  // Vereinsfarbe des Spielers (lesbar auf Papier) für Rückennummer und getönten Kopf (Wunsch Pascal 12/2026)
  const headAccent = clubAccent(club?.colors);
  // Nach dem Karriereende (game/formerPlayers.ts): Stand des letzten Spielertags, ohne Vertrag/Kaderstatus.
  const retired = isRetired(p);
  const noContract = retired || isCampGuess(p); // Camp-Talent: noch kein Vertrag
  const base = noContract ? TABS.filter(([t]) => t !== 'contract' && t !== 'role') : TABS;
  const tabs = extraTab ? [['extra', extraTab.label] as [Tab, string], ...base] : base;
  const active = (tab === 'extra' && !extraTab) || (noContract && (tab === 'contract' || tab === 'role')) ? 'general' : tab;

  return (
    <div className={`modal-overlay${pg.cls}`} onClick={pg.mode === 'popup' ? onClose : undefined} ref={ref} style={{ zoom, zIndex, ...pg.style }}>
      {pg.mode === 'talk' && <ProfileTalkBar label={pg.talkLabel} />}
      <div className="modal pp-modal pp2" onClick={(e) => e.stopPropagation()} style={{ ['--club' as string]: club?.colors.primary ?? 'var(--border)', ['--pp-club' as string]: headAccent.accent, ['--pp-club-rgb' as string]: headAccent.rgb }}>
        <div className="pp2-actions">
          {canNav && <>
            <button type="button" className="pp2-round pp2-nav-prev" onClick={() => go(-1)} title={`Vorheriger Spieler: ${list[(idx - 1 + list.length) % list.length].fullName}`}><Icon name="navPrev" size={18} /></button>
            <span className="pp2-navpos">{idx + 1}/{list.length}</span>
            <button type="button" className="pp2-round pp2-nav-next" onClick={() => go(1)} title={`Nächster Spieler: ${list[(idx + 1) % list.length].fullName}`}><Icon name="navNext" size={18} /></button>
          </>}
          <button type="button" className="pp2-round pp2-close" onClick={onClose} title="Schließen"><Icon name="close" size={18} /></button>
        </div>

        <div className="pp2-grid">
          <ProfileHead p={v} club={club} tag={retired ? (p.leftAbroad ? 'Ins Ausland gewechselt' : 'Karriereende') : tag} best={best} sel={sel} onSelect={setSel} />
          <ProfileTop p={v} sel={sel} best={best.map((b) => b.pos)} onSelect={setSel} />
          <ProfileBand p={v} />
          <SkillsPanel p={v} pos={sel} attr={active === 'dev' && devView.startsWith('attr:') ? devView.slice(5) : undefined} onAttr={isEstimated(v) ? undefined : pickAttr} />
          <div className="pp2-right">
            <nav className={`tabs pp-tabs pp2-tabs${tabs.length > 7 ? ' many' : ''}`}>
              {tabs.map(([t, l]) => <button key={t} className={`tab ${active === t ? 'active' : ''}`} onClick={() => setTab(t)}>{l}</button>)}
            </nav>
            <div className="pp2-tabbody" key={p.id + active}>
              {active === 'extra' && extraTab && <div className="pp-extra">{extraTab.content}</div>}
              {active === 'general' && <GeneralTab p={v} />}
              {active === 'details' && <DetailsTab p={v} onChange={changed} />}
              {active === 'stats' && <StatsTab p={v} />}
              {active === 'dev' && <DevTab p={v} view={devView} onView={setDevView} />}
              {active === 'career' && <CareerTab p={p} club={club} season={season} />}
              {active === 'contract' && <ContractTab p={p} squad={squad} today={today} negotiation={negotiation} />}
              {active === 'role' && <RoleTab p={p} />}
              {active === 'report' && <ReportTab p={v} squad={squad} />}
            </div>
            <ActionBar p={p} onChange={changed} />
          </div>
        </div>
      </div>
    </div>
  );
}
