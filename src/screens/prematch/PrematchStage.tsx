// =============================================================================
// Vorschau „Nächstes Spiel“ – Bühne (Redesign 12/2026, Variante A): Stadionfoto der Epoche
// (data/prematchImages.ts, je Stadiontyp; ohne Foto das gezeichnete Stadion), beide Wappen groß,
// Mitte Anstoßzeit, darunter Namen + Tabellenplatz; unten Leiste mit Form beider Teams und
// Stadionname, Vereinsfarbe nur als 3-px-Kante.
// =============================================================================
import ClubCrest from '../../components/ClubCrest';
import type { PrematchData, PrematchSide } from '../../game/prematch';
import { stadiumPhoto } from '../../data/prematchImages';

/** Tribünen-Silhouette mit Sitzreihen; Größe nach Kapazität. */
export function StadiumBackdrop({ year, capacity }: { year: number; capacity: number }) {
  const big = Math.min(1, Math.max(0, (capacity - 15000) / 55000));
  const standTop = 150 - big * 46;
  const roof = year >= 1988;
  const rows = 9 + Math.round(big * 6);
  const rowLines = Array.from({ length: rows }, (_, i) => standTop + 14 + (i * (196 - standTop - 14)) / rows);
  return (
    <svg className="pm-stage-svg" viewBox="0 -110 900 410" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="pmSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" className="pm-sky-0" />
          <stop offset="100%" className="pm-sky-1" />
        </linearGradient>
        <linearGradient id="pmGrass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" className="pm-grass-0" />
          <stop offset="100%" className="pm-grass-1" />
        </linearGradient>
        <linearGradient id="pmShade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="55%" stopOpacity="0" className="pm-shade" />
          <stop offset="100%" stopOpacity="0.85" className="pm-shade" />
        </linearGradient>
      </defs>
      <rect y="-110" width="900" height="410" fill="url(#pmSky)" />
      {/* Gegentribüne */}
      <path className="pm-stand" d={`M0 ${standTop + 18} L900 ${standTop + 18} L900 200 L0 200 Z`} />
      <path className="pm-stand-top" d={`M0 ${standTop + 18} L900 ${standTop + 18} L900 ${standTop + 24} L0 ${standTop + 24} Z`} />
      {rowLines.map((y, i) => <line key={i} className="pm-seatrow" x1="0" x2="900" y1={y + 10} y2={y + 10} />)}
      {/* Aufgänge */}
      {[120, 300, 480, 660, 840].map((x) => <rect key={x} className="pm-stair" x={x} y={standTop + 24} width="6" height={176 - standTop - 24} />)}
      {roof ? (
        <g>
          <path className="pm-roof" d={`M-10 ${standTop - 4} L910 ${standTop - 4} L910 ${standTop + 18} L-10 ${standTop + 18} Z`} />
          <rect className="pm-lightband" x="-10" y={standTop + 12} width="920" height="3" />
          {[90, 270, 450, 630, 810].map((x) => <rect key={x} className="pm-roof-post" x={x} y={standTop + 18} width="4" height="10" />)}
        </g>
      ) : (
        [90, 810].map((x) => (
          <g key={x} className="pm-mast">
            <path d={`M${x - 3} 200 L${x - 1.5} ${standTop - 70} L${x + 1.5} ${standTop - 70} L${x + 3} 200 Z`} />
            <rect className="pm-lamp" x={x - 22} y={standTop - 96} width="44" height="28" rx="2" />
            {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => (
              <circle key={`${r}${c}`} className="pm-bulb" cx={x - 15 + c * 10} cy={standTop - 89 + r * 8} r="2.4" />
            )))}
          </g>
        ))
      )}
      {/* Bandenreihe */}
      <rect className="pm-board" x="0" y="196" width="900" height="12" />
      {/* Rasen in Perspektive mit Mähstreifen */}
      <path d="M0 208 L900 208 L900 300 L0 300 Z" fill="url(#pmGrass)" />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} className="pm-stripe" d={`M${i * 100} 208 L${i * 100 + 50} 208 L${(i * 100 + 50 - 450) * 1.8 + 450} 300 L${(i * 100 - 450) * 1.8 + 450} 300 Z`} />
      ))}
      <path className="pm-line" d="M0 222 L900 222 M450 222 L450 300" />
      <ellipse className="pm-line" cx="450" cy="262" rx="120" ry="26" />
      <rect y="-110" width="900" height="410" fill="url(#pmShade)" />
    </svg>
  );
}

const FORM_DE = { W: 'S', D: 'U', L: 'N' } as const;
const FORM_TIP = { W: 'Sieg', D: 'Unentschieden', L: 'Niederlage' } as const;

export function FormChips({ s, right }: { s: PrematchSide; right?: boolean }) {
  if (!s.form.length) return <span className="pm-form pm-form-none">Noch keine Spiele</span>;
  const f = right ? [...s.form].reverse() : s.form;
  return (
    <span className="pm-form">
      {f.map((x, i) => <span key={i} className={`pm-form-x ${x}`} title={FORM_TIP[x]}>{FORM_DE[x]}</span>)}
    </span>
  );
}

function Team({ s }: { s: PrematchSide }) {
  const sub = s.position != null
    ? `${s.position}. Platz${s.season ? ` · ${s.season.points} Punkte` : ''}`
    : s.division ?? '';
  return (
    <div className={`pm-team ${s.mine ? 'mine' : ''}`}>
      <div className="pm-crest"><ClubCrest club={s.club} size={220} /></div>
      <div className="pm-team-n" data-club={s.id}>{s.name}</div>
      <div className="pm-team-s">{sub}</div>
    </div>
  );
}

export function PrematchStage({ d }: { d: PrematchData }) {
  const photo = stadiumPhoto(d.stadiumKind, d.year);
  return (
    <section className="pm-stage pm-dark">
      {photo
        ? <div className="pm-stage-photo" style={{ backgroundImage: `url(${photo})` }} aria-hidden />
        : <StadiumBackdrop year={d.year} capacity={d.capacity} />}
      <div className="pm-stage-veil" aria-hidden />
      <div className="pm-stage-in">
        <Team s={d.home} />
        <div className="pm-kick">
          <span className="pm-kick-k">Anstoß</span>
          <span className="pm-kick-t">{d.kickoff.time}</span>
          <span className="pm-kick-s">{d.kickoff.flood ? 'Flutlichtspiel' : d.kickoff.weekday}</span>
        </div>
        <Team s={d.away} />
      </div>
      <div className="pm-strip">
        <div className="pm-strip-side home" style={{ ['--club' as string]: d.home.club.colors.primary }}><FormChips s={d.home} /></div>
        <div className="pm-strip-ven">{d.stadium || d.home.city}</div>
        <div className="pm-strip-side away" style={{ ['--club' as string]: d.away.club.colors.primary }}><FormChips s={d.away} right /></div>
      </div>
    </section>
  );
}
