// Wettbewerbe › Liga, oben rechts über „Begegnungen“ und „Bestenlisten“ (Wunsch Pascal 12/2026, Mockup
// „2-zwei-boxen-7“): links eine schmale Box mit der Reliefkarte des Landes, rechts die Box „Titelträger“
// (Meister, Pokalsieger, Supercup, Rekordmeister, Rekordpokalsieger – Stand zur gezeigten Saison).
// Höhe und Raster setzt CompetitionPage (useCrownLayout): die Boxen darunter beginnen auf Höhe von Tabellenplatz 7.
import { useLayoutEffect, useMemo } from 'react';
import type { Game } from '../../../game/state';
import type { StatsCountry } from '../../../game/competitionCountry';
import { countryRef, titleHolders } from '../../../game/countryProfile';
import type { SuperCupState } from '../../../game/superCupGame';
import { DashBox } from '../../../ui/DashPage';
import { CountryRelief, reliefCode } from '../../../components/country/CountryRelief';
import { TeamName } from './parts';

/**
 * Rechte Boxen auf das Zeilenraster der Tabelle (Mockup Variante 4): misst Tabellenplatz 7 und setzt auf der Seite
 * --cmp-top (Abstand der Boxen „Begegnungen“/„Bestenlisten“ oben), --cmp-rowh (Zeilenhöhe der Tabelle) und
 * --cmp-board-n (ganze Zeilen in den Bestenlisten). Ohne Tabelle (< 10 Plätze) bleibt alles wie bisher.
 */
export function useCrownLayout(page: React.RefObject<HTMLElement | null>, active: boolean, key: string): void {
  useLayoutEffect(() => {
    const el = page.current;
    if (!el || !active) return;
    const apply = () => {
      const rows = el.querySelectorAll<HTMLElement>('.cmp-main .cmp-table tbody tr');
      const main = el.querySelector<HTMLElement>('.cmp-main');
      const md = el.querySelector<HTMLElement>('.cmp-mdbox');
      if (!main || !md || rows.length < 10 || !md.offsetHeight) return;
      const k = md.getBoundingClientRect().height / md.offsetHeight || 1;
      const row = rows[6].getBoundingClientRect();
      const rh = rows[0].getBoundingClientRect().height / k;
      const body = md.querySelector<HTMLElement>('.dbox-body');
      el.style.setProperty('--cmp-rowh', `${rh}px`);
      // Kopf + Innenabstand der Box über dem ersten Eintrag (gleich in beiden Boxen)
      const bodyOff = body ? (body.getBoundingClientRect().top - md.getBoundingClientRect().top) / k : 0;
      const top = Math.max(0, (row.top - main.getBoundingClientRect().top) / k - bodyOff);
      el.style.setProperty('--cmp-top', `${top}px`);
      const board = el.querySelector<HTMLElement>('.cmp-board');
      if (board) el.style.setProperty('--cmp-gap', `${(board.getBoundingClientRect().left - md.getBoundingClientRect().right) / k}px`);
      const list = board?.querySelector<HTMLElement>('.cmp-board-body');
      if (board && list) {
        const avail = (board.getBoundingClientRect().bottom - list.getBoundingClientRect().top) / k - 12;
        el.style.setProperty('--cmp-board-n', String(Math.max(3, Math.floor(avail / rh))));
      }
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => { ro.disconnect(); for (const v of ['--cmp-rowh', '--cmp-top', '--cmp-board-n', '--cmp-gap']) el.style.removeProperty(v); };
  }, [page, active, key]);
}

export function TitleCrown({ g, country, season }: { g: Game; country: StatsCountry; season: string }) {
  const ref = useMemo(() => countryRef(g, country.flag), [g, country.flag]);
  const rows = useMemo(() => titleHolders(g, ref, season, (g as Game & { superCup?: SuperCupState }).superCup?.archive ?? []), [g, ref, season]);
  // Karte zum Saisonbeginn (vor der Einheit: Westdeutschland)
  const code = reliefCode(country.flag, `${season.slice(0, 4)}-08-01`);
  return (
    <div className="cmp-crown">
      {code && (
        <DashBox title={country.name} className="cmp-mapbox">
          <CountryRelief code={code} name={country.name} />
        </DashBox>
      )}
      <DashBox title="Titelträger" right={season} className="cmp-titles">
        {rows.length ? rows.map((r) => (
          <div key={r.label} className="cmp-title-row">
            <span className="cmp-title-k">{r.label}</span>
            <span className="cmp-title-v"><TeamName g={g} id={r.clubId} season={r.season} size={22} /></span>
            <span className="cmp-title-n">{r.note}</span>
          </div>
        )) : <div className="dnote">Für {country.name} sind noch keine Titelträger bekannt.</div>}
      </DashBox>
    </div>
  );
}
