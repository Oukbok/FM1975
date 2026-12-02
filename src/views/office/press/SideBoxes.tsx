// =============================================================================
// Presse: Kästen der rechten Seitenleiste (wechselnd belegt, game/press/sidebar.ts):
// Top Talente, Torjäger international, Fünfjahreswertung, Weltrangliste. Der erste
// Kasten ist der Hauptkasten, der zweite füllt den Platz darunter und fällt bei
// Platzmangel zuerst weg (Kürzungsstufe `cut`).
// =============================================================================
import { CountryName } from '../../../components/competition/CountryFlag';
import { LinkedText } from '../../../ui/LinkedText';
import { ClubLink } from '../../../components/club/ClubLink';
import { PlayerLink } from '../../../components/playerMenu/PlayerLink';
import { StarRating } from '../../../components/StarRating';
import type { PressSideBox, PressSideRow } from '../../../game/press/types';
import { Crest, Face, clubShort, type PressApi } from './parts';

function Talents({ api, box, max }: { api: PressApi; box: PressSideBox; max: number }) {
  const g = api.g, my = g.managedClubId;
  const list = (box.talents ?? []).slice(0, max);
  return (
    <>
      {list.map((t) => (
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
      {list.length === 0 && <div className="nz-small nz-muted">Keine Talente gemeldet.</div>}
    </>
  );
}

const Delta = ({ d }: { d: number | null | undefined }) =>
  <span className="nz-sd">{d ? (d > 0 ? `▲${d}` : `▼${-d}`) : d === 0 ? '–' : ''}</span>;

function Row({ api, kind, r }: { api: PressApi; kind: PressSideBox['kind']; r: PressSideRow }) {
  const g = api.g;
  if (kind === 'scorers') {
    return (
      <div className="nz-srow sc">
        {r.clubId ? <Crest g={g} id={r.clubId} size={16} /> : <span />}
        <div className="nz-srow-main">
          <span className="nz-srow-name"><PlayerLink id={r.id} mark={false}>{r.name}</PlayerLink></span>
          <span className="nz-small">{r.clubId ? <ClubLink id={r.clubId}><span>{clubShort(g, r.clubId)}</span></ClubLink> : null}{r.sub ? <> · <LinkedText g={g} text={r.sub} /></> : ''}</span>
        </div>
        <b>{r.value}</b>
      </div>
    );
  }
  return (
    <div className={`nz-srow rk ${r.own ? 'me' : ''}`}>
      <span className="n">{r.rank}.</span>
      <span className="nz-srow-name"><CountryName country={r.name}>{r.name}</CountryName></span>
      <Delta d={r.delta} />
      <b>{r.value}</b>
    </div>
  );
}

/** Ein Kasten; `wide` = breit in zwei Spalten (unten auf der rechten Seite). */
export function SideBox({ api, box, max, wide = false }: { api: PressApi; box: PressSideBox; max: number; wide?: boolean }) {
  return (
    <section className={`nz-sbox${wide ? ' wide' : ''}`}>
      <div className="nz-sec">{box.title}{box.league ? <span className="nz-sec-sub"> · <LinkedText g={api.g} text={box.league} /></span> : null}</div>
      {/* breit: spaltenweise (1–5 links, 6–10 rechts) */}
      <div className="nz-sbox-rows" style={wide ? { gridTemplateRows: `repeat(${Math.ceil(Math.min(max, box.kind === 'talents' ? box.talents?.length ?? 0 : box.rows.length) / 2)}, auto)` } : undefined}>
        {box.kind === 'talents'
          ? <Talents api={api} box={box} max={max} />
          : box.rows.slice(0, max).map((r) => <Row key={r.id} api={api} kind={box.kind} r={r} />)}
      </div>
      <div className="nz-small nz-muted nz-note">{box.note}</div>
    </section>
  );
}

/** Seitenleiste; `cut` 0–12: zuerst schrumpft/entfällt der zweite Kasten, dann wird der erste kürzer. */
export function SideBoxes({ api, side, cut }: { api: PressApi; side: PressSideBox[]; cut: number }) {
  const [main, second] = side;
  if (!main) return <div className="nz-small nz-muted">Keine Meldungen.</div>;
  const full = main.kind === 'talents' ? 12 : 10;
  const mainMax = Math.max(3, full - Math.max(0, cut - 4));
  const secFull = second?.kind === 'talents' ? 6 : 10;
  const secMax = cut < 4 ? secFull - [0, 2, 4, 6][cut] : 0;
  return (
    <>
      <SideBox api={api} box={main} max={mainMax} />
      {second && secMax >= 3 && <SideBox api={api} box={second} max={secMax} />}
    </>
  );
}
