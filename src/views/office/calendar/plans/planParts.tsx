// Kalender › Planen: gemeinsame Bausteine der acht Popups (PlanModal.tsx, plans/*.tsx). CSS 28-calplan.css
// (`.cpl-*` Rahmen, `.pl8-*` Bausteine). Einfachauswahl = Kreis (`.rad`), Mehrfachauswahl = Kästchen (`.chk`).
import type { ReactNode } from 'react';
import ClubCrest from '../../../../components/ClubCrest';
import FaceThumb from '../../../../components/FaceThumb';
import Icon from '../../../../components/Icon';
import type { IconName } from '../../../../components/iconPaths';
import type { ActivityType } from '../../../../data/activities';
import type { PlanMeta } from '../../../../game/calendarPlans';
import type { Game } from '../../../../game/state';
import type { Club, Player } from '../../../../types';
import type { PickDay } from '../PlanDatePicker';

/** Was jedes Popup bekommt. `submit` plant (game/calendarPlans.ts `planEvent`) und liefert einen Fehler oder null. */
export interface PaneProps {
  g: Game; photo: string | null;
  dayInfo: (iso: string) => PickDay; matchDays: { date: string; label: string }[];
  onClose: () => void;
  submit: (type: ActivityType, start: string, days: number, cost: number, plan: PlanMeta, label: string) => string | null;
}

export function Frame({ left, right, foot, cls = '' }: { left: ReactNode; right: ReactNode; foot: ReactNode; cls?: string }) {
  return (
    <>
      <div className={`mx-body cpl-body ${cls}`}>
        <section className="cpl-left sb-keep">{left}</section>
        <section className="cpl-right sb-keep">{right}</section>
      </div>
      <div className="mx-foot cpl-foot">{foot}</div>
    </>
  );
}

export const H4 = ({ t, sub }: { t: string; sub?: string }) => <h4 className="cpl-h">{t}{sub && <span>{sub}</span>}</h4>;
export const Kv = ({ rows }: { rows: [string, ReactNode][] }) => (
  <div className="cpl-kv">{rows.map(([k, v]) => <span key={k}><i>{k}</i><b>{v}</b></span>)}</div>
);
export const Bar = ({ v, tone = '' }: { v: number; tone?: string }) => <span className={`pl8-bar ${tone}`}><i style={{ width: `${Math.max(0, Math.min(100, v))}%` }} /></span>;
export const Hero = ({ photo, small }: { photo: string | null; small?: boolean }) => (
  <div className={`cpl-hero ${small ? 'pl8-hero-s' : ''}`} style={photo ? { backgroundImage: `url('${photo}')` } : undefined} />
);
export const Note = ({ children, neg }: { children: ReactNode; neg?: boolean }) => <p className={`cpl-note ${neg ? 'neg' : ''}`}>{children}</p>;

/** Einfachauswahl (Kreis). */
export function Radios<T extends string | number>({ value, options, onChange, cols }: { value: T; options: { v: NoInfer<T>; label: string; disabled?: boolean }[]; onChange: (v: NoInfer<T>) => void; cols?: number }) {
  return (
    <div className="pl8-chips" style={cols ? { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, display: 'grid' } : undefined}>
      {options.map((o) => (
        <button key={String(o.v)} type="button" className={`rad b3-s ${value === o.v ? 'on' : ''}`} disabled={o.disabled} aria-pressed={value === o.v} onClick={() => onChange(o.v)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Foot({ main, sub, neg, children }: { main: string; sub?: string | null; neg?: boolean; children: ReactNode }) {
  return (
    <>
      <span className="cpl-sum"><b>{main}</b>{sub && <i className={neg ? 'neg' : ''}>{sub}</i>}</span>
      {children}
    </>
  );
}

/** Auswahlkarte (Ziel, Art, Zweck …): Titel, Text, Wert rechts. */
export function Pick({ on, title, text, value, icon, crest, onClick, disabled }: {
  on: boolean; title: string; text?: string; value?: string; icon?: IconName; crest?: Club; onClick: () => void; disabled?: boolean;
}) {
  return (
    <button type="button" className={`pl8-pick ${on ? 'on' : ''}`} onClick={onClick} disabled={disabled} aria-pressed={on}>
      {crest ? <span className="pl8-crest"><ClubCrest club={crest} size={34} /></span> : icon ? <span className="pl8-pic"><Icon name={icon} size={24} /></span> : null}
      <span className="pl8-pt"><b>{title}</b>{text && <i>{text}</i>}</span>
      {value && <em>{value}</em>}
    </button>
  );
}

/** Gesicht mit Name (Spieler-Auswahl, Ergebnis). */
export const Face = ({ p, size = 40 }: { p: Player; size?: number }) => <FaceThumb p={p} size={size} className="pl8-face" />;
