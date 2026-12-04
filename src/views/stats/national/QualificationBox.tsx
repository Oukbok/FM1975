// =============================================================================
// Qualifikation / Nationenliga eines Turniers (Wettbewerbe › WM, EM,
// Kontinentalturniere). Gruppen als Tabellen wie die Endrunde (nt-groups aus
// 28-national.css), Plätze in der Qualifikation markiert, darunter die
// Entscheidungsspiele. Daten: game/national/qualification.ts.
// =============================================================================
import type { Game } from '../../../game/state';
import type { TournamentKind } from '../../../data/nationalTeams';
import { nationalState, natName } from '../../../game/national/nationalGame';
import { PO_R, campaignsFor, directCount, qualRanking, qualTable, type QualCampaign } from '../../../game/national/qualification';
import { NatFlag, NatName } from '../../../components/competition/CountryFlag';
import { Empty } from '../../../ui/DashPage';

const CONF_NAME: Record<string, string> = { UEFA: 'Europa', CONMEBOL: 'Südamerika', CAF: 'Afrika', AFC: 'Asien', CONCACAF: 'Nord- und Mittelamerika', OFC: 'Ozeanien' };
const fmtD = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;

/** Gibt es zu diesem Turnier Qualifikationsgruppen bzw. eine Ligaphase im Spielstand? */
export const hasQualification = (g: Game, kind: TournamentKind, year: number) => campaignsFor(nationalState(g), kind, year).length > 0;

/** Laufende Kampagne mit dieser Nation (Qualifikation vor Nationenliga), sonst null. */
export function runningCampaignOf(g: Game, nat: string): QualCampaign | null {
  const today = g.calendar.currentDate;
  const list = (nationalState(g).quals ?? []).filter((q) => !q.done && q.from <= today && q.groups.some((gr) => gr.teams.includes(nat)));
  return list.sort((a, b) => (a.mode === 'NL' ? 1 : 0) - (b.mode === 'NL' ? 1 : 0) || a.until.localeCompare(b.until))[0] ?? null;
}

export function QualificationBox({ g, kind, year, home, mine, only }: { g: Game; kind: TournamentKind; year: number; home: string; mine?: string; only?: string }) {
  const today = g.calendar.currentDate;
  const qs = campaignsFor(nationalState(g), kind, year).filter((q) => !only || q.groups.some((gr) => gr.teams.includes(only)))
    .sort((a, b) => (a.conf === 'UEFA' ? -1 : 0) - (b.conf === 'UEFA' ? -1 : 0) || a.conf.localeCompare(b.conf));
  if (!qs.length) return <Empty icon="schedule">Für dieses Turnier gibt es noch keine Qualifikationsgruppen.</Empty>;
  return (
    <div className="nt-groups ncx-qual">
      {qs.map((q) => <Campaign key={q.key} q={q} today={today} home={home} mine={mine} multi={qs.length > 1} only={only} />)}
    </div>
  );
}

function Campaign({ q, today, home, mine, multi, only }: { q: QualCampaign; today: string; home: string; mine?: string; multi: boolean; only?: string }) {
  const nl = q.mode === 'NL';
  // Plätze in der Qualifikation (Stand heute): die besten `spots` nach Platz und Punkten je Spiel.
  const inNow = new Set(q.done && q.qualified ? q.qualified : nl ? [] : qualRanking(q, today).slice(0, directCount(q)).map((x) => x.c));
  const played = q.fx.filter((f) => f.d && f.d <= today && f.r < PO_R).length;
  const total = q.fx.filter((f) => f.r < PO_R).length;
  const po = q.fx.filter((f) => f.r >= PO_R && f.d && f.d <= today);
  const head = `${multi ? `${CONF_NAME[q.conf] ?? q.conf} · ` : ''}${nl ? 'Ligaphase' : `${q.spots} ${q.spots === 1 ? 'Platz' : 'Plätze'}`} · ${played}/${total} Spiele${q.auto?.length ? ` · ${natName(q.auto[0])} als Titelverteidiger gesetzt` : ''}${q.done ? ' · beendet' : ` · bis ${fmtD(q.until)}`}`;
  return (
    <>
      <div className="dsec ncx-qhead">{head}</div>
      {q.groups.filter((gr) => !only || gr.teams.includes(only)).map((gr) => (
        <div key={gr.name} className="nt-group">
          <div className="dsec">{nl ? `Liga ${gr.name[0]} · Gruppe ${gr.name.slice(1)}` : q.groups.length === 1 ? 'Tabelle' : `Gruppe ${gr.name}`}</div>
          {qualTable(q, gr, today).map((r, i) => (
            <div key={r.c} className={`nt-grow ${r.c === home || r.c === mine ? 'me' : ''} ${inNow.has(r.c) || (nl && i === 0) ? 'ncx-in' : ''}`}>
              <span className="rl-rank">{i + 1}</span><NatFlag nat={r.c} /><span className="nt-gname"><NatName nat={r.c}>{natName(r.c)}</NatName></span>
              <span>{r.p}</span><span>{r.gf}:{r.ga}</span><b>{r.pts}</b>
            </div>
          ))}
        </div>
      ))}
      {po.length > 0 && <div className="nt-group">
        <div className="dsec">Entscheidungsspiele (Hin und Rück)</div>
        {po.map((f, i) => (
          <div key={i} className="nt-grow ncx-po">
            <span /><NatFlag nat={f.a} /><span className="nt-gname">{natName(f.a)} – {natName(f.b)}</span><span /><span>{f.ga}:{f.gb}</span><span />
          </div>
        ))}
      </div>}
    </>
  );
}
