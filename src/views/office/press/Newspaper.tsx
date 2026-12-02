// =============================================================================
// Presse: die Doppelseite einer Ausgabe im Entwurf 01 (Wunsch Pascal), Schrift Roboto
// Serif wie alle Zeitungen im Spiel. Links: Zeitungskopf (nur über der linken Seite, nie über den
// Falz), Aufmacher mit großem Foto, Spieltag/Ergebnisse + Kommentar. Rechts:
// International (zwei Spalten), Spitzenreiter im Ausland, Tabelle, Seitenleiste
// wechselnd belegt (RightPage.tsx, SideBoxes.tsx). Gedruckt nur in Schwarz: Bilder in Graustufen mit
// Raster. Schlagzeilen öffnen den Artikel, Gesichter das Spielerprofil,
// Wappen/Vereinsnamen das Vereinsprofil, Ergebnisse den Spielbericht.
// =============================================================================
import { LinkedText } from '../../../ui/LinkedText';
import { useLayoutEffect, useRef, useState } from 'react';
import { ClubLink } from '../../../components/club/ClubLink';
import { PlayerLink } from '../../../components/playerMenu/PlayerLink';
import { weekdayOf } from '../../../game/press/calendar';
import type { PressEdition, PressStory } from '../../../game/press/types';
import { fmtDateFull } from '../../../ui/format';
import { Crest, ResultLine, StoryImage, clubShort, storyPhoto, type PressApi } from './parts';
import { issuePrice, motifPhoto } from './pressPhoto';
import { RightPage } from './RightPage';

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const longDate = (iso: string) => `${weekdayOf(iso)}, ${Number(iso.slice(8, 10))}. ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

/** Epochen-Klasse (Kopfzeilen der Zeitung, Fotos). */
const eraClass = (year: number) => year < 1986 ? 'np-e1' : year < 1998 ? 'np-e2' : year < 2012 ? 'np-e3' : 'np-e4';

/** Kürzungsstufen je Bereich, wenn der Platz nicht reicht (1366×768 mit größerer Schrift, lange Namen). */
export interface Cuts { lead: number; col: number; right: number; side: number }
const NO_CUT: Cuts = { lead: 0, col: 0, right: 0, side: 0 };
const LIMIT: Cuts = { lead: 7, col: 4, right: 16, side: 12 };

export function openStory(api: PressApi, id: string) {
  return {
    role: 'button', tabIndex: 0,
    onClick: () => api.openStory(id),
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter') api.openStory(id); },
  } as const;
}

function Kicker({ api, s }: { api: PressApi; s: PressStory }) {
  return <div className={`nz-kick ${s.own ? 'own' : ''}`}><LinkedText g={api.g} text={s.rubric} />{s.rumor && <span className="nz-tag">Gerücht</span>}</div>;
}

/** Großes Foto des Aufmachers: eigenes Spielerfoto oder Pressefoto, sonst Gesicht/Wappen. */
function LeadPhoto({ api, s, small }: { api: PressApi; s: PressStory; small: boolean }) {
  const year = Number(s.date.slice(0, 4));
  const src = storyPhoto(api, s) ?? motifPhoto(s, year);
  const img = s.image;
  const cap = img?.kind === 'player' ? <PlayerLink id={img.id}>{api.g.players[img.id]?.fullName ?? api.g.youthPlayers[img.id]?.fullName ?? ''}</PlayerLink>
    : img?.kind === 'coach' ? img.name
    : img?.kind === 'club' ? <ClubLink id={img.id}>{clubShort(api.g, img.id)}</ClubLink>
    : null;
  if (!src) {
    return img ? <div className="nz-leadface"><StoryImage api={api} img={img} size={small ? 70 : 96} story={s} photoSize={small ? 70 : 96} /></div> : null;
  }
  return (
    <figure className={`nz-figure ${small ? 'small' : ''}`}>
      <div className="nz-photo"><img src={src} alt="" draggable={false} /></div>
      {cap && <figcaption className="nz-cap">{cap}{img?.kind === 'player' ? ' – Archivbild.' : ''}</figcaption>}
    </figure>
  );
}

function Lead({ api, s, paras, small }: { api: PressApi; s: PressStory; paras: number; small: boolean }) {
  return (
    <article className={`nz-lead ${s.own ? 'own' : ''}`}>
      <Kicker api={api} s={s} />
      <h2 className={`nz-h1 ${s.rumor ? 'rumor' : ''}`} {...openStory(api, s.id)}>{s.headline}</h2>
      <LeadPhoto api={api} s={s} small={small} />
      {s.body.slice(0, paras).map((p, i) => (
        <p key={i} className="nz-t">{i === 0 && s.dek && <b><LinkedText g={api.g} text={s.dek} />. </b>}<LinkedText g={api.g} text={p} /></p>
      ))}
    </article>
  );
}

/** Kurzer Artikel in einer Spalte (Kommentar, weitere Meldungen). */
export function Brief({ api, s, lines = 4 }: { api: PressApi; s: PressStory; lines?: number }) {
  const face = s.image?.kind === 'player' || s.image?.kind === 'coach';
  return (
    <article className={`nz-brief ${s.own ? 'own' : ''}`}>
      <Kicker api={api} s={s} />
      <h3 className={`nz-h3 ${s.rumor ? 'rumor' : ''}`} {...openStory(api, s.id)}>{s.headline}</h3>
      <div className="nz-brief-body">
        {face && <span className="nz-brief-img"><StoryImage api={api} img={s.image} size={36} /></span>}
        <p className="nz-t" style={{ WebkitLineClamp: lines }}><LinkedText g={api.g} text={s.body[0]} /></p>
      </div>
    </article>
  );
}

export function Newspaper({ api, ed }: { api: PressApi; ed: PressEdition }) {
  const g = api.g, my = g.managedClubId;
  const year = Number(ed.date.slice(0, 4));
  // Die Doppelseite passt immer ins Bild (Wunsch Pascal: kein Scrollen). Läuft ein Bereich über,
  // wird nur dort gekürzt (Stufe für Stufe, siehe LIMIT).
  const ref = useRef<HTMLDivElement>(null);
  const [cut, setCut] = useState<Cuts>(NO_CUT);
  useLayoutEffect(() => {
    const sheet = ref.current;
    if (!sheet) return;
    const over = (sel: string) => [...sheet.querySelectorAll<HTMLElement>(sel)].some((el) => el.scrollHeight > el.clientHeight + 1);
    const next = { ...cut };
    if (over('.nz-c1') && next.lead < LIMIT.lead) next.lead++;
    if (over('.nz-c2') && next.col < LIMIT.col) next.col++;
    if (over('.nz-rmain') && next.right < LIMIT.right) next.right++;
    if (over('.nz-side') && next.side < LIMIT.side) next.side++;
    if (next.lead !== cut.lead || next.col !== cut.col || next.right !== cut.right || next.side !== cut.side) setCut(next);
  });
  // Neu messen, wenn sich die Maße ändern: Fenstergröße (von vorn) oder nachgeladene Zeitungsschriften
  // (die Zeitungsschrift lädt erst auf dieser Seite und setzen breiter als die Ersatzschrift).
  const [, remeasure] = useState(0);
  useLayoutEffect(() => {
    const onResize = () => setCut(NO_CUT);
    const onFonts = () => remeasure((n) => n + 1);
    window.addEventListener('resize', onResize);
    document.fonts?.addEventListener?.('loadingdone', onFonts);
    void document.fonts?.ready.then(onFonts);
    return () => { window.removeEventListener('resize', onResize); document.fonts?.removeEventListener?.('loadingdone', onFonts); };
  }, []);

  // Artikel neben dem Aufmacher: Kommentar zuerst, Spieltags-Überblick entfällt (die Ergebnisse stehen daneben).
  const pool = ed.stories.filter((s) => !(s.kind === 'spieltag' && ed.matchday));
  const ordered = [...pool.filter((s) => s.kind === 'kommentar'), ...pool.filter((s) => s.kind !== 'kommentar')];
  const colItems = ordered.slice(0, Math.max(0, 4 - cut.col));
  const extra = ordered.slice(4, 4 + Math.max(0, 4 - cut.lead));
  const paras = Math.max(1, 3 - Math.max(0, cut.lead - 4));
  const small = cut.lead >= 7;
  const price = !g.homeCountry && !g.ddrHome ? issuePrice(year) : '';
  const m = ed.masthead;

  return (
    <div ref={ref} className={`nz-sheet ${eraClass(year)}`}>
      <div className="nz-page nz-l">
        <header className="nz-mast">
          <div className="nz-mast-l">
            <div className="nz-name">{m.article ? `${m.article} ` : ''}{m.name}</div>
            <div className="nz-kick">{m.claim} · Ausgabe Nr. {ed.number} · {ed.volume}. Jahrgang</div>
          </div>
          <div className="nz-kick nz-mast-r">{longDate(ed.date)}<br />Sonntagsausgabe{price ? ` · ${price}` : ''}</div>
        </header>
        <div className="nz-lgrid">
          <div className="nz-c1">
            {ed.lead
              ? <Lead api={api} s={ed.lead} paras={paras} small={small} />
              : <div className="nz-empty">Die Redaktion meldet: ruhige Tage – keine großen Nachrichten seit {fmtDateFull(ed.from)}.</div>}
            {extra.length > 0 && <div className="nz-more">{extra.map((s) => <Brief key={s.id} api={api} s={s} lines={2} />)}</div>}
          </div>
          <div className="nz-c2">
            {ed.matchday && (
              <section>
                <div className="nz-sec">{ed.matchday.md}. Spieltag</div>
                {ed.matchday.results.map((r, i) => <ResultLine key={r.matchId ?? i} api={api} r={r} my={my} />)}
              </section>
            )}
            {ed.upcoming && (
              <section>
                <div className="nz-sec">{ed.upcoming.md}. Spieltag · Vorschau</div>
                {ed.upcoming.pairs.map((p, i) => (
                  <div key={i} className="np-res">
                    <span className={`np-res-team h ${p.home === my ? 'me' : ''}`}><ClubLink id={p.home}><span className="np-res-name">{clubShort(g, p.home)}</span></ClubLink><Crest g={g} id={p.home} size={18} /></span>
                    <span className="np-res-score np-res-date">{p.date.slice(8, 10)}.{p.date.slice(5, 7)}.</span>
                    <span className={`np-res-team ${p.away === my ? 'me' : ''}`}><Crest g={g} id={p.away} size={18} /><ClubLink id={p.away}><span className="np-res-name">{clubShort(g, p.away)}</span></ClubLink></span>
                  </div>
                ))}
              </section>
            )}
            {colItems.map((s) => <Brief key={s.id} api={api} s={s} />)}
          </div>
        </div>
      </div>
      <RightPage api={api} ed={ed} cut={cut} />
    </div>
  );
}
