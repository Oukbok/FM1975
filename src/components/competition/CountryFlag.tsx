// =============================================================================
// <CountryFlag>: vereinfachte, gedämpfte Landesflagge (SVG, 3:2) aus data/countryFlags.ts
// Jede Flagge trägt `data-country` und öffnet im Spiel per Klick das Länderprofil
// (components/country/CountryProfileContext.tsx) – überall, auch in Links/Knöpfen/klickbaren Zeilen;
// `noLink` schaltet das ab (z. B. Kopf des Länderprofils selbst).
// =============================================================================
import { countryInfo, countryOfNat, type Canton } from '../../data/countryFlags';
import { useFloatTip } from '../status/StatusTip';

/** Staatswappen der DDR, vereinfacht (Flagge ab 1959): Hammer und Zirkel im goldenen Ährenkranz,
 *  unten das schwarz-rot-goldene Band – Mitte (15|10) im 30×20-Raster, auch in 12 px noch lesbar. */
function GdrEmblem() {
  const gold = '#e6bf3a', ink = '#1d1f24';
  return (
    <g>
      {/* Ährenkranz: zwei Bögen, unten offen; dunkle Kontur, damit er auf dem goldenen Streifen sichtbar bleibt */}
      <path d="M13.2 15.2 A5.6 5.6 0 0 1 15 4.4 A5.6 5.6 0 0 1 16.8 15.2" fill="none" stroke={ink} strokeOpacity={0.55} strokeWidth={2.3} />
      <path d="M13.2 15.2 A5.6 5.6 0 0 1 15 4.4" fill="none" stroke={gold} strokeWidth={1.5} strokeDasharray="1.3 0.45" />
      <path d="M16.8 15.2 A5.6 5.6 0 0 0 15 4.4" fill="none" stroke={gold} strokeWidth={1.5} strokeDasharray="1.3 0.45" />
      {/* Zirkel (Schenkel nach unten) und Hammer */}
      <path d="M15 6.4 L12.6 13.2 M15 6.4 L17.4 13.2" stroke={gold} strokeWidth={0.9} strokeLinecap="round" />
      <circle cx={15} cy={6.6} r={0.8} fill={gold} />
      <path d="M15 7.6 L15 13.4" stroke={gold} strokeWidth={0.9} />
      <rect x={13.4} y={7.3} width={3.2} height={1.3} fill={gold} />
      {/* Band: schwarz-rot-gold */}
      <rect x={12.6} y={14.6} width={1.6} height={1.3} fill={ink} />
      <rect x={14.2} y={14.6} width={1.6} height={1.3} fill="#c8323c" />
      <rect x={15.8} y={14.6} width={1.6} height={1.3} fill={gold} />
    </g>
  );
}

/** Fünfzackiger Stern um (cx|cy) mit Außenradius r. */
function starPath(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.4 : r;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(2)} ${(cy + Math.sin(a) * rr).toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
}

/** Feld oben links über den Streifen (USA, Chile, Liberia, Uruguay, Griechenland). */
function CantonPart({ k, stripes, w, h }: { k: Canton; stripes: number; w: number; h: number }) {
  const cw = w * k.w, ch = (h / stripes) * k.rows, cx = cw / 2, cy = ch / 2, m = Math.min(cw, ch);
  const fg = k.fg ?? '#eef0f2';
  return (
    <g>
      <rect x={0} y={0} width={cw} height={ch} fill={k.bg} />
      {k.mark === 'star' && <path d={starPath(cx, cy, m * 0.32)} fill={fg} />}
      {k.mark === 'sun' && <circle cx={cx} cy={cy} r={m * 0.26} fill={fg} />}
      {k.mark === 'cross' && <><rect x={cx - m * 0.1} y={0} width={m * 0.2} height={ch} fill={fg} /><rect x={0} y={cy - m * 0.1} width={cw} height={m * 0.2} fill={fg} /></>}
    </g>
  );
}

export function CountryFlag({ country, height = 16, noLink = false }: { country: string; height?: number; noLink?: boolean }) {
  const f = countryInfo(country).flag;
  const w = 30, h = 20;
  let body: JSX.Element;
  switch (f.kind) {
    case 'h':
      body = <>{f.c.map((c, i) => <rect key={i} x={0} y={(h / f.c.length) * i} width={w} height={h / f.c.length + 0.2} fill={c} />)}{f.emblem === 'gdr' && <GdrEmblem />}{f.canton && <CantonPart k={f.canton} stripes={f.c.length} w={w} h={h} />}</>;
      break;
    case 'v':
      body = <>{f.c.map((c, i) => <rect key={i} x={(w / f.c.length) * i} y={0} width={w / f.c.length + 0.2} height={h} fill={c} />)}</>;
      break;
    case 'nordic':
      body = <><rect width={w} height={h} fill={f.bg} /><rect x={9} y={0} width={4} height={h} fill={f.cross} /><rect x={0} y={8} width={w} height={4} fill={f.cross} />{f.inner && <><rect x={10} y={0} width={2} height={h} fill={f.inner} /><rect x={0} y={9} width={w} height={2} fill={f.inner} /></>}</>;
      break;
    case 'cross':
      body = <><rect width={w} height={h} fill={f.bg} /><rect x={13} y={0} width={4} height={h} fill={f.cross} /><rect x={0} y={8} width={w} height={4} fill={f.cross} /></>;
      break;
    case 'saltire':
      body = <><rect width={w} height={h} fill={f.bg} /><path d={`M0 0L${w} ${h}M${w} 0L0 ${h}`} stroke={f.cross} strokeWidth={3.2} /></>;
      break;
    case 'diamond':
      // Brasilien: gelbe Raute auf Grün, darin die blaue Himmelskugel mit hellem Band
      body = <><rect width={w} height={h} fill={f.bg} /><path d="M15 2.2 27.4 10 15 17.8 2.6 10Z" fill={f.fg} /><circle cx={15} cy={10} r={4.6} fill={f.globe} />
        {f.band && <path d="M10.6 9.1 Q15 7.9 19.5 10.6" fill="none" stroke={f.band} strokeWidth={0.9} />}</>;
      break;
    case 'crescent':
      body = <><rect width={w} height={h} fill={f.bg} /><circle cx={12} cy={10} r={5.2} fill={f.fg} /><circle cx={13.6} cy={10} r={4.2} fill={f.bg} /><circle cx={19} cy={10} r={1.6} fill={f.fg} /></>;
      break;
    default:
      body = <><rect width={w} height={h} fill={f.bg} />{f.dot && (f.center ? <circle cx={15} cy={10} r={5} fill={f.dot} /> : <circle cx={7} cy={6} r={2.4} fill={f.dot} />)}</>;
  }
  return (
    <svg className="cflag" data-country={noLink ? undefined : country} width={height * 1.5} height={height} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={countryInfo(country).name}>
      <g opacity={0.88}>{body}</g>
      {/* Dünner Rand (Token --flag-edge: dunkel auf Papier, hell auf dunklen Bühnen) – Weiß bleibt sichtbar. */}
      <rect className="cflag-edge" x={0.5} y={0.5} width={w - 1} height={h - 1} fill="none" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Flagge zur Nationalität eines Spielers (Kürzel wie „ENG“); unbekannt = Kürzel als Text. */
export function NatFlag({ nat, height = 14 }: { nat: string; height?: number }) {
  const key = countryOfNat(nat || 'GER');
  if (!key) return <span className="cflag-code">{nat}</span>;
  return <span className="cflag-nat" title={countryInfo(key).name}><CountryFlag country={key} height={height} /></span>;
}

/** Nur die Flagge; beim Zeigen/Fokus/Tippen sofort der Ländername (Sofort-Einblendung wie bei den
 *  Zustands-Symbolen, components/status/StatusTip.tsx) – Spielertabelle des Transfermarkts. */
export function NatFlagTip({ nat, height = 14 }: { nat: string; height?: number }) {
  const key = countryOfNat(nat || 'GER');
  const name = key ? countryInfo(key).name : nat;
  const tip = useFloatTip(() => <b>{name}</b>, name);
  return (
    <span {...tip.handlers} tabIndex={0} className="cflag-nat cflag-tip" aria-label={name}>
      {key ? <CountryFlag country={key} height={height} /> : <span className="cflag-code">{nat}</span>}
      {tip.layer}
    </span>
  );
}

/** Flagge zu einem Land (Schlüssel aus data/countryFlags.ts) mit dem Ländernamen als Tooltip –
 *  für Stellen, an denen die Flagge den ausgeschriebenen Namen ersetzt (Auslosung, Listen). */
export function LandFlag({ country, height = 14 }: { country: string; height?: number }) {
  return <span className="cflag-nat" title={countryInfo(country).name}><CountryFlag country={country} height={height} /></span>;
}

/** Flagge + Ländername als ein Link zum Länderprofil (Wunsch Pascal: auch Name und Zwischenraum klickbar).
 *  Klick wird wie bei der Flagge über `data-country` (CountryProfileContext) behandelt. */
export function NatLink({ nat, name, height = 16 }: { nat: string; name: string; height?: number }) {
  const key = countryOfNat(nat || 'GER');
  if (!key) return <>{name}</>;
  return <span className="cflag-link" data-country={key} title={`Länderprofil ${countryInfo(key).name}`}><CountryFlag country={key} height={height} noLink />{name}</span>;
}
