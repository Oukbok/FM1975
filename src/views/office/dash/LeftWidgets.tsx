// =============================================================================
// ZENTRALE – linke Spalte: gestapelte Kurz-Widgets (Tabelle, Spiele, Managerstatus,
// Sperren/Verletzungen; Teamstatus und Budgets stehen rechts, dash/RightWidgets.tsx). Jedes Widget führt
// per Klick auf die passende Seite; Vereine/Spieler öffnen ihr Profil. Die Spalte scrollt nicht, jede Box
// ist nur so hoch wie ihr Inhalt; Sperren/Verletzungen hat feste Höhe für ABS_ROWS Zeilen (Rest „+ n weitere“).
// =============================================================================
import SuspensionCard from '../../../components/status/SuspensionCard';
import type { ReactNode } from 'react';
import { ClubLink } from '../../../components/club/ClubLink';
import { FitnessIcon, FormIcon, FreshnessIcon, MoraleIcon, statusLevel, statusWord, type StatusKind } from '../../../components/status';
import type { InfoKey } from '../../../data/infoTexts';
import { divisionTitle } from '../../../engine/leagues';
import type { Game } from '../../../game/state';
import type { Screen } from '../../../shell/navigation';
import { condBar, condColor, vColor, zoneClass } from '../../../ui/format';
import { InfoTip } from '../../../ui/InfoTip';
import { Crest, clubShort } from '../press/parts';
import { absences, ownGames, teamStatus } from './data';
import PosBadge from '../../../components/PosBadge';
import { clubMgmt } from '../../../game/clubMgmt';

type Go = (s: Screen) => void;

/** Rahmen eines Widgets: Titelzeile klein in Großbuchstaben, Klick → Zielseite. */
export function Widget({ title, info, right, to, onGoto, children, className = '' }: {
  title: string; info?: InfoKey; right?: ReactNode; to: Screen; onGoto: Go; children: ReactNode; className?: string;
}) {
  return (
    <section className={`dz-w ${className}`} role="button" tabIndex={0} onClick={() => onGoto(to)}
      onKeyDown={(e) => { if (e.key === 'Enter') onGoto(to); }}>
      <div className="dz-wh">
        <span className="dz-wt">{title}{info && <InfoTip k={info} />}</span>
        {right != null && <span className="dz-wr">{right}</span>}
        <svg className="dz-wgo" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
      <div className="dz-wb">{children}</div>
    </section>
  );
}

const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
const ddmm = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`;

// ------------------------------------------------------------------- Tabelle
function TableWidget({ g, onGoto }: { g: Game; onGoto: Go }) {
  const rows = g.table.rows;
  const p = Math.max(0, rows.findIndex((r) => r.clubId === g.managedClubId));
  const n = 5;
  const start = Math.max(0, Math.min(rows.length - n, p - 2));
  const cut = rows.slice(start, start + n);
  return (
    <Widget title="Aktuelle Ligatabelle" to="table" onGoto={onGoto} right={divisionTitle(g.leagues.playerDivision)}>
      <div className="dz-grid dz-tab">
        <span className="dz-th">Pl.</span><span className="dz-th">Verein</span><span className="dz-th dz-r">Diff.</span><span className="dz-th dz-r">Pkt.</span>
        {cut.map((r) => {
          const me = r.clubId === g.managedClubId;
          return (
            <div key={r.clubId} className={`dz-tr ${me ? 'me' : ''}`}>
              <span className={`rl-z ${zoneClass(r.position, rows.length)}`}>{r.position}</span>
              <span className="dz-club" onClick={stop}><Crest g={g} id={r.clubId} size={20} /><ClubLink id={r.clubId}><span className="dz-cn">{clubShort(g, r.clubId)}</span></ClubLink></span>
              <span className="dz-r">{r.goalDifference > 0 ? '+' : ''}{r.goalDifference}</span>
              <span className="dz-r dz-main">{r.points}</span>
            </div>
          );
        })}
      </div>
    </Widget>
  );
}

// ------------------------------------------------------------------- Spiele
const COMP_SHORT = { Liga: 'L', Pokal: 'P', Europa: 'E' } as const;
function GamesWidget({ g, onGoto }: { g: Game; onGoto: Go }) {
  const all = ownGames(g);
  const today = g.calendar.currentDate;
  const past = all.filter((x) => x.gf != null).slice(-2);
  const next = all.filter((x) => x.gf == null && x.date >= today).slice(0, 3);
  const list = [...past, ...next];
  return (
    <Widget title="Liste der Spiele" to="fixtures" onGoto={onGoto}>
      {list.length === 0 ? <div className="dz-empty">Keine Spiele angesetzt.</div> : (
        <div className="dz-grid dz-games">
          {list.map((x, i) => {
            const res = x.gf == null ? null : x.gf > (x.ga ?? 0) ? 'W' : x.gf < (x.ga ?? 0) ? 'L' : 'D';
            return (
              <div key={i} className={`dz-tr ${x.gf == null && i === past.length ? 'next' : ''}`}>
                <span className="dz-dim">{ddmm(x.date)}</span>
                <span className="dz-comp" title={x.comp}>{COMP_SHORT[x.comp]}</span>
                <span className="dz-club" onClick={stop}><Crest g={g} id={x.opp} size={20} /><ClubLink id={x.opp}><span className="dz-cn">{clubShort(g, x.opp)}</span></ClubLink></span>
                <span className="dz-dim dz-ha">{x.home ? 'H' : 'A'}</span>
                <span className={`dz-r dz-main ${res ? `dz-res-${res}` : 'dz-dim'}`}>{x.gf == null ? '–:–' : `${x.gf}:${x.ga}`}</span>
              </div>
            );
          })}
        </div>
      )}
    </Widget>
  );
}

// ------------------------------------------------------------------- Managerstatus
function Bar({ label, v, info, invert }: { label: string; v: number; info?: InfoKey; invert?: boolean }) {
  const c = invert ? 100 - v : v;
  return (
    <div className="dz-bar">
      <span>{label}{info && <InfoTip k={info} />}</span>
      <span className="dz-track"><i style={{ width: `${Math.max(2, Math.min(100, v))}%`, background: condBar(c) }} /></span>
      <b style={{ color: condColor(c) }}>{Math.round(v)}</b>
    </div>
  );
}
function ManagerWidget({ g, onGoto }: { g: Game; onGoto: Go }) {
  const club = g.clubs[g.managedClubId];
  const env = clubMgmt(g).environment;
  return (
    <Widget title="Managerstatus" to="karriere" onGoto={onGoto}>
      <div className="dz-kv"><span>Saisonziel<InfoTip k="saisonziel" /></span><b>{club.boardExpectation}</b></div>
      <Bar label="Vorstand" v={club.boardConfidence ?? 60} info="vorstandVertrauen" />
      {env && <Bar label="Fans" v={env.fanMood} info="fanStimmung" />}
      {env && <Bar label="Mediendruck" v={env.mediaPressure} info="medienDruck" invert />}
      {env && <Bar label="Leitbild" v={env.identity} info="leitbild" />}
    </Widget>
  );
}

// ------------------------------------------------------------------- Sperren/Verletzungen
/** Feste Höhe der Box (Wunsch Pascal 4.12.2026): immer Platz für so viele Zeilen. Bei mehr Ausfällen
 *  stehen ABS_ROWS − 1 Spieler da und die letzte Zeile sagt „+ n weitere“; leere Zeilen bleiben frei. */
export const ABS_ROWS = 5;

function AbsenceWidget({ g, onGoto, openPlayer }: { g: Game; onGoto: Go; openPlayer: (id: string) => void }) {
  const list = absences(g);
  const shown = list.length > ABS_ROWS ? list.slice(0, ABS_ROWS - 1) : list;
  const more = list.length - shown.length;
  const pad = ABS_ROWS - shown.length - (more ? 1 : 0);
  return (
    <Widget title="Sperren und Verletzungen" to="squad" onGoto={onGoto} right={list.length ? `${list.length}` : undefined} className="dz-abs-w">
      <div className="dz-grid dz-abs" style={list.length ? undefined : { visibility: 'hidden' }} aria-hidden={list.length ? undefined : true}>
        <span className="dz-th">Spieler</span><span className="dz-th" /><span className="dz-th dz-r">Dauer noch</span>
        {shown.map((a) => (
          <div key={a.p.id + a.kind} className="dz-tr clickable" onClick={(e) => { e.stopPropagation(); openPlayer(a.p.id); }}>
            <span className="dz-cn"><PosBadge p={a.p} single /> {a.p.lastName || a.p.fullName}</span>
            {a.kind === 'injury' ? <span className={`dz-tag ${a.kind}`}>Verletzt</span> : <span className="dz-tagcard"><SuspensionCard p={a.p} size={20} /></span>}
            <span className="dz-r">{a.text}</span>
          </div>
        ))}
        {more > 0 && <div className="dz-more">+ {more} weitere</div>}
        {Array.from({ length: pad }, (_, i) => <div key={`pad${i}`} className="dz-tr dz-pad" aria-hidden="true"><span>&nbsp;</span></div>)}
      </div>
      {list.length === 0 && <div className="dz-empty dz-abs-empty">Alle Spieler einsatzbereit.</div>}
    </Widget>
  );
}

// ------------------------------------------------------------------- Teamstatus
function StatusRow({ kind, v }: { kind: Exclude<StatusKind, 'kraft'>; v: number }) {
  const Ico = kind === 'frische' ? FreshnessIcon : kind === 'form' ? FormIcon : kind === 'fitness' ? FitnessIcon : MoraleIcon;
  const label = { frische: 'Frische', form: 'Form', fitness: 'Fitness', moral: 'Moral' }[kind];
  return (
    <div className="dz-st">
      <span>{label}<InfoTip k={kind} /></span>
      <span className="dz-st-mid" onClick={stop}><Ico value={v} size={18} /><span className="dz-dim">{statusWord(kind, statusLevel(kind, v))}</span></span>
      <b>{v}</b>
    </div>
  );
}
export function TeamWidget({ g, onGoto }: { g: Game; onGoto: Go }) {
  const t = teamStatus(g);
  return (
    <Widget title="Teamstatus" to="squad" onGoto={onGoto} right={`${t.size} Spieler`}>
      <div className="dz-kv"><span>Stärke (Startelf)<InfoTip k="staerke" /></span><b className="dz-big" style={{ color: vColor(t.strength) }}>{t.strength}</b></div>
      <StatusRow kind="fitness" v={t.fitness} />
      <StatusRow kind="frische" v={t.freshness} />
      <StatusRow kind="form" v={t.form} />
      <StatusRow kind="moral" v={t.morale} />
    </Widget>
  );
}

export function LeftColumn({ g, onGoto, openPlayer }: { g: Game; onGoto: Go; openPlayer: (id: string) => void }) {
  return (
    <div className="dz-col dz-left">
      <TableWidget g={g} onGoto={onGoto} />
      <GamesWidget g={g} onGoto={onGoto} />
      <ManagerWidget g={g} onGoto={onGoto} />
      <AbsenceWidget g={g} onGoto={onGoto} openPlayer={openPlayer} />
    </div>
  );
}
