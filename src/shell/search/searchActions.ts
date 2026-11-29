// Suche in der Kopfleiste: was ein Treffer öffnet – Spieler-/Vereins-/Länderprofil über die
// Profil-Provider der Shell, Seiten über setScreen (+ Reiter über presetSubTab), Ligen/Pokale
// über presetCompetition (Land + Wettbewerb + Saison), Mitarbeiter über staffPreset, Wiki über openWiki.
import { useCallback } from 'react';
import { useClubProfile } from '../../components/club/ClubLink';
import { useCountryProfile } from '../../components/country/CountryProfileContext';
import { usePlayerProfile } from '../../components/playerMenu/PlayerLink';
import { openWiki } from '../../ui/InfoTip';
import { presetSubTab } from '../../ui/SubTabs';
import { presetCompetition } from '../../views/stats/competition/CompetitionPage';
import { presetStaffSelection } from '../../views/staff/staffPreset';
import type { Screen } from '../navigation';
import type { SearchEntry } from './searchCore';

export function useSearchOpen(setScreen: (s: Screen) => void): (e: SearchEntry) => void {
  const players = usePlayerProfile();
  const clubs = useClubProfile();
  const countries = useCountryProfile();
  return useCallback((e: SearchEntry) => {
    const t = e.target;
    switch (t.t) {
      case 'player': players?.open(e.id); break;
      case 'club': clubs?.open(e.id); break;
      case 'country': countries?.open(t.key); break;
      case 'staff': presetStaffSelection(e.id, t.own); setScreen(t.team ? 'trainerteam' : 'staff'); break;
      case 'comp':
        presetCompetition(t.season, t.key, t.cc, t.start === 'cup' ? 'cup' : 'league');
        if (t.start === 'cup') presetSubTab('cup-tab', 'landespokal');
        setScreen(t.start === 'cup' ? 'cup' : 'table');
        break;
      case 'page': if (t.tab) presetSubTab(t.tab[0], t.tab[1]); setScreen(t.screen as Screen); break;
      case 'wiki': openWiki(e.id); break;
    }
  }, [players, clubs, countries, setScreen]);
}
