// =============================================================================
// DashPage / DashBox — einheitliches Seitenraster wie die Zentrale.
// Gleiche Geometrie wie das Zentrale-Dashboard (3 Spalten à 30 %, gleiche Lücken,
// 2 Reihen zwischen Untermenü und Footer). Boxen können über mehrere
// Spalten/Reihen gehen (`span`, `rows`); der Inhalt einer Box scrollt intern,
// die Seite selbst nie.
// =============================================================================
import { type KeyboardEvent, type MouseEvent, type ReactNode, type Ref } from 'react';
import Icon, { type IconName } from '../components/Icon';
import { InfoTip, useHeadTip } from './InfoTip';
import type { InfoKey } from '../data/infoTexts';
import type { Screen } from '../shell/navigation';
import { openScreen } from './screenOpener';

export function DashPage({ children, rows = 2, className = '', pageRef }: { children: ReactNode; rows?: 1 | 2; className?: string; pageRef?: Ref<HTMLDivElement> }) {
  return <div ref={pageRef} className={`dpage dpage-r${rows} ${className}`}>{children}</div>;
}

/** Klick im Box-Kopf, der einem eigenen Element gehört (i-Hilfe, Knopf, Link, Auswahl) – dann kein Sprung. */
function headClickOwn(t: EventTarget | null): boolean {
  return t instanceof Element && !!t.closest('.itip, .itip-pop, .info-tip, button, a, input, [role=option], [role=tab], .sel3, .rseg, [data-club], [data-country], [data-pid]');
}

/** Box-Kopf. i-Hilfe ohne Symbol (Wunsch Pascal 6.12.2026): die Erklärung öffnet sofort beim Zeigen
 *  auf den Kopf; ist der Kopf ein Link, steht das Ziel als letzte Zeile darin. */
export function DashHead({ title, right, info, onTitle, titleTip }: { title: ReactNode; right?: ReactNode; info?: InfoKey; onTitle?: () => void; titleTip?: string }) {
  const tip = useHeadTip<HTMLDivElement>({ k: info, extra: info && onTitle && titleTip ? `Klick: ${titleTip}` : undefined }, headClickOwn);
  return (
    <div ref={tip.ref} className={`dxh ${onTitle ? 'dxh-link' : ''} ${info ? 'dxh-info' : ''}`} {...tip.bind} {...(onTitle ? {
      role: 'link', tabIndex: 0, title: info ? undefined : titleTip,
      onClick: (e: MouseEvent<HTMLDivElement>) => { if (headClickOwn(e.target)) return; e.stopPropagation(); onTitle(); },
      onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onTitle(); } },
    } : {})}>
      <span className="dxh-title">{title}{onTitle && <Icon name="navNext" size={13} className="dxh-arrow" />}</span>
      {right != null && <span className="dxh-right">{right}</span>}
      {tip.popup}
    </div>
  );
}

export function DashBox({
  title, icon, right, children, span = 1, rows = 1, onClick, className = '', flush = false, info, bare = false, onTitle, titleTip,
}: {
  title: ReactNode;
  /** Kopf führt zur vollständigen Seite (Wunsch Pascal 12/2026: Klick auf die Box-Überschrift).
   *  Ganzer Kopf klickbar, kleiner Pfeil hinter dem Titel; i-Hilfe und Knöpfe im Kopf behalten ihren Klick. */
  onTitle?: () => void;
  /** Ziel des Kopf-Klicks als Erklärung (Hover mit Ladekreis), z. B. „Ganze Weltrangliste“. */
  titleTip?: string;
  /** Ohne Kopfbalken: für die EINE große Box einer Seite, deren Titel nur den Seitennamen aus dem
   *  Bereichskopf wiederholt (Wunsch Pascal: mehr Platz). `title` bleibt als Name für Vorlesehilfen. */
  bare?: boolean;
  /** i-Hilfe am Titel (Schlüssel in data/infoTexts.ts) */
  info?: InfoKey;
  icon?: IconName;
  right?: ReactNode;
  children?: ReactNode;
  /** Spalten (1–3) */
  span?: 1 | 2 | 3;
  /** Reihen (1–2) */
  rows?: 1 | 2;
  onClick?: () => void;
  className?: string;
  /** Inhalt ohne Innenabstand (z. B. randlose Tabellen) */
  flush?: boolean;
}) {
  return (
    <section
      className={`card dbox ${bare ? 'dbox-bare' : ''} ${onClick ? 'clickable' : ''} ${className}`}
      style={{ gridColumn: `span ${span}`, gridRow: `span ${rows}` }}
      onClick={onClick}
      aria-label={bare && typeof title === 'string' ? title : undefined}
    >
      {!bare && <DashHead title={title} right={right} info={info} onTitle={onTitle} titleTip={titleTip} />}
      <div className={`dbox-body ${flush ? 'flush' : ''}`}>{children}</div>
    </section>
  );
}

/** Große Kennzahl mit Beschriftung (Kachel). */
export function Kpi({ value, label, sub, color, info }: { value: ReactNode; label: string; sub?: ReactNode; color?: string; info?: InfoKey }) {
  return (
    <div className="dkpi">
      <div className="dkpi-val" style={color ? { color } : undefined}>{value}</div>
      <div className="dkpi-lbl">{label}{info && <InfoTip k={info} />}</div>
      {sub != null && <div className="dkpi-sub">{sub}</div>}
    </div>
  );
}

/** Zeile Beschriftung – Wert. */
export function KV({ k, v, color, strong, info }: { k: ReactNode; v: ReactNode; color?: string; strong?: boolean; info?: InfoKey }) {
  return (
    <div className="dkv">
      <span className="dkv-k">{k}{info && <InfoTip k={info} />}</span>
      <span className="dkv-v" style={{ color, fontWeight: strong ? 900 : undefined }}>{v}</span>
    </div>
  );
}

/** Horizontaler Balken mit Wert (0–100 oder max). */
export function Meter({ label, value, max = 100, color, text, info }: { label: ReactNode; value: number; max?: number; color?: string; text?: ReactNode; info?: InfoKey }) {
  const pct = Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0));
  return (
    <div className="dmeter">
      <span className="dmeter-lbl">{label}{info && <InfoTip k={info} />}</span>
      <span className="dmeter-track"><span className="dmeter-fill" style={{ width: `${pct}%`, background: color ?? 'var(--bar-fill-hi)' }} /></span>
      <span className="dmeter-val">{text ?? Math.round(value)}</span>
    </div>
  );
}

/** Hinweis „weiter zu …“ unten in einer Box. */
export function BoxLink({ children }: { children: ReactNode }) {
  return <div className="dbox-link">{children} →</div>;
}

/** Nächste sinnvolle Handlung im leeren Zustand: Seite öffnen (`screen`) oder eigene Aktion (`onClick`). */
export interface EmptyAction { label: string; screen?: Screen; onClick?: () => void }

/** Leerer Zustand innerhalb einer Box – überall gleich (Paket 3, 12/2026): ruhiges Symbol,
 *  ein Satz, optional ein Knopf zur nächsten Handlung („Spieler suchen“, „Lager planen“).
 *  `compact`: für kleine Boxen/Listenbereiche (kleineres Symbol, weniger Mindesthöhe). */
export function Empty({ children, icon = 'info' as IconName, action, compact = false, className = '' }: {
  children: ReactNode; icon?: IconName; action?: EmptyAction; compact?: boolean; className?: string;
}) {
  const go = action ? () => { if (action.onClick) action.onClick(); else if (action.screen) openScreen(action.screen); } : undefined;
  return (
    <div className={`dempty${compact ? ' dempty-s' : ''}${className ? ` ${className}` : ''}`}>
      <Icon name={icon} size={compact ? 22 : 28} />
      <div className="dempty-txt">{children}</div>
      {action && go && <button type="button" className="b3 b3-s dempty-act" onClick={go}>{action.label}</button>}
    </div>
  );
}
