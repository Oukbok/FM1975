// =============================================================================
// Presse: rechte Seite der Doppelseite (Entwurf „Klassisch · Fraktur-Kopf“) –
// International in zwei Spalten (Bericht + Europapokal der Woche), Spitzenreiter
// im Ausland, Tabelle der eigenen Liga, Torjäger und als Seitenleiste Top Talente.
// =============================================================================
import { ClubLink } from '../../../components/club/ClubLink';
import { StarRating } from '../../../components/StarRating';
import type { PressEdition, PressTableRow } from '../../../game/press/types';
import type { Cuts } from './Newspaper';
import { Crest, Face, ResultLine, clubShort, type PressApi } from './parts';

function TabRow({ api, r, my }: { api: PressApi; r: PressTableRow; my: string }) {
  return (
    <tr className={r.clubId === my ? 'me' : ''}>
      <td className="n">{r.pos}.</td>
      <td className="club"><Crest g={api.g} id={r.clubId} size={16} /><ClubLink id={r.clubId}><span>{clubShort(api.g, r.clubId)}</span></ClubLink></td>
      <td className="r">{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
      <td className="p">{r.pts}</td>
    </tr>
  );
}

/** Tabelle in zwei Spalten: links die ersten fünf, rechts der eigene Verein (falls dazwischen) und das Ende. */
function Table({ api, ed }: { api: PressApi; ed: PressEdition }) {
  const t = ed.table, n = t.length, my = api.g.managedClubId;
  let left: PressTableRow[], right: (PressTableRow | null)[];
  if (n <= 10) { const h = Math.ceil(n / 2); left = t.slice(0, h); right = t.slice(h); }
  else {
    left = t.slice(0, 5);
    const own = t.find((r) => r.clubId === my && r.pos > 5 && r.pos <= n - 3) ?? t[5];
    right = [own, ...(own.pos < n - 3 ? [null] : []), ...t.slice(-3)];
  }
  const body = (rows: (PressTableRow | null)[]) => (
    <table className="nz-tb"><tbody>
      {rows.map((r, i) => r ? <TabRow key={r.clubId} api={api} r={r} my={my} /> : <tr key={`gap${i}`} className="gap"><td colSpan={4}>· · ·</td></tr>)}
    </tbody></table>
  );
  return <div className="nz-tb2">{body(left)}{body(right)}</div>;
}

export function RightPage({ api, ed, cut }: { api: PressApi; ed: PressEdition; cut: Cuts }) {
  const g = api.g, my = g.managedClubId, intl = ed.intl;
  // Kürzung rechts (Stufen 0–13): Torjäger → Europapokal-Zeilen → Spitzenreiter → zweiter Absatz → Tabelle.
  const r = cut.right;
  const scorers = ed.scorers.slice(0, r < 1 ? 8 : r < 2 ? 4 : 0);
  const euroMax = Math.max(0, 12 - 3 * Math.min(4, Math.max(0, r - 2)));
  const leadersMax = 8 - Math.min(5, Math.max(0, r - 6));
  const paras = r >= 12 ? 1 : 2;
  const showTable = r < 13 && ed.table.some((x) => x.played > 0);
  let left = euroMax;
  const cups = (intl?.cups ?? []).map((c) => {
    const res = c.results.slice(0, left);
    left -= res.length;
    return { ...c, results: res };
  }).filter((c) => c.results.length);
  const talents = (ed.talents ?? []).slice(0, Math.max(3, 10 - cut.side));

  return (
    <div className="nz-page nz-r">
      <div className="nz-rmain">
        {intl && (
          <section className="nz-intl">
            <div className="nz-sec">International</div>
            <div className="nz-kick">{intl.kicker}</div>
            <h2 className="nz-h2">{intl.headline}</h2>
            <div className="nz-cols2">
              {intl.body.slice(0, paras).map((p, i) => <p key={i} className="nz-t">{p}</p>)}
              {cups.map((c) => (
                <div key={`${c.comp}|${c.round}`} className="nz-cup">
                  <div className="nz-kick">{c.comp} · {c.round}</div>
                  {c.results.map((x, i) => <ResultLine key={x.matchId ?? i} api={api} r={x} my={my} />)}
                </div>
              ))}
            </div>
          </section>
        )}
        {intl && intl.leaders.length > 0 && (
          <section>
            <div className="nz-sec">{intl.live ? 'Spitzenreiter im Ausland' : 'Meister im Ausland · Vorsaison'}</div>
            <table className="nz-tb nz-lead-tb"><tbody>
              {intl.leaders.slice(0, leadersMax).map((l) => (
                <tr key={l.country}>
                  <td className="land">{l.country}</td>
                  <td className="club"><ClubLink id={l.first}><span>{clubShort(g, l.first)}</span></ClubLink></td>
                  <td className="p">{l.firstPts ?? ''}</td>
                  <td className="club muted">{l.second ? <ClubLink id={l.second}><span>{clubShort(g, l.second)}</span></ClubLink> : ''}</td>
                  <td className="r">{l.secondPts ?? (l.second && !intl.live ? 'Pokal' : '')}</td>
                </tr>
              ))}
            </tbody></table>
          </section>
        )}
        {showTable && (
          <section>
            <div className="nz-sec">Tabelle</div>
            <Table api={api} ed={ed} />
          </section>
        )}
        {scorers.length > 0 && (
          <section>
            <div className="nz-sec">Torjäger</div>
            <div className="nz-scorers">
              {scorers.map((s) => (
                <div key={s.id} className={`nz-scorer ${s.clubId === my ? 'me' : ''}`}>
                  <span className="name" role="button" tabIndex={0} onClick={() => api.openPlayer(s.id)}>{s.name}</span>
                  <Crest g={g} id={s.clubId} size={16} />
                  <b>{s.goals}</b>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
      <aside className="nz-side">
        <div className="nz-sec">Top Talente</div>
        {talents.map((t) => (
          <div key={t.id} className={`nz-talent ${t.clubId === my ? 'me' : ''}`}>
            <Face api={api} id={t.id} size={34} />
            <div className="nz-talent-main">
              <span className="nz-talent-name" role="button" tabIndex={0} onClick={() => api.openPlayer(t.id)}
                onKeyDown={(e) => { if (e.key === 'Enter') api.openPlayer(t.id); }}>{t.name}</span>
              <div className="nz-small">{t.pos} · {t.age} J. · <ClubLink id={t.clubId}><span>{clubShort(g, t.clubId)}</span></ClubLink></div>
              <StarRating lo={t.lo} hi={t.hi} size={12} label="Einschätzung der Redaktion" plain />
            </div>
          </div>
        ))}
        {talents.length === 0 && <div className="nz-small nz-muted">Keine Talente gemeldet.</div>}
        <div className="nz-small nz-muted nz-note">Sterne = Einschätzung unserer Redaktion (Spanne).</div>
      </aside>
    </div>
  );
}
