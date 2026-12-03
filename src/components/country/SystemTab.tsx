// Länderprofil › Ligensystem: Pyramide des Landes mit Zeiträumen und Pokalen des Landes
// (components/competition/LeagueSystemBox.tsx). Einziger Ort des Ligensystems (Wunsch Pascal
// 12/2026: nicht mehr unter Wettbewerbe, nur über die Länderflagge).
import { useMemo } from 'react';
import { countrySystem } from '../../game/countryProfile';
import { DashBox, Empty } from '../../ui/DashPage';
import { presetSubTab } from '../../ui/SubTabs';
import { LeagueSystemBox } from '../competition/LeagueSystemBox';
import type { CountryTabProps } from './parts';

export default function SystemTab({ g, c, pyramid, onGoto }: CountryTabProps) {
  const s = countrySystem(c, pyramid);
  // Archivierte Ligen (DDR, aufgelöste Staaten) zeigen ihren letzten Stand mit Stempel „Archiviert“.
  const ok = !!s && (!!s.sys.archive || (s.sys.available !== false && s.sys.levels.length > 0));
  const pick = useMemo(() => ({ side: s?.side ?? 'west', country: s?.side === 'abroad' ? s.sys.key : '' }), [s?.side, s?.sys.key]);
  // „Ganze Wertung“ → Wettbewerbe › International › Fünfjahreswertung.
  const onCoef = onGoto ? () => { presetSubTab('intl-tab', 'coef'); onGoto('international'); } : undefined;
  if (ok) return <LeagueSystemBox g={g} data={pyramid} pick={pick} onCoef={onCoef} className="cnx-pyr" />;
  return (
    <DashBox title="Ligensystem" span={3} rows={2} right={`Saison ${pyramid.season}`} className="lp-box-page cnx-pyr">
      <Empty icon="stats">{c.kind === 'continent' ? `${c.name} läuft nur im Hintergrund: je Saison werden Meister und Kontinentalpokal ausgelost – ohne Ligen, Spieltage und Kader.` : c.kind === 'none' ? `Die Ligen von ${c.name} laufen im Spiel nicht mit – keine Daten.` : s?.sys.note ?? `${c.name} hat in dieser Saison keine eigenen Ligen – keine Daten.`}</Empty>
    </DashBox>
  );
}
