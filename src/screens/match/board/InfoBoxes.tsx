// =============================================================================
// Rechte Spalte des Textmodus als Raster 2 × 2 (Wunsch Pascal 12/2026, Mockup 4):
// Aufstellung | Statistik / Tabelle live | Konferenz. Hier: Live-Tabelle (Liga oder
// Ligaphase/Gruppe, eigener Stand und alle Konferenz-Spiele eingerechnet), Konferenz
// (game/conference.ts) und die besten Noten beider Teams (derzeit nicht im Raster).
// =============================================================================
import ClubCrest from '../../../components/ClubCrest';
import { euroFormat } from '../../../data/euroFormats';
import type { EuroCompId } from '../../../data/europe';
import { groupStandings } from '../../../engine/euroGroups';
import { teamStrength } from '../../../engine/euroLight';
import { grade } from '../../../engine/match/finish';
import type { MatchSim } from '../../../engine/match/sim';
import type { Side } from '../../../engine/match/types';
import { cupStartYear, isV2 } from '../../../game/euroSetup';
import type { OwnMatchInfo } from '../../../game/ownMatch';
import type { Game } from '../../../game/state';
import type { CupState } from '../../../types';
import { confClock, confNow, type ConfGame } from '../../../game/conference';
import { posGroupClass } from '../../../ui/positionBadges';
import { fmtGrade, gradeCls, gradeEarly } from './LineupBoard';
import { shortNamer } from '../names';

/** Eine Tabellenzeile: Platz vor dem Spiel (für den Pfeil) und Werte mit dem Live-Stand. */
export interface LiveRow { id: string; before: number; played: number; gf: number; ga: number; pts: number }
export interface LiveTable { title: string; rows: LiveRow[] }

/** Ligaphase oder Gruppe, in der dieses Spiel liegt (Europapokal oder nationaler Pokal mit Gruppen). */
export function findGroup(g: Game, info: OwnMatchInfo) {
  const cups: [CupState, EuroCompId | null][] = [];
  if (info.kind === 'euro' && info.euroComp && isV2(g.euroCups?.[info.euroComp])) cups.push([g.euroCups![info.euroComp]!, info.euroComp]);
  if (isV2(g.cup)) cups.push([g.cup, null]);
  for (const [cup, comp] of cups) {
    for (const r of cup.rounds) {
      for (const gr of r.groups ?? []) if (gr.matches.some((m) => m.id === info.matchId)) return { cup, comp, round: r, gr };
    }
  }
  return null;
}

/** Tabelle vor dem Anpfiff bzw. live – Liga, Ligaphase oder Gruppe; sonst null (K.-o.-Spiel). */
export function liveTable(g: Game, sim: MatchSim, info: OwnMatchInfo, live: boolean, conf: ConfGame[] = []): LiveTable | null {
  const [hs, as] = sim.score();
  const now = (c: ConfGame) => confNow(c, sim);
  const hId = sim.home.club.id, aId = sim.away.club.id;
  if (info.kind === 'liga') {
    const three = g.table.pointSystem === '3-point';
    const rows: LiveRow[] = g.table.rows.map((r) => ({ id: r.clubId, before: r.position, played: r.played, gf: r.goalsFor, ga: r.goalsAgainst, pts: r.points }));
    if (live) {
      const add = (id: string, f: number, a: number) => {
        const r = rows.find((x) => x.id === id);
        if (!r) return;
        r.played++; r.gf += f; r.ga += a; r.pts += f > a ? (three ? 3 : 2) : f === a ? 1 : 0;
      };
      add(hId, hs, as); add(aId, as, hs);
      for (const c of conf) { const r = now(c); add(c.home, r.h, r.a); add(c.away, r.a, r.h); }
      rows.sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf);
    } else rows.sort((x, y) => x.before - y.before);
    return { title: 'Liga', rows };
  }
  const f = findGroup(g, info);
  if (!f) return null;
  const fmt = f.comp ? euroFormat(f.comp, cupStartYear(f.cup)) : null;
  const winPts = fmt?.winPts ?? 3, tb = fmt?.tiebreak ?? 'h2h';
  const str = (id: string) => teamStrength(g, id);
  const before = groupStandings(f.gr, winPts, tb, str);
  const pos = new Map(before.map((r, i) => [r.id, i + 1]));
  const cm = new Map(conf.map((c) => [c.id, now(c)]));
  const gr = live ? { ...f.gr, matches: f.gr.matches.map((m) => {
    if (m.id === info.matchId) return { ...m, hg: hs, ag: as };
    const c = cm.get(m.id);
    return c ? { ...m, hg: c.h, ag: c.a } : m;
  }) } : f.gr;
  const table = live ? groupStandings(gr, winPts, tb, str) : before;
  const title = f.round.kind === 'league' ? 'Ligaphase' : `Gruppe ${f.gr.name}`;
  return { title, rows: table.map((r) => ({ id: r.id, before: pos.get(r.id) ?? 0, played: r.p, gf: r.gf, ga: r.ga, pts: r.pts })) };
}

/** Tabelle als Zeilen; `window` = nur so viele Zeilen um den eigenen Verein. */
export function LiveTableView({ g, sim, info, live, window, conf }: { g: Game; sim: MatchSim; info: OwnMatchInfo; live: boolean; window?: number; conf?: ConfGame[] }) {
  const t = liveTable(g, sim, info, live, conf);
  if (!t) return <div className="tm-ev-empty">Keine Tabelle – dies ist ein K.-o.-Spiel ({info.competition}).</div>;
  const mine = g.managedClubId, opp = info.side === 'home' ? sim.away.club.id : sim.home.club.id;
  let from = 0, rows = t.rows;
  if (window && rows.length > window) {
    const i = Math.max(0, rows.findIndex((r) => r.id === mine));
    from = Math.max(0, Math.min(rows.length - window, i - Math.floor(window / 2)));
    rows = rows.slice(from, from + window);
  }
  const name = (id: string) => g.clubs[id]?.name ?? g.euroClubs?.[id]?.name ?? id;
  return (
    <div className="tm-table">
      <div className="tm-tb-row head"><span>Pl.</span><span /><span>{window ? t.title : 'Verein'}</span><span>Sp</span><span>Tore</span><span>Diff</span><span>Pkt</span></div>
      {rows.map((r, k) => {
        const c = g.clubs[r.id];
        const place = from + k + 1;
        const moved = live ? r.before - place : 0;
        const diff = r.gf - r.ga;
        return (
          <div key={r.id} className={`tm-tb-row ${r.id === mine ? 'me' : ''} ${r.id === opp ? 'opp' : ''}`}>
            <span className="tm-tb-pl">{place}{moved > 0 ? <em className="up">+{moved}</em> : moved < 0 ? <em className="dn">{moved}</em> : null}</span>
            <span>{c && <ClubCrest club={c} size={24} />}</span>
            <span className="tm-tb-name" data-club={r.id}>{name(r.id)}</span>
            <span>{r.played}</span><span>{r.gf}:{r.ga}</span>
            <span>{diff > 0 ? `+${diff}` : diff}</span><b>{r.pts}</b>
          </div>
        );
      })}
    </div>
  );
}

/** Die besten Noten beider Teams (nur Spieler, die schon gespielt haben). */
export function BestGrades({ sim, mySide, n = 5, onPlayer }: { sim: MatchSim; mySide: Side; n?: number; onPlayer: (id: string) => void }) {
  if (gradeEarly(sim)) return <div className="tm-ev-empty">Noten gibt es ab der 15. Minute.</div>;
  const all = (['home', 'away'] as Side[]).flatMap((s) => {
    const t = sim.team(s);
    const nm = shortNamer(t.players.map((m) => m.p));
    return t.players.filter((m) => m.onPitch || m.started || m.minuteIn > 0).map((m) => ({ m, s, g: grade(sim, m), name: nm(m.p) }));
  });
  all.sort((a, b) => b.g - a.g);
  return (
    <div className="tm-best">
      {all.slice(0, n).map(({ m, s, g, name }) => (
        <div key={m.id} className={`tm-best-row ${s === mySide ? 'me' : 'op'}`}>
          <span className={`tm-pos ${posGroupClass(m.pos)}`}>{m.pos}</span>
          <button type="button" className="tm-plink tm-best-name" onClick={() => onPlayer(m.id)}>{name}</button>
          <span className="tm-best-club">{sim.team(s).club.name}</span>
          <span className={`ms-grade ${gradeCls(g)}`}>{fmtGrade(g)}</span>
        </div>
      ))}
    </div>
  );
}

/** Konferenz: die anderen Spiele desselben Spieltags mit Live-Stand und eigener Uhr, neue Tore kurz hervorgehoben. */
export function ConferenceView({ g, sim, info, conf }: { g: Game; sim: MatchSim; info: OwnMatchInfo; conf: ConfGame[] }) {
  if (!conf.length) return <div className="tm-ev-empty">Keine weiteren Spiele zur selben Zeit ({info.competition}).</div>;
  const own = findGroup(g, info)?.gr.name;
  const name = (id: string) => g.clubs[id]?.name ?? g.euroClubs?.[id]?.name ?? id;
  const crest = (id: string) => (g.clubs[id] ? <ClubCrest club={g.clubs[id]} size={26} /> : null);
  const rows = conf.map((c) => ({ c, r: confNow(c, sim), k: confClock(c, sim) }))
    .sort((x, y) => Number(y.c.group === own) - Number(x.c.group === own));
  const fresh = (m?: { period: number; minute: number }) => !!m && !sim.finished && m.period === Math.min(2, sim.period) && sim.minute - m.minute <= 2;
  const latest = rows.filter((x) => x.r.last).sort((x, y) => (y.r.last!.period - x.r.last!.period) || (y.r.last!.minute - x.r.last!.minute))[0];
  return (
    <div className="tm-conf">
      <div className="tm-conf-list">
        {rows.map(({ c, r, k }) => (
          <div key={c.id} className={`tm-conf-row ${fresh(r.last) ? 'new' : ''}`}>
            <span className="tm-conf-min">{k.label}</span>
            <span className="tm-conf-h">{name(c.home)}</span>
            <span className="tm-conf-c">{crest(c.home)}</span>
            <b className="tm-conf-s">{r.h}:{r.a}</b>
            <span className="tm-conf-c">{crest(c.away)}</span>
            <span className="tm-conf-a">{name(c.away)}</span>
            {c.group && c.group !== own && <span className="tm-conf-grp">{c.group}</span>}
          </div>
        ))}
      </div>
      {latest && <div className="tm-conf-last">{latest.r.last!.minute}. Minute: {latest.r.last!.h}:{latest.r.last!.a} in {name(latest.c.home)} – {name(latest.c.away)}</div>}
    </div>
  );
}
