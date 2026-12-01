// =============================================================================
// Medaille einer Vereinsauszeichnung (Wunsch Pascal: wie Achievements).
// Ring in Bronze/Silber/Gold, innen dunkelblaue Scheibe mit Symbol; nicht aktiv =
// ausgegraut. Hover/Fokus/Tippen zeigt immer alle drei Stufen mit Voraussetzung
// und Wirkung (useFloatTip aus components/status/StatusTip.tsx).
// Symbole aus dem neuen Satz (12/2026), 24er-Raster, einfarbig.
// =============================================================================
import { useId } from 'react';
import { uniqueSvgIds } from '../iconPaths';
import { HONOUR_BY_ID, TIER_NAME, type HonourId } from '../../data/clubHonours';
import type { ActiveHonour } from '../../game/clubHonours';
import { useFloatTip } from '../status/StatusTip';

/** Symbole aus dem neuen Satz (12/2026, ChatGPT-Vorlagen), einfarbig über currentColor (Farbe je Stufe in 28-honours.css). */
const ICONS: Record<HonourId, string> = {
  talentschmiede:
    '<path d="M11 13Q2 13 2 4Q11 4 11 13ZM13 10Q13 1.5 22 1.5Q22 10 13 10Z" fill="currentColor"/><path d="M12 9V21M7 21H17" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  sprungbrett:
    '<path d="M1.5 14H15V17H7V22H4V17H1.5Z" fill="currentColor"/><path d="M9 10L20.5 3M14 3H20.5V9.5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  jugendhoheit:
    '<path d="M3 2L8 5L12 1.5L16 5L21 2L19 9H5Z" fill="currentColor"/><path d="M18.5 16A6.5 6.5 0 1 1 5.5 16A6.5 6.5 0 1 1 18.5 16ZM12.000 13.000L14.853 15.073L13.763 18.427L10.237 18.427L9.147 15.073Z" fill="currentColor" fill-rule="evenodd"/>',
  spitzenklub:
    '<path d="M1.5 15H7V22H1.5ZM8.5 11H15.5V22H8.5ZM17 17H22.5V22H17Z" fill="currentColor"/><path d="M12.15,1.116 L13.202,3.323 Q13.352,3.639 13.699,3.685 L16.123,4.002 Q16.47,4.048 16.216,4.289 L14.441,5.97 Q14.187,6.211 14.251,6.555 L14.699,8.958 Q14.763,9.302 14.455,9.135 L12.308,7.967 Q12,7.8 11.692,7.967 L9.545,9.135 Q9.237,9.302 9.301,8.958 L9.749,6.555 Q9.813,6.211 9.559,5.97 L7.784,4.289 Q7.53,4.048 7.877,4.002 L10.301,3.685 Q10.648,3.639 10.798,3.323 L11.85,1.116 Q12,0.8 12.15,1.116 Z" fill="currentColor"/>',
  europa:
    '<path d="M22.25 12A1.75 1.75 0 1 1 18.75 12A1.75 1.75 0 1 1 22.25 12ZM19.760407640085653 18.010407640085653A1.75 1.75 0 1 1 16.260407640085653 18.010407640085653A1.75 1.75 0 1 1 19.760407640085653 18.010407640085653ZM13.75 20.5A1.75 1.75 0 1 1 10.25 20.5A1.75 1.75 0 1 1 13.75 20.5ZM7.739592359914346 18.010407640085653A1.75 1.75 0 1 1 4.239592359914346 18.010407640085653A1.75 1.75 0 1 1 7.739592359914346 18.010407640085653ZM5.25 12.000000000000002A1.75 1.75 0 1 1 1.75 12.000000000000002A1.75 1.75 0 1 1 5.25 12.000000000000002ZM7.739592359914345 5.989592359914346A1.75 1.75 0 1 1 4.239592359914345 5.989592359914346A1.75 1.75 0 1 1 7.739592359914345 5.989592359914346ZM13.749999999999998 3.5A1.75 1.75 0 1 1 10.249999999999998 3.5A1.75 1.75 0 1 1 13.749999999999998 3.5ZM19.760407640085653 5.989592359914345A1.75 1.75 0 1 1 16.260407640085653 5.989592359914345A1.75 1.75 0 1 1 19.760407640085653 5.989592359914345Z" fill="currentColor"/><circle cx="12" cy="12" r="4" fill="currentColor"/>',
  pokalschreck:
    '<path d="M2 4H18V8Q18 12 14 12H6Q2 12 2 8ZM4.5 6.5V8Q4.5 9.5 6 9.5H14Q15.5 9.5 15.5 8V6.5Z" fill="currentColor" fill-rule="evenodd"/><path d="M5 2H15V9Q15 13 11.5 14.5V19H14V22H5V19H8.5V14.5Q5 13 5 9Z" fill="currentColor"/><path d="M19 8H23L20.5 13H23L15 22L17.5 15H14.5Z" fill="currentColor"/>',
  festung:
    '<path d="M3 2H7V6H10V2H14V6H17V2H21V10H19.5V22H4.5V10H3ZM9 22H15V16Q15 13 12 13Q9 13 9 16Z" fill="currentColor" fill-rule="evenodd"/>',
  spektakel:
    '<path d="M12.161,6.366 L13.485,9.369 Q13.646,9.735 14.044,9.775 L17.308,10.106 Q17.706,10.146 17.408,10.413 L14.961,12.598 Q14.663,12.865 14.748,13.256 L15.442,16.463 Q15.527,16.854 15.181,16.653 L12.346,15.001 Q12,14.8 11.654,15.001 L8.819,16.653 Q8.473,16.854 8.558,16.463 L9.252,13.256 Q9.337,12.865 9.039,12.598 L6.592,10.413 Q6.294,10.146 6.692,10.106 L9.956,9.775 Q10.354,9.735 10.515,9.369 L11.839,6.366 Q12,6 12.161,6.366 Z" fill="currentColor"/><path d="M12 2V4M12 20V22M2 12H4M20 12H22M4 4L5.5 5.5M18.5 18.5L20 20M20 4L18.5 5.5M5.5 18.5L4 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  bollwerk:
    '<path d="M3 2H21V10Q21 17.5 12 22.5Q3 17.5 3 10ZM5.5 7V9H11V7ZM13 7V9H18.5V7ZM6 11V13H8V11ZM10 11V13H17.5V11ZM8 15V17H13V15ZM15 15V17H16.5V15Z" fill="currentColor" fill-rule="evenodd"/>',
  fairplay:
    '<path d="M1.5 8L5 5L8.5 7L4 14L1.5 12ZM19 5L22.5 8V12L20 14L15.5 7Z" fill="currentColor"/><path d="M6.5 14L10 8L13 7L17 10L15 13L12 11L9.5 13Q8 14 7 12L5.5 14L11 19Q12 20 13 19L18.5 14L17.5 12L15.5 15L12 12.5L10.5 14L13.5 16L12 17.5Z" fill="currentColor"/>',
  truppe:
    '<path d="M8.5 8A3.5 3.5 0 1 1 1.5 8A3.5 3.5 0 1 1 8.5 8ZM22.5 8A3.5 3.5 0 1 1 15.5 8A3.5 3.5 0 1 1 22.5 8ZM1.5 19V16Q1.5 12 5 12H6.5V19ZM17.5 12H19Q22.5 12 22.5 16V19H17.5Z" fill="currentColor"/><path d="M16 6A4 4 0 1 1 8 6A4 4 0 1 1 16 6ZM8 21V15Q8 11 12 11Q16 11 16 15V21Z" fill="currentColor"/>',
  treue:
    '<path d="M12 22C9.8 20 1.5 14.3 1.5 8Q1.5 2.5 6.8 2.5Q10 2.5 12 5.3Q14 2.5 17.2 2.5Q22.5 2.5 22.5 8C22.5 14.3 14.2 20 12 22Z" fill="currentColor"/>',
  kasse:
    '<path d="M2 5Q7 2 12 5V7Q7 10 2 7ZM2 10Q7 13 12 10V12.5H10V15Q5 15 2 13ZM2 16Q5 18 10 17V20Q5 21 2 19Z" fill="currentColor"/><path d="M14 13V9Q14 6 17.5 6Q21 6 21 9V13" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M13.5 12H21Q22.5 12 22.5 13.5V20.5Q22.5 22 21 22H13.5Q12 22 12 20.5V13.5Q12 12 13.5 12ZM16 15V19H18.5V15Z" fill="currentColor" fill-rule="evenodd"/>',
  huette:
    '<path d="M2 8Q12 1 22 8V11Q12 16 2 11ZM5 9Q12 12 19 9Q12 5 5 9Z" fill="currentColor" fill-rule="evenodd"/><path d="M7.75 16A1.75 1.75 0 1 1 4.25 16A1.75 1.75 0 1 1 7.75 16ZM13.75 17A1.75 1.75 0 1 1 10.25 17A1.75 1.75 0 1 1 13.75 17ZM19.75 16A1.75 1.75 0 1 1 16.25 16A1.75 1.75 0 1 1 19.75 16Z" fill="currentColor"/><path d="M3 21H21" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  transfer:
    '<path d="M3 5H20M16.5 2L20 5L16.5 8M21 19H4M7.5 16L4 19L7.5 22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12ZM11 9.5H13V14.5H11Z" fill="currentColor" fill-rule="evenodd"/>',
  ruhe:
    '<path d="M4 2.75H20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 22L2.5 15Q1.5 13 3.5 12.5Q4.5 12 5.5 13.5L7 15V8Q7 6 8.5 6Q10 6 10 8V12H11.5V7Q11.5 5.5 13 5.5Q14.5 5.5 14.5 7V12H16V8Q16 6.5 17.5 6.5Q19 6.5 19 8V13.5H20.5V11Q20.5 9.5 22 10Q22.5 10 22.5 11.5V16Q22.5 20 19 22Z" fill="currentColor"/>',
};

/** Medaille (SVG). `tier` = null → nicht aktiv (grau). */
export function HonourMedal({ id, tier, size = 64, dim }: { id: HonourId; tier: 0 | 1 | 2 | null; size?: number; /** Stufe nicht erreicht: blass in Stufenfarbe */ dim?: boolean }) {
  const uid = useId().replace(/:/g, '');
  const cls = tier == null ? 'off' : ['bronze', 'silber', 'gold'][tier];
  return (
    <svg className={`hm hm-${cls}${dim ? ' hm-dim' : ''}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="30" className="hm-ring" />
      <circle cx="32" cy="32" r="30" className="hm-shine" />
      <circle cx="32" cy="32" r="23.5" className="hm-disc" />
      <g transform="translate(17 17) scale(1.25)" className="hm-icon2" dangerouslySetInnerHTML={{ __html: uniqueSvgIds(ICONS[id], `hm${uid}-`) }} />
    </svg>
  );
}

/** Inhalt des Hover-Fensters: alle Stufen, aktive markiert, dazu Laufzeit und Fortschritt. */
export function HonourTipBody({ id, active, progress, year }: { id: HonourId; active?: ActiveHonour; progress?: string | null; year: number }) {
  const h = HONOUR_BY_ID[id];
  return (
    <div className="hm-tip">
      <div className="hm-tip-h"><b>{h.name}</b><span>{h.what}</span></div>
      {h.tiers.map((t, i) => (
        <div key={i} className={`hm-tip-tier t${i} ${active?.tier === i ? 'on' : ''}`}>
          <span className="hm-tip-dot" />
          <div><b>{TIER_NAME[i]}</b><span>{t.need}</span><em>{t.fx}</em></div>
        </div>
      ))}
      <div className="hm-tip-foot">
        {active ? `Aktiv: ${TIER_NAME[active.tier]} bis zum Saisonende ${active.until}${active.until <= year ? ' – letzte Saison' : ''}` : 'Nicht aktiv'}
        {progress ? <><br />{progress}</> : null}
        <br />Gilt 5 Jahre und verlängert sich, wenn die Hürde erneut geschafft wird.
      </div>
    </div>
  );
}

/** Medaille mit Hover-Fenster. */
export function HonourBadge({ id, active, progress, year, size = 64, label }: {
  id: HonourId; active?: ActiveHonour; progress?: string | null; year: number; size?: number; label?: boolean;
}) {
  const tip = useFloatTip(() => <HonourTipBody id={id} active={active} progress={progress} year={year} />, `${id}${active?.tier}`, 'hm-pop');
  const h = HONOUR_BY_ID[id];
  return (
    <span className={`hb ${active ? 'on' : 'off'} ${label ? 'hb-card' : ''}`} tabIndex={0} {...tip.handlers}
      aria-label={`${h.name}${active ? ` (${TIER_NAME[active.tier]})` : ' (nicht aktiv)'}`}>
      <HonourMedal id={id} tier={active ? active.tier : null} size={size} />
      {label && <span className="hb-name">{h.name}</span>}
      {label && <span className="hb-sub">{active ? `${TIER_NAME[active.tier]} · bis ${active.until}` : 'nicht aktiv'}</span>}
      {tip.layer}
    </span>
  );
}
