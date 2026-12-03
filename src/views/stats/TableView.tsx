import { Game } from '../../game/state';
import { SubTabsPage, useSubTab } from '../../ui/SubTabs';
import { CompetitionPage } from './competition/CompetitionPage';
import { LeagueRepPage } from './LeagueRepPage';
import { WorldLeaguesPage } from './WorldLeaguesPage';

// =============================================================================
// LIGA — drittes Menü Liga | Ligen der Welt | Ligaansehen.
//   Liga           = Tabelle aller Ligen (inkl. DDR, Historie ab 1963/64) + Bestenlisten
//                    (competition/CompetitionPage.tsx, game/competitionView.ts),
//   Ligen der Welt = höchste Liga jedes anderen Landes (WorldLeaguesPage; Klick → Reiter Liga),
//   Ligaansehen    = Ansehen/Trend/Kaufkraft aller Ligen + Investoren (LeagueRepPage).
// Die beiden letzten standen früher unter Wettbewerbe › Ligensystem; das Ligensystem selbst ist
// nur noch im Länderprofil (Wunsch Pascal 12/2026, components/country/SystemTab.tsx).
// =============================================================================
type TableTab = 'league' | 'world' | 'rep';

export function TableView({ g }: { g: Game }) {
  const [tabState, setTab] = useSubTab<TableTab>('table-tab', 'league');
  const tab: TableTab = tabState === 'world' || tabState === 'rep' ? tabState : 'league';
  const tabs = [{ id: 'league' as const, label: 'Liga' }, { id: 'world' as const, label: 'Ligen der Welt' }, { id: 'rep' as const, label: 'Ligaansehen' }];
  return (
    <SubTabsPage tabs={tabs} active={tab} onSelect={setTab}>
      {tab === 'world' ? <WorldLeaguesPage g={g} onGoto={() => setTab('league')} />
        : tab === 'rep' ? <LeagueRepPage g={g} />
          : <CompetitionPage g={g} start="league" />}
    </SubTabsPage>
  );
}
