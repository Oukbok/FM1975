// =============================================================================
// Aufstellung › Kaderliste: Umschalter zwischen Übersicht / Leistung / Karriere (Mockups 12/2026).
//   u1 Reiter im blauen Box-Kopf · u2 Reiterleiste über der Tabelle · u3 Blättern ‹ › mit Punkten
//   u4 Fußleiste unten · u5 Auswahlliste „Ansicht“ (Platz für weitere Ansichten)
// =============================================================================
import { useEffect, useState, type MouseEvent } from 'react';
import Select from '../../ui/Select';
import Icon from '../Icon';
import { VIEW_TABS, useSquadMock, type SquadViewKey } from './squadViews';

export type SquadTab = 'over' | 'perf' | 'career';

const tabOf = (v: SquadViewKey): SquadTab => (v === 'l1' || v === 'l2' ? 'perf' : v === 'l3' ? 'career' : 'over');

/** Zustand der Kaderliste: gewählter Reiter und die Ansicht dazu. */
export function useSquadView() {
  const m = useSquadMock();
  const [tab, setTab] = useState<SquadTab>(tabOf(m.view));
  useEffect(() => setTab(tabOf(m.view)), [m.view, m.sw]);
  const over: SquadViewKey = m.view.startsWith('g') || m.view === 'base' ? m.view : 'g2';
  const perf: SquadViewKey = m.view === 'l1' ? 'l1' : 'l2';
  const view: SquadViewKey = m.sw === 'u0' ? m.view : tab === 'over' ? over : tab === 'perf' ? perf : 'l3';
  return { tab, setTab, view, sw: m.sw };
}

const stop = (e: MouseEvent) => e.stopPropagation();

/** u1: kleine Reiter rechts im blauen Box-Kopf (statt „25 Spieler“). */
export function HeadTabs({ tab, setTab }: { tab: SquadTab; setTab: (t: SquadTab) => void }) {
  return (
    <span className="sqv-headtabs" onClick={stop}>
      {VIEW_TABS.map((t) => <button key={t.k} className={tab === t.k ? 'on' : ''} onClick={() => setTab(t.k)}>{t.label}</button>)}
    </span>
  );
}

/** u2: Reiterleiste über der Tabelle, volle Breite, gewählter Reiter Navy gefüllt. */
export function TabBar({ tab, setTab, count }: { tab: SquadTab; setTab: (t: SquadTab) => void; count: number }) {
  return (
    <div className="sqv-tabbar">
      <span className="sqv-seg">
        {VIEW_TABS.map((t) => <button key={t.k} className={`dchip ${tab === t.k ? 'on' : ''}`} onClick={() => setTab(t.k)}>{t.label}</button>)}
      </span>
      <span className="sqv-count">{tab === 'career' ? 'Laufbahn' : 'Saison 2020/21'}</span>
    </div>
  );
}

/** u3: Blättern mit Pfeilen und Punkten (wie Seiten eines Ordners). */
export function Pager({ tab, setTab }: { tab: SquadTab; setTab: (t: SquadTab) => void }) {
  const i = VIEW_TABS.findIndex((t) => t.k === tab);
  const go = (d: number) => setTab(VIEW_TABS[(i + d + VIEW_TABS.length) % VIEW_TABS.length].k);
  return (
    <div className="sqv-pager">
      <button className="sqv-arrow" onClick={() => go(-1)} aria-label="Vorherige Ansicht"><Icon name="navPrev" size={18} /></button>
      <span className="sqv-pager-mid">
        <span className="sqv-pager-name">{VIEW_TABS[i].label}</span>
        <span className="sqv-dots">{VIEW_TABS.map((t, j) => <i key={t.k} className={j === i ? 'on' : ''} onClick={() => setTab(t.k)} />)}</span>
      </span>
      <button className="sqv-arrow" onClick={() => go(1)} aria-label="Nächste Ansicht"><Icon name="navNext" size={18} /></button>
    </div>
  );
}

/** u4: Fußleiste unten in der Box. */
export function FootBar({ tab, setTab, count }: { tab: SquadTab; setTab: (t: SquadTab) => void; count: number }) {
  return (
    <div className="sqv-footbar">
      <span className="sqv-count">{count} Spieler</span>
      <span className="sqv-seg">
        {VIEW_TABS.map((t) => <button key={t.k} className={`dchip ${tab === t.k ? 'on' : ''}`} onClick={() => setTab(t.k)}>{t.label}</button>)}
      </span>
    </div>
  );
}

const MORE = [
  { value: 'over', label: 'Übersicht' }, { value: 'perf', label: 'Leistung (Saison)' }, { value: 'career', label: 'Karriere' },
  { value: 'x-contract', label: 'Verträge & Gehalt', disabled: true }, { value: 'x-dev', label: 'Entwicklung', disabled: true },
];

/** u5: Auswahlliste „Ansicht“ – lässt später weitere Ansichten zu (Verträge, Entwicklung …). */
export function ViewSelect({ tab, setTab, count }: { tab: SquadTab; setTab: (t: SquadTab) => void; count: number }) {
  return (
    <div className="sqv-tabbar sqv-selbar">
      <span className="sqv-sel-label">Ansicht</span>
      <Select size="s" width={240} value={tab} onChange={(v) => !v.startsWith('x-') && setTab(v as SquadTab)} options={MORE} />
      <span className="sqv-count">{count} Spieler</span>
    </div>
  );
}
