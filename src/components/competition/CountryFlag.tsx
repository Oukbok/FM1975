// =============================================================================
// <CountryFlag>: vereinfachte, gedämpfte Landesflagge (SVG, 3:2) aus data/countryFlags.ts
// Jede Flagge trägt `data-country` und öffnet im Spiel per Klick das Länderprofil
// (components/country/CountryProfileContext.tsx) – außer in Knöpfen/klickbaren Zeilen;
// `noLink` schaltet das ab (z. B. Kopf des Länderprofils selbst).
// =============================================================================
import { countryInfo, countryOfNat } from '../../data/countryFlags';
import { useFloatTip } from '../status/StatusTip';

export function CountryFlag({ country, height = 16, noLink = false }: { country: string; height?: number; noLink?: boolean }) {
  const f = countryInfo(country).flag;
  const w = 30, h = 20;
  let body: JSX.Element;
  switch (f.kind) {
    case 'h':
      body = <>{f.c.map((c, i) => <rect key={i} x={0} y={(h / f.c.length) * i} width={w} height={h / f.c.length + 0.2} fill={c} />)}</>;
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
