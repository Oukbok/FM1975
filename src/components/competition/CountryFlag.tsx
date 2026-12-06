// =============================================================================
// <CountryFlag>: vereinfachte, gedämpfte Landesflagge (SVG, 3:2) aus data/countryFlags.ts
// Jede Flagge trägt `data-country` und öffnet im Spiel per Klick das Länderprofil
// (components/country/CountryProfileContext.tsx) – überall, auch in Links/Knöpfen/klickbaren Zeilen;
// `noLink` schaltet das ab (z. B. Kopf des Länderprofils selbst).
// =============================================================================
import { COUNTRY_INFO, countryInfo, countryOfNat, flagKeyOf, type Canton, type FlagMark } from '../../data/countryFlags';
import type { ReactNode } from 'react';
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

/** Stern um (cx|cy) mit Außenradius r: `n` Zacken (Standard 5), Innenradius `inner`·r, Drehung in Grad
 *  (0 = Spitze nach oben); `pentagram` = verflochtener Stern aus fünf Linien (Marokko). */
function starPath(cx: number, cy: number, r: number, n = 5, inner = 0.4, rot = 0, pentagram = false): string {
  const pts: string[] = [];
  const at = (a: number, rr: number) => `${(cx + Math.cos(a) * rr).toFixed(2)} ${(cy + Math.sin(a) * rr).toFixed(2)}`;
  const a0 = -Math.PI / 2 + (rot * Math.PI) / 180;
  if (pentagram) {
    for (let i = 0; i < 5; i++) pts.push(at(a0 + (i * 4 * Math.PI) / 5, r));
    return `M${pts.join('L')}Z`;
  }
  for (let i = 0; i < n * 2; i++) pts.push(at(a0 + (i * Math.PI) / n, i % 2 ? r * inner : r));
  return `M${pts.join('L')}Z`;
}

/** Zeichen einer Flagge (Stern, Kreis, Rechteck, Pfad) im 30×20-Raster. */
function MarkPart({ m }: { m: FlagMark }) {
  switch (m.t) {
    case 'star':
      return <path d={starPath(m.x, m.y, m.r, m.n, m.inner, m.rot, m.pentagram)} fill={m.fill ?? 'none'} stroke={m.stroke} strokeWidth={m.sw} strokeLinejoin="round" />;
    case 'circle':
      return <circle cx={m.x} cy={m.y} r={m.r} fill={m.fill ?? 'none'} stroke={m.stroke} strokeWidth={m.sw} />;
    case 'rect':
      return <rect x={m.x} y={m.y} width={m.w} height={m.h} fill={m.fill} transform={m.rot ? `rotate(${m.rot} ${m.x + m.w / 2} ${m.y + m.h / 2})` : undefined} />;
    default:
      return <path d={m.d} fill={m.fill ?? 'none'} stroke={m.stroke} strokeWidth={m.sw} transform={m.rot ? `rotate(${m.rot} 15 10)` : undefined} />;
  }
}

/** Anteile → Positionen (Streifen mit Gewichten `w`, sonst gleich breit). */
function bands(n: number, w: number[] | undefined, len: number): { at: number; size: number }[] {
  const ws = w && w.length === n ? w : Array(n).fill(1);
  const sum = ws.reduce((a, b) => a + b, 0);
  let acc = 0;
  return ws.map((x) => { const at = (acc / sum) * len; acc += x; return { at, size: (x / sum) * len }; });
}

/** Feld oben links über den Streifen (USA, Chile, Liberia, Uruguay, Griechenland, Togo). */
function CantonPart({ k, stripes, w, h }: { k: Canton; stripes: number; w: number; h: number }) {
  const cw = w * k.w, ch = (h / stripes) * k.rows, cx = cw / 2, cy = ch / 2, m = Math.min(cw, ch);
  const fg = k.fg ?? '#eef0f2';
  return (
    <g>
      <rect x={0} y={0} width={cw} height={ch} fill={k.bg} />
      {k.mark === 'star' && <path d={starPath(cx, cy, m * 0.32)} fill={fg} />}
      {k.mark === 'sun' && <circle cx={cx} cy={cy} r={m * 0.26} fill={fg} />}
      {k.mark === 'cross' && <><rect x={cx - m * 0.1} y={0} width={m * 0.2} height={ch} fill={fg} /><rect x={0} y={cy - m * 0.1} width={cw} height={m * 0.2} fill={fg} /></>}
      {k.mark === 'dots' && Array.from({ length: 20 }, (_, i) => <circle key={i} cx={(cw / 6) * ((i % 5) + 1) + (Math.floor(i / 5) % 2 ? cw / 12 : 0) - cw / 24} cy={(ch / 5) * (Math.floor(i / 5) + 1) - ch / 10} r={0.32} fill={fg} />)}
    </g>
  );
}

export function CountryFlag({ country, height = 16, noLink = false }: { country: string; height?: number; noLink?: boolean }) {
  const f = countryInfo(country).flag;
  const w = 30, h = 20;
  let body: JSX.Element;
  switch (f.kind) {
    case 'h':
      body = <>{bands(f.c.length, f.w, h).map((b, i) => <rect key={i} x={0} y={b.at} width={w} height={b.size + 0.2} fill={f.c[i]} />)}{f.emblem === 'gdr' && <GdrEmblem />}{f.canton && <CantonPart k={f.canton} stripes={f.c.length} w={w} h={h} />}</>;
      break;
    case 'v':
      body = <>{bands(f.c.length, f.w, w).map((b, i) => <rect key={i} x={b.at} y={0} width={b.size + 0.2} height={h} fill={f.c[i]} />)}</>;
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
    default:
      body = <rect width={w} height={h} fill={f.bg} />;
  }
  if (f.marks) body = <>{body}{f.marks.map((m, i) => <MarkPart key={i} m={m} />)}</>;
  return (
    <svg className="cflag" data-country={noLink ? undefined : flagKeyOf(country) ?? country} width={height * 1.5} height={height} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={countryInfo(country).name}>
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

/** Länderschlüssel zu einem angezeigten Namen („Deutschland (West)“ → Deutschland); null = kein Land. */
export function countryKeyOf(name: string | null | undefined): string | null {
  const n = name?.trim();
  if (!n) return null;
  if (COUNTRY_INFO[n]) return n;
  if (!byName) { byName = {}; for (const [k, v] of Object.entries(COUNTRY_INFO)) if (!byName[v.name]) byName[v.name] = k; }
  const base = n.replace(/\s*\((West|Ost)\)$/, '');
  return byName[n] ?? (COUNTRY_INFO[base] ? base : byName[base] ?? null);
}
let byName: Record<string, string> | null = null;

/** Ländername als Link zum Länderprofil (Wunsch Pascal 12/2026: überall auf Ländernamen klicken).
 *  Klick über `data-country` (CountryProfileContext); unbekanntes Land = einfacher Text. */
export function CountryName({ country, children, className = '' }: { country: string | null | undefined; children?: ReactNode; className?: string }) {
  const key = countryKeyOf(country);
  if (!key) return <>{children ?? country}</>;
  return <span className={`country-link ${className}`} data-country={key}>{children ?? countryInfo(key).name}</span>;
}

/** Name zu einem Nationalitätskürzel (GER, ENG …) als Link zum Länderprofil. */
export function NatName({ nat, children, className = '' }: { nat: string | null | undefined; children: ReactNode; className?: string }) {
  return <CountryName country={nat ? countryOfNat(nat) : null} className={className}>{children}</CountryName>;
}
