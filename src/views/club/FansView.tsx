import { ensureEnvironment } from '../../game/environmentGame';
import { Game } from '../../game/state';
import { SubTabsPage, useSubTab } from '../../ui/SubTabs';
import { ensureFanState, rivalViews } from '../../game/rivalryGame';
import { RivalryTab } from './fans/RivalryTab';
import { FanSceneTab } from './fans/FanSceneTab';
import { FansOverview } from './fans/FansOverview';

// =============================================================================
// FANS — Überblick (Leitbild, Heimspiele, Rivalitäten, Mitglieder), Rivalitäten, Fanszene
// =============================================================================
type FansTab = 'overview' | 'rivals' | 'scene';

export function FansView({ g }: { g: Game }) {
  const [tab, setTab] = useSubTab<FansTab>('fans-tab', 'overview');
  const env = ensureEnvironment(g);
  ensureFanState(g, env);
  const tabs = [
    { id: 'overview' as FansTab, label: 'Überblick' },
    { id: 'rivals' as FansTab, label: 'Rivalitäten', count: rivalViews(g).length },
    { id: 'scene' as FansTab, label: 'Fanszene', count: env.scene?.groups.length },
  ];
  return (
    <SubTabsPage tabs={tabs} active={tab} onSelect={setTab}>
      {tab === 'rivals' ? <RivalryTab g={g} /> : tab === 'scene' ? <FanSceneTab g={g} /> : <FansOverview g={g} onTab={setTab} />}
    </SubTabsPage>
  );
}
