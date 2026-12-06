// =============================================================================
// CountryModal — Länderprofil (Wunsch Pascal: Klick auf eine Flagge öffnet eine Übersicht
// des Landes) im Aufbau des Vereinsprofils (components/ClubModal.tsx): Kopf mit Flagge,
// Name, Kontinent und Kennzahlen, darunter Reiter, feste Fenstergröße.
//   Übersicht · Länderspiele · Nationalkader · Ligen · Ligensystem
// Geöffnet von überall über die Flaggen (CountryProfileContext.tsx), nachgeladen über
// shell/lazyParts.ts. Daten: game/countryProfile.ts.
// =============================================================================
import { useEffect, useMemo, useRef, useState } from 'react';
import { countryAlive, countryFacts, countryRef, countryRep, nationInfo } from '../../game/countryProfile';
import { countryRepValue } from '../../game/countryRepBoard';
import { pyramidFromGame } from '../../game/leaguePyramid';
import type { Game } from '../../game/state';
import { InfoTip } from '../../ui/InfoTip';
import { CountryFlag } from '../competition/CountryFlag';
import Icon from '../Icon';
import LeaguesTab from './LeaguesTab';
import MatchesTab from './MatchesTab';
import OverviewTab from './OverviewTab';
import SquadTab from './SquadTab';
import SystemTab from './SystemTab';
import { useCloseOnAction } from '../../ui/closeProfiles';
import { useProfilePage } from '../../ui/profilePage';
import { ProfileTalkBar } from '../../ui/ProfileTalkBar';
import type { CountryTabKey } from './parts';

const TABS: [CountryTabKey, string][] = [['overview', 'Übersicht'], ['matches', 'Länderspiele'], ['squad', 'Nationalkader'], ['leagues', 'Ligen'], ['system', 'Ligensystem']];

export function CountryModal({ g, countryKey, zIndex, onClose, onBack, onGoto }: {
  g: Game; countryKey: string; zIndex?: number; onChange?: () => void; onClose: () => void; onBack?: () => void; onGoto?: (screen: string) => void;
}) {
  const [tab, setTab] = useState<CountryTabKey>('overview');
  // Aktion öffnet eine neue Ansicht (Gespräch, Verhandlungstisch): Profil schließen (ui/closeProfiles.ts).
  useCloseOnAction(onClose);
  const root = useRef<HTMLDivElement>(null);
  const today = g.calendar.currentDate;
  const c = useMemo(() => countryRef(g, countryKey), [g, countryKey, g.season]); // eslint-disable-line react-hooks/exhaustive-deps
  const pyramid = useMemo(() => pyramidFromGame(g), [g, g.season, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const facts = countryFacts(g, c);
  const rep = countryRep(g, c);
  // Ligaruf wie unter Wettbewerbe › International › Ruf (auch Übersee-Länder); sonst Richtwert des Profils.
  const repVal = useMemo(() => countryRepValue(g, c.key) ?? rep?.rep ?? null, [g, c.key, rep]);
  const nat = nationInfo(g, c);
  // Profil als eigene Seite (ui/profilePage.ts): Bereichskopf zeigt „Länderprofil“, Zurück = voriges Land bzw. Schließen.
  const pg = useProfilePage('country', c.name, onBack ?? onClose, root);

  // Escape schließt nur, wenn kein anderes Profil darüber liegt.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const mine = Number(root.current?.style.zIndex || 0);
      const above = [...document.querySelectorAll<HTMLElement>('.modal-overlay')].some((el) => el !== root.current && Number(getComputedStyle(el).zIndex || 0) > mine);
      if (!above) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Kopfzeile nur Kontinent (Wunsch Pascal: „besteht“/„dein Heimatland“ ohne Mehrwert); nur ein
  // nicht mehr bestehendes Land nennt sein Ende.
  const sub = [facts.conf, countryAlive(g, c) ? null : `${facts.exists} (heute nicht mehr)`].filter(Boolean).join(' · ');
  const props = { g, c, pyramid, onGoto, onTab: setTab };

  return (
    <div ref={root} className={`modal-overlay cmx-overlay cnx-overlay${pg.cls}`} onClick={pg.mode === 'popup' ? onClose : undefined} style={{ zIndex, ...pg.style }}>
      {pg.mode === 'talk' && <ProfileTalkBar label={pg.talkLabel} />}
      <div className="modal modal-xl cmx-modal cnx-modal" onClick={(e) => e.stopPropagation()}>
        {/* Kopf wie im Spielerprofil und Vereinsprofil (Wunsch Pascal 12/2026), ohne Etikett „Heimatland“. */}
        <div className="cmx-head cnx-head">
          <span className="cnx-flag"><CountryFlag country={c.key} height={56} noLink /></span>
          <div className="cmx-id">
            <h2 className="cmx-name">{c.name}</h2>
            {sub && <div className="cmx-land">{sub}</div>}
          </div>
          <div className="pp2-keyrow cmx-keys">
            <div className="pp2-kv"><span>Ligaruf<InfoTip k="ligaruf" /></span><b className="pp2-big">{repVal != null ? repVal.toFixed(0) : '–'}</b></div>
            <div className="pp2-kv"><span>Fünfjahreswertung</span><b className="pp2-big">{rep?.rank ? `${rep.rank}.` : '–'}</b></div>
            <div className="pp2-kv"><span>Nationalteam</span><b className="pp2-big">{nat?.strength != null ? Math.round(nat.strength) : '–'}</b></div>
          </div>
        </div>
        <div className="pp2-actions cmx-actions">
          {onBack && <button type="button" className="cmx-back" onClick={onBack} title="Zurück zum vorherigen Land"><Icon name="swap" size={16} /> Zurück</button>}
          <button type="button" className="pp2-round pp2-close cmx-close" onClick={onClose} title="Schließen"><Icon name="close" size={18} /></button>
        </div>

        <nav className="tabs pp-tabs pp2-tabs cmx-tabs">
          {TABS.map(([t, l]) => <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>{l}</button>)}
        </nav>

        <div className="mx-body mx-grid cmx-body cnx-body">
          {tab === 'overview' && <OverviewTab {...props} />}
          {tab === 'matches' && <MatchesTab {...props} />}
          {tab === 'squad' && <SquadTab {...props} />}
          {tab === 'leagues' && <LeaguesTab {...props} />}
          {tab === 'system' && <SystemTab {...props} />}
        </div>
      </div>
    </div>
  );
}
