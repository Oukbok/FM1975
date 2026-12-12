// =============================================================================
// Aufstellung › Kaderliste: Ansichten (Mockups 12/2026, Wunsch Pascal: Flagge + Sterne in der
// Grundansicht, zweite Ansicht mit Leistungsdaten, Umschalter zwischen den Ansichten).
// MOCKUP: Auswahl über localStorage `mkSquad` („g2.u1“ = Grundansicht 2 + Umschalter 1),
// Ereignis `mk-squad` lädt neu. Nach Pascals Wahl bleibt nur die gewählte Fassung.
// =============================================================================
import { useEffect, useState, type ReactNode } from 'react';
import type { Player, PlayerStats } from '../../types';
import { NatFlagTip } from '../competition/CountryFlag';
import { ScoutStarBar } from '../../views/shared';
import { PlayerFitness, PlayerFreshness, PlayerMorale, playerMorale100, fitness100 } from '../status';
import { vColor } from '../../ui/format';
import type { ListRow } from './SquadList';

/** Ansicht der Liste: Grundansicht (g*), Leistung Saison (l1/l2), Karriere (l3). */
export type SquadViewKey = 'base' | 'g1' | 'g2' | 'g3' | 'l1' | 'l2' | 'l3';
/** Umschalter-Variante: u0 = keiner, u1 Kopf-Reiter, u2 Reiterleiste, u3 Blättern, u4 Fußleiste, u5 Auswahlliste. */
export type SquadSwitchKey = 'u0' | 'u1' | 'u2' | 'u3' | 'u4' | 'u5';

const read = (): { view: SquadViewKey; sw: SquadSwitchKey } => {
  const raw = (typeof localStorage !== 'undefined' && localStorage.getItem('mkSquad')) || '';
  const [v, s] = raw.split('@')[0].split('.');
  return { view: (v || 'base') as SquadViewKey, sw: (s || 'u0') as SquadSwitchKey };
};

export function useSquadMock() {
  const [m, setM] = useState(read);
  useEffect(() => {
    const on = () => setM(read());
    window.addEventListener('mk-squad', on);
    return () => window.removeEventListener('mk-squad', on);
  }, []);
  return m;
}

export interface Ctx { maxMin: number }
export interface Col {
  k: string; label: string; title: string; w: string; cls?: string;
  cell: (r: ListRow, c: Ctx) => ReactNode;
  sort?: (r: ListRow) => number;
}

const S = (p: Player): PlayerStats => p.seasonStats;
const C = (p: Player): PlayerStats => p.careerStats ?? p.seasonStats;
const dash = <span className="sqv-dim">–</span>;
const num = (n: number) => (n ? n.toLocaleString('de-DE') : dash);
const grade = (st: PlayerStats) => (st?.ratedMatches ? st.averageRating.toFixed(1).replace('.', ',') : null);
const isGk = (p: Player) => p.naturalPosition === 'TW';

const noteCell = (st: PlayerStats) => <span className="mk-num">{grade(st) ?? dash}</span>;
const strength = (p: Player) => <b className="mk-ov" style={{ color: vColor(p.overall) }}>{p.overall}</b>;

/** Gemeinsame Spalten der heutigen Grundansicht (Eig. kommt aus SquadList). */
export const COL_FR: Col = { k: 'fr', label: 'Frische', title: 'Frische (Zustand)', w: 'pl-w-icon-s', cls: 'ctr', cell: (r) => <PlayerFreshness p={r.p} />, sort: (r) => -(r.p.frische ?? 100) };
export const COL_FIT: Col = { k: 'fit', label: 'Fitness', title: 'Fitness (Grundkondition)', w: 'pl-w-icon-s', cls: 'ctr', cell: (r) => <PlayerFitness p={r.p} />, sort: (r) => -fitness100(r.p) };
export const COL_MOR: Col = { k: 'moral', label: 'Moral', title: 'Moral', w: 'pl-w-icon-s', cls: 'ctr', cell: (r) => <PlayerMorale p={r.p} />, sort: (r) => -playerMorale100(r.p) };
export const COL_NOTE: Col = { k: 'note', label: 'Note', title: 'Durchschnittsnote der Saison', w: 'pl-w-note', cls: 'ctr', cell: (r) => noteCell(S(r.p)), sort: (r) => (S(r.p)?.ratedMatches ? -S(r.p).averageRating : 1) };
export const COL_ST: Col = { k: 'st', label: 'Stärke', title: 'Gesamtstärke', w: 'pl-w-ov', cls: 'ctr', cell: (r) => strength(r.p), sort: (r) => -r.p.overall };

const COL_POT: Col = { k: 'pot', label: 'Pot.', title: 'Potenzial (Sterne)', w: 'sqv-w-pot', cls: 'ctr', cell: (r) => <span className="sqv-pot"><ScoutStarBar p={r.p} /></span>, sort: (r) => -r.p.potentialStars };
const COL_NAT: Col = { k: 'nat', label: 'Nat.', title: 'Nationalität', w: 'sqv-w-nat', cls: 'ctr', cell: (r) => <NatFlagTip nat={r.p.nationality} height={14} />, sort: (r) => r.p.nationality.charCodeAt(0) };
const COL_AGE: Col = { k: 'age', label: 'Alter', title: 'Alter', w: 'sqv-w-age', cls: 'ctr', cell: (r) => <span className="mk-num">{r.p.age}</span>, sort: (r) => r.p.age };
const COL_STATE: Col = {
  k: 'state', label: 'Zustand', title: 'Frische · Fitness · Moral', w: 'sqv-w-state', cls: 'ctr',
  cell: (r) => <span className="sqv-state"><PlayerFreshness p={r.p} size={15} /><PlayerFitness p={r.p} size={15} /><PlayerMorale p={r.p} size={15} /></span>,
  sort: (r) => -(r.p.frische ?? 100),
};
const COL_ST_STARS: Col = {
  k: 'st', label: 'Stärke', title: 'Gesamtstärke, darunter Potenzial', w: 'sqv-w-ststar', cls: 'ctr',
  cell: (r) => <span className="sqv-ststar">{strength(r.p)}<span className="sqv-pot sqv-pot-s"><ScoutStarBar p={r.p} /></span></span>, sort: (r) => -r.p.overall,
};

// ---- Leistung ----
const apps = (st: PlayerStats) => st?.appearances ?? 0;
const COL_APPS: Col = { k: 'apps', label: 'Sp.', title: 'Einsätze (Saison, alle Wettbewerbe)', w: 'sqv-w-n', cls: 'ctr', cell: (r) => <b className="mk-num">{num(apps(S(r.p)))}</b>, sort: (r) => -apps(S(r.p)) };
const COL_MIN: Col = { k: 'min', label: 'Min.', title: 'Gespielte Minuten', w: 'sqv-w-min', cls: 'ctr', cell: (r) => <span className="mk-num">{num(S(r.p)?.minutesPlayed ?? 0)}</span>, sort: (r) => -(S(r.p)?.minutesPlayed ?? 0) };
const COL_GOALS: Col = {
  k: 'goals', label: 'Tore', title: 'Tore (Torwart: zu null)', w: 'sqv-w-n', cls: 'ctr',
  cell: (r) => isGk(r.p) ? <span className="sqv-cs" title="Spiele zu null">{S(r.p)?.cleanSheets ? <>{S(r.p).cleanSheets}<small>z.N.</small></> : dash}</span> : <span className="mk-num">{num(S(r.p)?.goals ?? 0)}</span>,
  sort: (r) => -(S(r.p)?.goals ?? 0),
};
const COL_AST: Col = { k: 'ast', label: 'Vorl.', title: 'Torvorlagen', w: 'sqv-w-n', cls: 'ctr', cell: (r) => <span className="mk-num">{num(S(r.p)?.assists ?? 0)}</span>, sort: (r) => -(S(r.p)?.assists ?? 0) };
const COL_CARDS: Col = {
  k: 'cards', label: 'Karten', title: 'Gelbe / Rote Karten', w: 'sqv-w-cards', cls: 'ctr',
  cell: (r) => {
    const st = S(r.p); const y = st?.yellowCards ?? 0; const rd = (st?.redCards ?? 0) + (st?.yellowRedCards ?? 0);
    if (!y && !rd) return dash;
    return <span className="sqv-cards">{y > 0 && <><i className="sqv-card y" />{y}</>}{rd > 0 && <><i className="sqv-card r" />{rd}</>}</span>;
  },
  sort: (r) => -((S(r.p)?.yellowCards ?? 0) + 3 * (S(r.p)?.redCards ?? 0)),
};
const COL_GRADE: Col = { k: 'note', label: 'Note', title: 'Durchschnittsnote der Saison (0–10)', w: 'sqv-w-grade', cls: 'ctr', cell: (r) => <b className="mk-num sqv-grade">{grade(S(r.p)) ?? dash}</b>, sort: (r) => (S(r.p)?.ratedMatches ? -S(r.p).averageRating : 1) };

/** Einsätze als „Startelf + Einwechslungen“. */
const COL_APPS2: Col = {
  k: 'apps', label: 'Sp.', title: 'Einsätze: Startelf + eingewechselt', w: 'sqv-w-apps2', cls: 'ctr',
  cell: (r) => { const st = S(r.p); return apps(st) ? <span className="sqv-apps"><b>{apps(st)}</b><small>{st.starts}+{st.substituteAppearances}</small></span> : dash; },
  sort: (r) => -apps(S(r.p)),
};
/** Spielanteil: Minuten im Verhältnis zum Spieler mit den meisten Minuten (≈ alle Spiele durchgespielt). */
const COL_SHARE: Col = {
  k: 'share', label: 'Spielanteil', title: 'Gespielte Minuten im Verhältnis zu allen Spielminuten der Saison', w: 'sqv-w-share',
  cell: (r, c) => {
    const m = S(r.p)?.minutesPlayed ?? 0; const pct = c.maxMin ? Math.round((m / c.maxMin) * 100) : 0;
    return <span className="sqv-share"><span className="sqv-bar"><i style={{ width: `${pct}%` }} /></span><span className="mk-num">{pct}%</span></span>;
  },
  sort: (r) => -(S(r.p)?.minutesPlayed ?? 0),
};
const COL_SCORER: Col = {
  k: 'goals', label: 'T / V', title: 'Tore und Vorlagen (Torwart: Spiele zu null)', w: 'sqv-w-scorer', cls: 'ctr',
  cell: (r) => {
    const st = S(r.p);
    if (isGk(r.p)) return st?.cleanSheets ? <span className="sqv-cs">{st.cleanSheets}<small>zu null</small></span> : dash;
    return (st?.goals || st?.assists) ? <span className="mk-num sqv-scorer"><b>{st.goals}</b><span>/</span>{st.assists}</span> : dash;
  },
  sort: (r) => -((S(r.p)?.goals ?? 0) + (S(r.p)?.assists ?? 0)),
};
const COL_GRADE_BAR: Col = {
  k: 'note', label: 'Ø-Note', title: 'Durchschnittsnote der Saison (0–10)', w: 'sqv-w-gradebar',
  cell: (r) => { const st = S(r.p); const gtxt = grade(st); if (!gtxt) return dash;
    return <span className="sqv-gbar"><b className="mk-num">{gtxt}</b><span className="sqv-bar"><i style={{ width: `${st.averageRating * 10}%` }} /></span></span>; },
  sort: (r) => (S(r.p)?.ratedMatches ? -S(r.p).averageRating : 1),
};

// ---- Karriere ----
const COL_C_APPS: Col = { k: 'capps', label: 'Spiele', title: 'Pflichtspiele in der Laufbahn', w: 'sqv-w-min', cls: 'ctr', cell: (r) => <b className="mk-num">{num(apps(C(r.p)))}</b>, sort: (r) => -apps(C(r.p)) };
const COL_C_GOALS: Col = { k: 'cgoals', label: 'Tore', title: 'Tore in der Laufbahn', w: 'sqv-w-n', cls: 'ctr', cell: (r) => <span className="mk-num">{num(C(r.p)?.goals ?? 0)}</span>, sort: (r) => -(C(r.p)?.goals ?? 0) };
const COL_C_AST: Col = { k: 'cast', label: 'Vorl.', title: 'Vorlagen in der Laufbahn', w: 'sqv-w-n', cls: 'ctr', cell: (r) => <span className="mk-num">{num(C(r.p)?.assists ?? 0)}</span>, sort: (r) => -(C(r.p)?.assists ?? 0) };
const COL_C_INTL: Col = {
  k: 'intl', label: 'Länderspiele', title: 'Länderspiele (Tore)', w: 'sqv-w-intl', cls: 'ctr',
  cell: (r) => r.p.intl?.caps ? <span className="sqv-intl"><NatFlagTip nat={r.p.nationality} height={12} /><b className="mk-num">{r.p.intl.caps}</b><small>({r.p.intl.goals})</small></span> : dash,
  sort: (r) => -(r.p.intl?.caps ?? 0),
};
const COL_C_GRADE: Col = { k: 'cnote', label: 'Note', title: 'Durchschnittsnote der Laufbahn', w: 'sqv-w-grade', cls: 'ctr', cell: (r) => <span className="mk-num">{grade(C(r.p)) ?? dash}</span>, sort: (r) => (C(r.p)?.ratedMatches ? -C(r.p).averageRating : 1) };

/** Spalten je Ansicht hinter „Pos.“ und „Spieler“; `eig` = Eignungsspalte aus SquadList. */
export function viewCols(view: SquadViewKey, eig: Col): Col[] {
  switch (view) {
    case 'g1': return [eig, COL_FR, COL_FIT, COL_MOR, COL_NOTE, COL_ST];
    case 'g2': return [COL_AGE, eig, COL_STATE, COL_NOTE, COL_ST, COL_POT];
    case 'g3': return [eig, COL_FR, COL_FIT, COL_MOR, COL_NOTE, COL_ST_STARS];
    case 'l1': return [COL_APPS, COL_MIN, COL_GOALS, COL_AST, COL_CARDS, COL_GRADE, COL_ST];
    case 'l2': return [COL_APPS2, COL_SHARE, COL_SCORER, COL_GRADE_BAR, COL_ST];
    case 'l3': return [COL_AGE, COL_C_APPS, COL_C_GOALS, COL_C_AST, COL_C_INTL, COL_C_GRADE];
    default: return [eig, COL_FR, COL_FIT, COL_MOR, COL_NOTE, COL_ST];
  }
}

/** Unterzeile der Spielerzelle je Ansicht: Position (heute), Flagge + Nr. + Position, Flagge + Nr. + Sterne, Flagge + Nr. + Alter. */
export type SubMode = 'pos' | 'flagpos' | 'flagstars' | 'flagage';
export const subMode = (v: SquadViewKey): SubMode => (v === 'base' ? 'pos' : v === 'g1' ? 'flagstars' : v === 'g3' ? 'flagage' : 'flagpos');
export const SubStars = ({ p }: { p: Player }) => <span className="sqv-substars"><ScoutStarBar p={p} /></span>;

// ---- Umschalter ----
export const VIEW_TABS: { k: 'over' | 'perf' | 'career'; label: string }[] = [
  { k: 'over', label: 'Übersicht' }, { k: 'perf', label: 'Leistung' }, { k: 'career', label: 'Karriere' },
];
