// =============================================================================
// Statistik-Boxen rechts neben Tabelle/Baum: je eine Box für Torschützen, Vorlagen, Scorer,
// Gelbe, Rote (inkl. Gelb-Rot) und Weiße Weste – oder Vereinswerte, wenn eine Liga
// vereinsweise simuliert wird. Raster: `.cmp-page` in 28-leagues.css.
// =============================================================================
import { Children, useState, type ReactElement, type ReactNode } from 'react';
import Seg from '../../../ui/Seg';
import { createPortal } from 'react-dom';
import PlayerModal from '../../../components/PlayerModal';
import type { ClubStatCat, CompSnapshot } from '../../../game/competitionView';
import type { StatCat } from '../../../game/leagueArchive';
import type { Game } from '../../../game/state';
import { DashBox, Empty } from '../../../ui/DashPage';
import { TeamName } from './parts';
import FaceThumb from '../../../components/FaceThumb';
import { HISTORIC_SEASONS, historicFinal } from '../../../data/history/seasons';
import { usePlayerProfile } from '../../../components/playerMenu/PlayerLink';
import { retiredPlayer } from '../../../game/formerProfile';
import { modalHost } from '../../../ui/modalHost';

const CAT_TITLE: Record<StatCat, string> = {
  goals: 'Torschützen', assists: 'Vorlagengeber', scorer: 'Scorer (Tore + Vorlagen)', yellow: 'Gelbe Karten',
  red: 'Rote Karten (inkl. Gelb-Rot)', clean: 'Weiße Weste (Zu-null-Spiele der Torhüter)',
};
const CLUB_TITLE: Record<ClubStatCat, string> = { gf: 'Bester Angriff', ga: 'Beste Abwehr', w: 'Meiste Siege', cs: 'Spiele ohne Gegentor', ti: 'Meistertitel seit Spielbeginn', cw: 'Pokalsiege' };

const CATS: StatCat[] = ['goals', 'assists', 'scorer', 'yellow', 'red', 'clean'];
const BOX_TITLE: Record<StatCat, string> = { goals: 'Torschützen', assists: 'Vorlagen', scorer: 'Scorer', yellow: 'Gelbe Karten', red: 'Rote Karten', clean: 'Weiße Weste' };
const CLUB_CATS: ClubStatCat[] = ['gf', 'ga', 'w', 'cs', 'ti'];

/** Kurze Reiter-Namen der Box „Bestenlisten“ (Schlüssel = Box-Schlüssel unten). */
const TAB_SHORT: Record<string, string> = {
  goals: 'Tore', assists: 'Vorlagen', scorer: 'Scorer', yellow: 'Gelb', red: 'Rot', clean: 'Zu null',
  scorers: 'Tore', gf: 'Angriff', ga: 'Abwehr', w: 'Siege', cs: 'Zu null', ti: 'Titel', cw: 'Pokale', king: 'Torjäger',
};

export function StatsBox({ g, snap, playerCard, noScorer, prevOf, tabbed }: {
  g: Game; snap: CompSnapshot | null;
  /** Gesetzt (laufende Saison), wenn `snap` die Vorsaison zeigt, weil die laufende noch leer ist. */
  prevOf?: string;
  /** Eine Box „Bestenlisten“ mit Reitern statt einzelner Boxen je Kategorie. */
  tabbed?: boolean;
  /** Ohne die Box „Torschützenkönig“ (Auslandsligen ohne Einzelstatistik: dort steht die Saisonbilanz). */
  noScorer?: boolean;
  /** Optional (Jugend): eigene kleine Karte statt Spielerprofil; null = normales Profil (falls vorhanden). */
  playerCard?: (pid: string, close: () => void) => ReactNode | null;
}) {
  const [sel, setSel] = useState<string | null>(null);
  const [tab, setTab] = useState<string>('');
  // Weltspieler (Auslandsligen): Vorschau-Profil über die Profil-API wie im Spielerpool.
  const profile = usePlayerProfile();
  const card = sel && playerCard ? playerCard(sel, () => setSel(null)) : null;
  // Profikader oder eigene Jugend: volles Spielerprofil.
  const own = sel ? g.youthPlayers[sel] : undefined;
  const p = sel && !card ? g.players[sel] ?? (own?.clubId === g.managedClubId ? own : null) : null;
  const stats = snap?.stats;
  const clubStats = snap?.clubStats;
  // Nicht simulierter Pokal (Länderwahl): Pokalsiege statt Zu-null-Spielen.
  const clubCats = clubStats?.cw ? CLUB_CATS.map((c) => (c === 'cs' ? 'cw' : c)) : CLUB_CATS;
  const scorerSlot: ClubStatCat = clubStats?.cw ? 'ti' : 'cs';
  const empty = snap?.source === 'live' ? 'Noch keine Einträge.' : 'Keine Einträge.';
  // Vorsaison statt leerer Boxen: Saison im Kopf jeder Box als „1974/75 · Vorsaison“.
  const seasonTag = prevOf && snap ? `${snap.season} · Vorsaison` : snap?.season;
  const prevTitle = prevOf ? `Die Saison ${prevOf} hat noch keine Einträge – gezeigt wird die Vorsaison.` : undefined;
  // Über ein Portal: die Box (Glas-Effekt) würde ein festes Popup sonst auf ihre Größe beschneiden.
  const modal = card ? createPortal(card, document.body) : p ? createPortal(
    <PlayerModal player={p} club={g.clubs[p.clubId]} squad={g.clubs[p.clubId]?.playerIds.map((id) => g.players[id]).filter(Boolean)}
      today={g.calendar.currentDate} season={g.season} onClose={() => setSel(null)} />,
    modalHost(),
  ) : null;

  // Einzelboxen oder eine Box mit Reitern (gleiche Inhalte: Kopf rechts + Liste der gewählten Kategorie).
  const show = (frag: ReactElement): ReactNode => {
    if (!tabbed) return <>{frag}{modal}</>;
    const items = Children.toArray((frag.props as { children?: ReactNode }).children) as ReactElement<{ title: ReactNode; right?: ReactNode; children?: ReactNode }>[];
    const keyOf = (el: ReactElement) => String(el.key ?? '').replace(/^.*\$/, '');
    const cur = items.find((el) => keyOf(el) === tab) ?? items[0];
    if (!cur) return modal;
    const label = (k: string) => (k === 'king' ? (snap?.finals ? 'Sieger' : snap?.kind === 'cup' ? 'Endspiele' : 'Torjäger') : TAB_SHORT[k] ?? k);
    return (
      <>
        <DashBox title="Bestenlisten" right={cur.props.right} className="cmp-statbox cmp-board">
          <Seg<string> size="s" fill className="cmp-board-tabs" value={keyOf(cur)} onChange={setTab} aria-label="Bestenliste wählen"
            options={items.map((el) => ({ v: keyOf(el), label: label(keyOf(el)), title: typeof el.props.title === 'string' ? el.props.title : undefined }))} />
          <div className="cmp-board-title">{cur.props.title}</div>
          <div className="cmp-board-body">{cur.props.children}</div>
        </DashBox>
        {modal}
      </>
    );
  };

  if (stats) {
    return show((
      <>
        {CATS.map((cat) => {
          const list = stats[cat] ?? [];
          return (
            <DashBox key={cat} title={<span title={CAT_TITLE[cat]}>{BOX_TITLE[cat]}</span>} right={cat === 'goals' || prevOf ? <span title={prevTitle}>{cat === 'goals' ? seasonTag : 'Vorsaison'}</span> : undefined} className={`cmp-statbox cmp-st-${cat}`}>
              {list.length ? (
                <div className="cmp-statlist">
                  {list.map((r, i) => {
                    const rank = i > 0 && list[i - 1].value === r.value ? '' : `${i + 1}.`;
                    const local = !!playerCard || !!g.players[r.pid] || g.youthPlayers[r.pid]?.clubId === g.managedClubId;
                    const world = !local && !!profile?.canOpen(r.pid);
                    const clickable = local || world;
                    return (
                      <div key={r.pid} className={`cmp-stat ${clickable ? 'clickable' : ''} ${r.clubId === g.managedClubId ? 'me' : ''}`} data-pid={world ? r.pid : undefined}
                        onClick={() => { if (local) setSel(r.pid); else if (world) profile!.open(r.pid); }} title={clickable ? 'Spielerprofil öffnen' : undefined}>
                        <span className="cmp-rank">{rank}</span>
                        <span className="cmp-pname"><FaceThumb p={g.players[r.pid] ?? g.youthPlayers[r.pid] ?? retiredPlayer(g, r.pid) ?? (r.face && r.born ? { id: r.pid, face: r.face, dateOfBirth: `${r.born}-07-01`, age: Number(g.calendar.currentDate.slice(0, 4)) - r.born, fullName: r.name } : undefined)} club={r.clubId ? g.clubs[r.clubId] : undefined} /><span className="cmp-pn">{r.name}</span></span>
                        <span className="cmp-pclub">{r.clubId && <TeamName g={g} id={r.clubId} season={snap!.season} size={16} />}</span>
                        <span className="cmp-val" title={`${r.apps} Spiele`}>{r.value}</span>
                      </div>
                    );
                  })}
                </div>
              ) : <Empty compact icon="stats">{empty}</Empty>}
            </DashBox>
          );
        })}
      </>
    ));
  }

  // Ohne Einzelstatistik: Vereinswerte (+ Torschützenkönig bzw. Endspiele aus der Historie)
  return show((
    <>
      {clubCats.map((cc) => {
        const list = clubStats?.[cc] ?? [];
        // Reiter-Box: leere Vereinswerte (z. B. Zu-null-Spiele vor Spielbeginn) gar nicht erst als Reiter.
        if (tabbed && !list.length && !(cc === scorerSlot && snap?.scorers?.length)) return null;
        // Auslandsliga: Torschützen aus dem Spielerpool statt „Spiele ohne Gegentor“ (Pokal: statt Meistertitel).
        if (cc === scorerSlot && snap?.scorers) {
          const sc = snap.scorers;
          return (
            <DashBox key="scorers" title="Torschützen" right={<span title={prevTitle}>{seasonTag}</span>} className="cmp-statbox cmp-st-goals">
              {sc.length ? (
                <div className="cmp-statlist">
                  {sc.map((r, i) => (
                    <div key={r.pid} className="cmp-stat">
                      <span className="cmp-rank">{i > 0 && sc[i - 1].value === r.value ? '' : `${i + 1}.`}</span>
                      <span className="cmp-pname"><span className="cmp-pn">{r.name}</span></span>
                      <span className="cmp-pclub">{r.clubId && <TeamName g={g} id={r.clubId} season={snap.season} size={16} />}</span>
                      <span className="cmp-val" title={r.apps ? `${r.apps} Spiele seines Vereins` : undefined}>{r.value}</span>
                    </div>
                  ))}
                </div>
              ) : <Empty compact icon="stats">{empty}</Empty>}
            </DashBox>
          );
        }
        return (
          <DashBox key={cc} title={<span title={CLUB_TITLE[cc]}>{CLUB_TITLE[cc]}</span>} right={prevOf ? <span title={prevTitle}>Vorsaison</span> : undefined} className="cmp-statbox">
            {list.length ? (
              <div className="cmp-statlist">
                {list.map((r, i) => (
                  <div key={r.clubId} className={`cmp-stat club ${r.clubId === g.managedClubId ? 'me' : ''}`}>
                    <span className="cmp-rank">{i > 0 && list[i - 1].value === r.value ? '' : `${i + 1}.`}</span>
                    <span className="cmp-pname"><TeamName g={g} id={r.clubId} season={snap!.season} size={18} /></span>
                    <span className="cmp-val">{r.value}</span>
                  </div>
                ))}
              </div>
            ) : <Empty compact icon="stats">Keine Vereinswerte.</Empty>}
          </DashBox>
        );
      })}
      {!noScorer && <DashBox key="king" title={snap?.finals ? 'Pokalsieger' : snap?.kind === 'cup' && snap.source === 'history' ? 'Endspiele' : 'Torschützenkönig'} right={snap?.finals ? undefined : seasonTag} className="cmp-statbox">
        {snap?.finals ? (
          snap.finals.some((f) => f.winner) ? (
            <div className="cmp-statlist">
              {snap.finals.filter((f) => f.winner).map((f) => (
                <div key={f.season} className={`cmp-stat club cmp-yr ${f.season === snap.season ? 'me' : ''}`}>
                  <span className="cmp-rank">{f.season.slice(2)}</span>
                  <span className="cmp-pname"><TeamName g={g} id={f.winner!} season={f.season} size={18} /></span>
                  <span className="cmp-val" />
                </div>
              ))}
            </div>
          ) : <div className="dnote">Noch kein Pokalsieger seit Spielbeginn.</div>
        ) : snap?.topScorer ? (
          <div className="cmp-topscorer">
            <span className="cmp-ts-clubs">{snap.topScorer.clubs.map((id) => <TeamName key={id} g={g} id={id} season={snap.season} size={16} />)}</span>
            <b>{snap.topScorer.goals} Tore</b>
          </div>
        ) : snap?.kind === 'cup' && snap.source === 'history' ? (
          <div className="cmp-statlist">
            {HISTORIC_SEASONS.map((s) => ({ s, f: historicFinal(s, snap.key as 'cup') })).filter((x) => x.f).reverse().map(({ s, f }) => (
              <div key={s} className={`cmp-stat club ${s === snap.season ? 'me' : ''}`}>
                <span className="cmp-rank">{s.slice(2)}</span>
                <span className="cmp-pname"><TeamName g={g} id={f!.winner} season={s} size={18} /></span>
                <span className="cmp-val">{f!.score.split(' ')[0].replace(',', '')}</span>
              </div>
            ))}
          </div>
        ) : <div className="dnote">Keine Einzelstatistik für diesen Wettbewerb.</div>}
      </DashBox>}
    </>
  ));
}
