// =============================================================================
// Verein › Erfolge › Sammelalbum (Wunsch Pascal 12/2026): je Saison eine Albumseite.
// Links die Seiten mit Fortschritt und die Gesamtsammlung, rechts die gewählte Seite:
// oben die Glanzbilder (Titel, Aufstieg, Spieler der Saison, Rekorde; nicht erreichte
// als leerer Rahmen), darunter die Bilder aller Kaderspieler im Look ihres Jahrzehnts.
// Ohne Pflichtspiel bleibt der Platz eine Lücke. Daten game/legacy/album.ts, CSS 28-legacy.css.
// =============================================================================
import { useMemo, useState } from 'react';
import type { Game } from '../../../game/state';
import type { Player } from '../../../types';
import { albumOf, albumStats, glossSlots, isLegendCard, type AlbumCard, type AlbumPage, type AlbumStats, type GlossKind } from '../../../game/legacy/album';
import { DashBox, DashPage, Empty } from '../../../ui/DashPage';
import PlayerAvatar from '../../../components/PlayerAvatar';
import PosBadge from '../../../components/PosBadge';
import { PlayerLink } from '../../../components/playerMenu/PlayerLink';
import Icon, { type IconName } from '../../../components/Icon';

const GLOSS_ICON: Record<GlossKind, IconName> = {
  meister: 'trophy', pokal: 'trophy', europa: 'international', welt: 'international', super: 'trophy',
  aufstieg: 'trendUp', spieler: 'captain', rekord: 'matchball', platz: 'stats',
};

/** Jahrzehnt einer Saison für den Bildstil (1970 … 2020). */
const eraOf = (season: string) => Math.min(2020, Math.floor(Number(season.slice(0, 4)) / 10) * 10);

function Card({ c, season, legend }: { c: AlbumCard; season: string; legend: boolean }) {
  const y = Number(season.slice(0, 4));
  const got = c.a > 0;
  const who = { id: c.i, face: c.f, dateOfBirth: `${c.b}-07-01`, age: y - c.b } as Player;
  return (
    <div className={`alb-card ${got ? 'got' : 'gap'} ${legend && got ? 'legend' : ''}`}>
      {got ? (
        <>
          <div className="alb-photo"><PlayerAvatar player={who} size={88} /></div>
          <div className="alb-band">
            <PosBadge pos={c.p} />
            <span className="alb-name"><PlayerLink id={c.i} mark={false}>{c.n}</PlayerLink></span>
          </div>
          <div className="alb-meta">{c.no ? <span>Nr. {c.no}</span> : null}<span>{c.a} Sp.</span>{c.g ? <span>{c.g} Tore</span> : null}</div>
        </>
      ) : (
        <>
          <div className="alb-photo alb-empty"><Icon name="squad" size={34} /></div>
          <div className="alb-band"><PosBadge pos={c.p} /><span className="alb-name"><PlayerLink id={c.i} mark={false}>{c.n}</PlayerLink></span></div>
          <div className="alb-meta"><span>ohne Pflichtspiel</span></div>
        </>
      )}
    </div>
  );
}

function GlossRow({ pg }: { pg: AlbumPage }) {
  const slots = glossSlots(pg);
  return (
    <div className="alb-gloss">
      {slots.map((s, i) => (
        <div key={i} className={`alb-gl ${s.got ? 'got' : 'gap'}`} title={s.got ? s.got.t : `${s.t} – nicht erreicht`}>
          <Icon name={GLOSS_ICON[s.k]} size={26} />
          <b>{s.got ? s.got.t : s.t}</b>
          {s.got?.pn ? <span>{s.got.pi ? <PlayerLink id={s.got.pi} mark={false}>{s.got.pn}</PlayerLink> : s.got.pn}</span> : <span>{s.got ? 'Glanzbild' : 'nicht erreicht'}</span>}
        </div>
      ))}
    </div>
  );
}

function PageView({ season, pg, st }: { season: string; pg: AlbumPage; st: AlbumStats }) {
  const cards = [...pg.cards].sort((a, b) => Number(b.a > 0) - Number(a.a > 0) || b.a - a.a || a.n.localeCompare(b.n));
  const got = pg.cards.filter((c) => c.a > 0).length;
  return (
    <div className={`alb-page alb-e${eraOf(season)}`}>
      <div className="alb-page-head">
        <span className="alb-season">{season}</span>
        <span className="alb-sub">{pg.cn}{pg.lg ? ` · ${pg.lg}` : ''}{pg.rk ? ` · Platz ${pg.rk}` : pg.done ? '' : ' · läuft'}{pg.r ? ' · aus der Chronik nachgebaut' : ''}</span>
        <span className="alb-count">{got} von {pg.cards.length} Bildern</span>
      </div>
      <GlossRow pg={pg} />
      <div className="alb-grid sb-out">
        {cards.map((c) => <Card key={c.i} c={c} season={season} legend={isLegendCard(st, c.i)} />)}
      </div>
    </div>
  );
}

export function AlbumView({ g }: { g: Game }) {
  const al = albumOf(g);
  const seasons = useMemo(() => Object.keys(al?.pages ?? {}).sort().reverse(), [al, g.calendar.currentDate]);
  const st = useMemo(() => albumStats(g), [g, g.calendar.currentDate]);
  const [sel, setSel] = useState<string | null>(null);
  const cur = sel && al?.pages[sel] ? sel : seasons[0];
  const pg = cur ? al?.pages[cur] : undefined;
  return (
    <DashPage className="alb-dash">
      <DashBox title="Sammlung" info="sammelalbum" rows={2} flush className="alb-list-box"
        right={st.all ? `${st.got} von ${st.all}` : undefined}>
        <div className="alb-sum">
          <div><b>{st.got}</b><span>Bilder eingeklebt</span></div>
          <div><b>{st.players}</b><span>Spieler seit Beginn</span></div>
          <div><b>{st.gloss}</b><span>Glanzbilder</span></div>
        </div>
        <div className="alb-seasons sb-out">
          {seasons.map((s) => {
            const p = al!.pages[s];
            const got = p.cards.filter((c) => c.a > 0).length;
            const full = got === p.cards.length && p.cards.length > 0;
            return (
              <button key={s} className={`alb-srow ${s === cur ? 'active' : ''}`} onClick={() => setSel(s)}>
                <span className="alb-s">{s}</span>
                <span className="alb-c">{p.cn}</span>
                <span className="alb-n">{got}/{p.cards.length}{full ? ' komplett' : ''}</span>
                <span className="alb-g">{p.gloss.length ? <><Icon name="trophy" size={14} />{p.gloss.length}</> : ''}</span>
              </button>
            );
          })}
        </div>
      </DashBox>
      <DashBox title="Albumseite" bare span={2} rows={2} className="alb-page-box">
        {pg && cur ? <PageView season={cur} pg={pg} st={st} />
          : <Empty>Das Album beginnt am ersten Montag der Saison: Jeder Spieler deines Kaders bekommt einen Platz, eingeklebt wird sein Bild nach dem ersten Pflichtspiel.</Empty>}
      </DashBox>
    </DashPage>
  );
}
