// =============================================================================
// Verein › Fans › Rivalitäten – feste Derbygegner und Rivalitäten aus der
// Spielgeschichte (game/rivalryGame.ts, engine/rivalry.ts).
// Links die Liste (heißeste zuerst), rechts Geschichte und direkter Vergleich.
// =============================================================================
import { useState } from 'react';
import type { Game } from '../../../game/state';
import { rivalViews, type RivalView } from '../../../game/rivalryGame';
import { FEUD_LEVEL_LABEL, FEUD_REASON_LABEL, feudLevel } from '../../../engine/rivalry';
import { h2hOf } from '../../../game/clubRecords';
import ClubCrest from '../../../components/ClubCrest';
import { ClubLink } from '../../../components/club/ClubLink';
import { DashBox, DashPage, Empty, KV, Kpi } from '../../../ui/DashPage';
import { fmtDay } from '../../../ui/format';

/** Kurzlabel einer Rivalität: „Derby“, „Derby · Erzfeind“, „Rivalität“ … */
export function rivalLabel(r: RivalView): string {
  const lvl = r.feud ? FEUD_LEVEL_LABEL[feudLevel(r.feud.heat)] : null;
  if (r.derby) return r.feud && r.feud.heat >= 70 ? 'Derby · Erzfeind' : 'Derby';
  return lvl ?? 'Spannung';
}

export function RivalryTab({ g }: { g: Game }) {
  const list = rivalViews(g);
  const [selState, setSel] = useState<string | null>(null);
  const sel = list.find((r) => r.clubId === selState) ?? list[0];

  return (
    <DashPage>
      <DashBox title="Rivalen" info="rivalitaet" rows={2} right={list.length || undefined} flush>
        {list.length ? (
          <div className="rl fx-rivals">
            {list.map((r) => (
              <div key={r.clubId} className={`rl-row clickable fx-riv-row ${sel?.clubId === r.clubId ? 'on' : ''}`} onClick={() => setSel(r.clubId)}>
                <span className="fx-crest">{g.clubs[r.clubId] && <ClubCrest club={g.clubs[r.clubId]} size={28} />}</span>
                <span className="fx-riv-main">
                  <span className="rl-name">{r.name}</span>
                  <span className="fx-heat" title="Hitze der Rivalität"><span style={{ width: `${Math.min(100, r.heat)}%` }} /></span>
                </span>
                <span className="fx-riv-lvl">{rivalLabel(r)}</span>
              </div>
            ))}
          </div>
        ) : <Empty icon="fans">Noch keine Rivalen. Derbys, Finals und Spielerwechsel schreiben die Geschichte.</Empty>}
      </DashBox>

      <DashBox title={sel ? `Geschichte: ${sel.name}` : 'Geschichte'} span={2} right={sel ? rivalLabel(sel) : undefined}>
        {sel ? <RivalHistory g={g} r={sel} /> : <Empty icon="fans">Wähle links einen Rivalen.</Empty>}
      </DashBox>

      <DashBox title="Direkter Vergleich" info="direkterVergleich">
        {sel ? <HeadToHead g={g} r={sel} /> : <Empty icon="dashBall">Kein Gegner gewählt.</Empty>}
      </DashBox>

      <DashBox title="So entstehen Rivalitäten" info="rivalitaet">
        <ul className="fx-why">
          <li><b>Derby:</b> Nachbarn aus der Region sind immer Rivalen.</li>
          <li><b>Finale:</b> Ein verlorenes Finale vergessen Fans nie, ein gewonnenes stachelt den Gegner an.</li>
          <li><b>Titel- und Aufstiegsrennen:</b> knappe Entscheidungen am Saisonende.</li>
          <li><b>Idole:</b> Wechselt ein Publikumsliebling zur Konkurrenz, kocht die Kurve.</li>
          <li><b>Hohe Ergebnisse:</b> Klatschen und Kantersiege bleiben hängen.</li>
        </ul>
        <div className="dnote">Ohne neuen Anlass kühlt eine Rivalität jede Saison ab. Ab „Rivalität“ zählt das Spiel wie ein Derby, ein Erzfeind ist für Spieler mit Herz für deinen Verein tabu.</div>
      </DashBox>
    </DashPage>
  );
}

function RivalHistory({ g, r }: { g: Game; r: RivalView }) {
  const f = r.feud;
  const club = g.clubs[r.clubId];
  return (
    <div className="fx-hist">
      <div className="fx-hist-head">
        <ClubLink id={r.clubId} block className="fx-hist-club">
          {club && <ClubCrest club={club} size={56} />}
          <span><b>{r.name}</b><span className="dnote">{club?.city ?? ''}</span></span>
        </ClubLink>
        <div className="fx-hist-kv">
          {r.derby && <KV k="Derby" v="Nachbar aus der Region" />}
          {f && <KV k="Seit" v={`${fmtDay(f.since)} · ${FEUD_REASON_LABEL[f.origin]}`} />}
          {f && <KV k="Stufe" v={FEUD_LEVEL_LABEL[feudLevel(f.heat)]} />}
          {f && f.peak > f.heat + 10 && <KV k="Höhepunkt" v={FEUD_LEVEL_LABEL[feudLevel(f.peak)]} />}
        </div>
      </div>
      <div className="dsec">Was zwischen den Vereinen passiert ist</div>
      {f?.events.length ? (
        <div className="rl rl-sm">
          {[...f.events].reverse().map((e, i) => (
            <div key={i} className="rl-row fx-ev">
              <span className="rl-dim">{fmtDay(e.date)}</span>
              <span className="fx-ev-kind">{FEUD_REASON_LABEL[e.reason]}</span>
              <span className="rl-name">{e.text}</span>
            </div>
          ))}
        </div>
      ) : <div className="dnote">Bisher nur das Derby der Nachbarn – noch keine besonderen Ereignisse.</div>}
    </div>
  );
}

function HeadToHead({ g, r }: { g: Game; r: RivalView }) {
  const games = h2hOf(g, r.clubId);
  if (!games.length) return <Empty icon="dashBall">Noch kein Spiel gegen {r.name}.</Empty>;
  let w = 0, d = 0, l = 0, gf = 0, ga = 0;
  for (const x of games) { gf += x[4]; ga += x[5]; if (x[4] > x[5]) w++; else if (x[4] === x[5]) d++; else l++; }
  return (
    <>
      <div className="dkpis">
        <Kpi value={w} label="Siege" />
        <Kpi value={d} label="Remis" />
        <Kpi value={l} label="Niederl." />
      </div>
      <KV k="Tore" v={`${gf}:${ga}`} />
      <div className="dsec">Letzte Spiele</div>
      {games.slice(-5).reverse().map((x, i) => (
        <KV key={i} k={`${fmtDay(x[1])} · ${x[2] === 'L' ? 'Liga' : x[2] === 'P' ? 'Pokal' : 'Europa'}${x[3] ? ' (H)' : ' (A)'}`} v={`${x[4]}:${x[5]}`} />
      ))}
    </>
  );
}
