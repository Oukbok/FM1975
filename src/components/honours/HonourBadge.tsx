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
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M12 21V10M2 22H22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 13Q1 13 2 3Q12 2 12 13ZM12 10Q12 1 22 2Q23 11 12 10Z" fill="currentColor"/></g>',
  sprungbrett:
    '<g transform="translate(1 1) scale(0.9166666667)"><rect x="1" y="16" width="13" height="3" rx="1" fill="currentColor"/><rect x="3" y="19" width="3" height="4" rx="1" fill="currentColor"/><path d="M11 13L21 3M20.876132300214437 6.497807426510189L21 3L17.50219257348981 3.123867699785564" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 3H21V11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  jugendhoheit:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M4 1L8 5L12 1L16 5L20 1L18 8H6Z" fill="currentColor"/><g transform="translate(5 10) scale(.6)"><defs><mask id="cut23" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><path d="M12 7L16.2 10L14.6 15H9.4L7.8 10Z" fill="black"/><path d="M4 4L7 3L6 7L2 9ZM17 3L20 5L22 9L18 7ZM3 17L7 16L8 21L5 20ZM16 21L17 16L21 17L19 20Z" fill="black"/></mask></defs><g mask="url(#cut23)"><circle cx="12" cy="12" r="10" fill="currentColor"/></g></g></g>',
  spitzenklub:
    '<g transform="translate(1 1) scale(0.9166666667)"><rect x="2" y="16" width="6" height="6" rx="1" fill="currentColor"/><rect x="9" y="12" width="6" height="10" rx="1" fill="currentColor"/><rect x="16" y="18" width="6" height="4" rx="1" fill="currentColor"/><path d="M12 0.5L13.190265135892258 3.3617405863907317L16.27975432332819 3.609423525312737L13.925889445497686 5.625759413609268L14.645033635316128 8.640576474687263L12 7.025L9.354966364683872 8.640576474687263L10.074110554502314 5.625759413609269L7.720245676671809 3.609423525312737L10.809734864107742 3.3617405863907317Z" fill="currentColor"/></g>',
  europa:
    '<g transform="translate(1 1) scale(0.9166666667)"><circle cx="12" cy="12" r="3.5" fill="currentColor"/><circle cx="21" cy="12" r="1.5" fill="currentColor"/><circle cx="18.36396103067893" cy="18.36396103067893" r="1.5" fill="currentColor"/><circle cx="12" cy="21" r="1.5" fill="currentColor"/><circle cx="5.636038969321072" cy="18.36396103067893" r="1.5" fill="currentColor"/><circle cx="3" cy="12.000000000000002" r="1.5" fill="currentColor"/><circle cx="5.636038969321071" cy="5.636038969321072" r="1.5" fill="currentColor"/><circle cx="11.999999999999998" cy="3" r="1.5" fill="currentColor"/><circle cx="18.363961030678926" cy="5.636038969321071" r="1.5" fill="currentColor"/></g>',
  pokalschreck:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut24" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><path d="M13 3L7 13H11L9 20L18 9H13Z" fill="black"/></mask></defs><g mask="url(#cut24)"><path d="M6 4H2V7Q2 12 7 12M18 4H22V7Q22 12 17 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 2H18V9Q18 15 13 16V19H11V16Q6 15 6 9Z" fill="currentColor"/><rect x="7" y="20" width="10" height="2" rx="1" fill="currentColor"/></g></g>',
  festung:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut25" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><path d="M9 23V17Q9 12 12 12Q15 12 15 17V23Z" fill="black"/></mask></defs><g mask="url(#cut25)"><path d="M3 2H7V6H10V2H14V6H17V2H21V22H3Z" fill="currentColor"/></g></g>',
  spektakel:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M12 7L13.322516817658064 10.179711762656368L16.755282581475768 10.454915028125264L14.139877161664096 12.695288237343632L14.938926261462367 16.045084971874736L12 14.25L9.061073738537635 16.045084971874736L9.860122838335904 12.695288237343632L7.244717418524232 10.454915028125264L10.677483182341936 10.179711762656368Z" fill="currentColor"/><path d="M12 1V4M12 20V23M1 12H4M20 12H23M3 3L5 5M19 19L21 21M3 21L5 19M19 5L21 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  bollwerk:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut26" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><rect x="5" y="10" width="14" height="2" rx="1" fill="black"/><rect x="8" y="6" width="2" height="4" rx="1" fill="black"/><rect x="14" y="12" width="2" height="5" rx="1" fill="black"/></mask></defs><g mask="url(#cut26)"><path d="M3 2H21V10C21 16 17 20 12 22C7 20 3 16 3 10Z" fill="currentColor"/></g></g>',
  fairplay:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M1 8L4 5L9 8L7 13L4 15Z" fill="currentColor"/><path d="M23 8L20 5L15 8L17 13L20 15Z" fill="currentColor"/><path d="M7 9L11 6Q12 5 14 7L19 14L15 19Q13 21 11 19L5 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 10L11 11L13 9M9 16L12 19M12 14L16 17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  truppe:
    '<g transform="translate(1 1) scale(0.9166666667)"><circle cx="4" cy="6" r="2.5" fill="currentColor"/><circle cx="12" cy="5" r="3" fill="currentColor"/><circle cx="20" cy="6" r="2.5" fill="currentColor"/><path d="M1 17V13Q4 9 7 13L12 17L17 13Q20 9 23 13V17L17 21L12 19L7 21Z" fill="currentColor"/><path d="M5 14L18 20M19 14L6 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  treue:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M12 22L2.8 12.8C-2 7.8 3.8-.2 9.2 3.8L12 6L14.8 3.8C20.2-.2 26 7.8 21.2 12.8Z" fill="currentColor"/></g>',
  kasse:
    '<g transform="translate(1 1) scale(0.9166666667)"><ellipse cx="7" cy="4.5" rx="6" ry="1" fill="currentColor"/><ellipse cx="7" cy="8.5" rx="6" ry="1" fill="currentColor"/><ellipse cx="7" cy="12.5" rx="6" ry="1" fill="currentColor"/><ellipse cx="7" cy="16.5" rx="6" ry="1" fill="currentColor"/><ellipse cx="7" cy="20.5" rx="6" ry="1" fill="currentColor"/><path d="M16 13V10A3 3 0 0 1 22 10V13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="13" y="13" width="10" height="9" rx="1" fill="currentColor"/></g>',
  huette:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M1 8L12 2L23 8V11H1Z" fill="currentColor"/><circle cx="5" cy="15" r="2" fill="currentColor"/><circle cx="5" cy="21" r="2" fill="currentColor"/><circle cx="12" cy="15" r="2" fill="currentColor"/><circle cx="12" cy="21" r="2" fill="currentColor"/><circle cx="19" cy="15" r="2" fill="currentColor"/><circle cx="19" cy="21" r="2" fill="currentColor"/></g>',
  transfer:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M2 4L22 4M19.43908895894163 6.38573566008167L22 4L19.43908895894163 1.6142643399183307" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 20L2 20M4.560911041058373 17.61426433991833L2 20L4.5609110410583735 22.385735660081668" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/></g>',
  ruhe:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M3 3H21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 16L7 13H17Q21 13 20 16L13 22H4Z" fill="currentColor"/><path d="M6 11V8M11 11V8M16 11V8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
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
