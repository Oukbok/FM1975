// =============================================================================
// Symbole der Mannschafts-Anweisungen (Wunsch Pascal 12/2026, Mockup runde4/08):
// schlichte Linien über `currentColor`, das Bild ändert sich mit der Stufe (mehr Pfeile,
// höhere Linie, weiterer Fächer …). Zeichenfläche 64 × 64. Gebraucht auf der Taktik-Seite
// (Kacheln), im Fenster je Anweisung und in der Taktikerstellung.
// =============================================================================
import type { InstrKey } from './instructions';

/** Inhalt (ohne <svg>) des Symbols für Anweisung `key` auf Stufe `lv`. */
export function symbolSvg(key: InstrKey, lv: number): string {
  const o = 'stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round"';
  const faint = 'opacity=".28"';
  const frame = `<rect x="10" y="6" width="44" height="52" rx="3" ${o} stroke-width="1.6" ${faint}/><line x1="10" y1="32" x2="54" y2="32" ${o} stroke-width="1.6" ${faint}/><path d="M24 58v-7h16v7" ${o} stroke-width="1.6" ${faint}/><path d="M24 6v7h16V6" ${o} stroke-width="1.6" ${faint}/>`;
  const ah = (x: number, y: number, ang: number, s = 7) => { const a = ang * Math.PI / 180; return `<path d="M${x} ${y}L${x + s * Math.cos(a + .45)} ${y + s * Math.sin(a + .45)}L${x + s * Math.cos(a - .45)} ${y + s * Math.sin(a - .45)}Z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>`; };
  const arrow = (x1: number, y1: number, x2: number, y2: number, w = 2.6, dash = '', hs = 7) => { const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1), k = Math.max(0, L - hs * .6) / L; return `<line x1="${x1}" y1="${y1}" x2="${x1 + (x2 - x1) * k}" y2="${y1 + (y2 - y1) * k}" ${o} stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>` + ah(x2, y2, Math.atan2(y1 - y2, x1 - x2) * 180 / Math.PI, hs); };
  const pdot = (x: number, y: number, r = 3.2, fill = true) => `<circle cx="${x}" cy="${y}" r="${r}" ${fill ? 'fill="currentColor"' : `fill="none" stroke="currentColor" stroke-width="1.8"`}/>`;
  const ball = (x: number, y: number, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="currentColor" stroke-width="2"/><path d="M${x - r * .5} ${y - r * .2}l${r * .5} ${-r * .4}l${r * .5} ${r * .4}l${-r * .2} ${r * .55}h${-r * .6}z" fill="currentColor"/>`;
  let s = '';
  switch (key) {
    case 'style': { // Mentalität mit Ball
      s = frame;
      // Stufen: 0 Konter, 1 Defensiv, 2 Ausgewogen, 3 Offensiv, 4 Sehr offensiv (Wunsch Pascal 12.12.2026)
      if (lv === 0) { s += `<path d="M20 50 C 20 34, 44 38, 44 14" ${o} stroke-width="2.8"/>` + ah(44, 14, 90) + `<line x1="13" y1="44" x2="19" y2="40" ${o} stroke-width="1.8" ${faint}/><line x1="13" y1="36" x2="20" y2="33" ${o} stroke-width="1.8" ${faint}/>` + pdot(20, 52); break; }
      if (lv === 1) { s += `<line x1="16" y1="34" x2="48" y2="34" ${o} stroke-width="3"/>`; [22, 32, 42].forEach(x => { s += pdot(x, 50, 2.8) + arrow(x, 47, x, 39, 2.4, '', 6); }); break; }
      if (lv === 4) { // fast alle nach vorn: fünf lange Pfeile bis an den Strafraum, die Mittellinie bleibt leer zurück
        s += `<line x1="16" y1="40" x2="48" y2="40" ${o} stroke-width="1.6" stroke-dasharray="3 3" ${faint}/>`;
        [[15, 46, 22], [23.5, 49, 30], [32, 51, 36], [40.5, 49, 30], [49, 46, 22]].forEach(([x, y0, len]) => { s += arrow(x, y0, x, y0 - len, 2.4, '', 6.5) + pdot(x, y0 + 3.6, 2.4); });
        break; }
      const n = lv, len = [18, 28][lv - 2];
      const xs = n === 1 ? [32] : n === 2 ? [25, 39] : [20, 32, 44];
      xs.forEach((x, i) => { const y0 = 48 - (n === 3 && i === 1 ? 4 : 0); s += arrow(x, y0, x, y0 - len) + pdot(x, y0 + 4, 2.6); });
      break; }
    case 'effort': { // Tacho
      const ang = [-150, -120, -90, -60, -30][lv] * Math.PI / 180;
      s = `<path d="M10 44 A22 22 0 0 1 54 44" ${o} stroke-width="2" ${faint}/>`;
      for (let i = 0; i < 5; i++) { const a = (-180 + i * 45) * Math.PI / 180; const on = i <= lv; s += `<line x1="${32 + 22 * Math.cos(a)}" y1="${44 + 22 * Math.sin(a)}" x2="${32 + 15 * Math.cos(a)}" y2="${44 + 15 * Math.sin(a)}" ${o} stroke-width="${on ? 3 : 2}" ${on ? '' : faint}/>`; }
      const arcEnd = (-180 + lv * 45) * Math.PI / 180;
      s += `<path d="M10 44 A22 22 0 0 1 ${32 + 22 * Math.cos(arcEnd)} ${44 + 22 * Math.sin(arcEnd)}" ${o} stroke-width="3"/>`;
      s += `<line x1="32" y1="44" x2="${32 + 19 * Math.cos(ang)}" y2="${44 + 19 * Math.sin(ang)}" ${o} stroke-width="3"/>` + `<circle cx="32" cy="44" r="4" fill="currentColor"/>`;
      s += `<path d="M18 54h28" ${o} stroke-width="1.6" ${faint}/>`;
      break; }
    case 'buildup': { // Aufbau
      s = frame + pdot(32, 53, 3.4);
      if (lv === 0) { const pts: [number, number][] = [[32, 53], [19, 43], [35, 34], [22, 24], [36, 14]]; s += `<polyline points="${pts.map(p => p.join(',')).join(' ')}" ${o} stroke-width="2.2"/>`; pts.slice(1, 4).forEach(([x, y]) => { s += pdot(x, y, 3); }); s += ah(36, 14, Math.atan2(24 - 14, 22 - 36) * 180 / Math.PI, 6.5); }
      else if (lv === 1) { s += `<line x1="32" y1="53" x2="19" y2="43" ${o} stroke-width="2.2"/>` + pdot(19, 43, 3) + `<path d="M19 43 C 20 26, 30 18, 40 16" ${o} stroke-width="2.4" stroke-dasharray="4 3"/>` + ah(40, 16, Math.atan2(18 - 16, 30 - 40) * 180 / Math.PI, 6.5); }
      else { s += `<path d="M32 52 C 14 40, 16 20, 32 13" ${o} stroke-width="2.6" stroke-dasharray="5 3.5"/>` + ah(32, 13, Math.atan2(20 - 13, 16 - 32) * 180 / Math.PI, 7); }
      break; }
    case 'tempo': {
      for (let i = 0; i < 5; i++) { const y = 50 - i * 9; s += `<path d="M18 ${y + 7}L32 ${y - 3}L46 ${y + 7}" ${o} stroke-width="${i <= lv ? 3.2 : 2}" ${i <= lv ? '' : faint}/>`; }
      break; }
    case 'width': { // Breite: Korridore
      s = frame;
      const lanes = [10, 18.8, 27.6, 36.4, 45.2];
      lanes.slice(1).forEach(x => { s += `<line x1="${x}" y1="9" x2="${x}" y2="55" ${o} stroke-width="1" stroke-dasharray="2 3" ${faint}/>`; });
      const spread = [4, 9, 14, 18, 21][lv];
      // Wunsch Pascal 12.12.2026: „Mitte“ nur der mittlere Pfeil, „Eher Mitte“ nur die beiden schrägen.
      if (lv === 0) s += arrow(32, 46, 32, 16) + pdot(32, 48, 3);
      else s += arrow(32, 46, 32 - spread, 18) + arrow(32, 46, 32 + spread, 18) + pdot(32, 48, 3);
      break; }
    case 'cross': { // Flanken: Bahn in den Strafraum
      s = `<rect x="10" y="6" width="44" height="30" rx="2" ${o} stroke-width="1.6" ${faint}/><rect x="20" y="6" width="24" height="12" ${o} stroke-width="1.6" ${faint}/><path d="M27 6v-0M10 36h44" ${o} stroke-width="1.6" ${faint}/>`;
      s += pdot(50, 48, 3) + pdot(30, 14, 3.2, false);
      if (lv === 0) s += arrow(48, 45, 32, 17, 2.8) + `<line x1="47" y1="51" x2="33" y2="25" ${o} stroke-width="1.4" stroke-dasharray="1.5 3" ${faint}/>`;
      else if (lv === 1) s += `<path d="M48 45 C 50 30, 42 18, 34 16" ${o} stroke-width="2.8"/>` + ah(34, 16, Math.atan2(18 - 16, 42 - 34) * 180 / Math.PI) + `<path d="M47 50 C 44 38, 38 26, 33 20" ${o} stroke-width="1.4" stroke-dasharray="1.5 3" ${faint}/>`;
      else s += `<path d="M48 45 C 58 16, 44 4, 34 12" ${o} stroke-width="2.8"/>` + ah(34, 12, Math.atan2(4 - 12, 44 - 34) * 180 / Math.PI) + `<path d="M47 50 C 44 38, 38 26, 33 20" ${o} stroke-width="1.4" stroke-dasharray="1.5 3" ${faint}/>`;
      break; }
    case 'dstyle': { // Mentalität gegen den Ball: Schild + Richtung
      s = `<path d="M32 8 L50 14 V30 C50 43 41 51 32 56 C23 51 14 43 14 30 V14 Z" ${o} stroke-width="2.6"/>`;
      if (lv === 0) s += arrow(32, 20, 32, 44, 2.6) + `<line x1="22" y1="46" x2="42" y2="46" ${o} stroke-width="2.6"/>`;
      else if (lv === 1) s += `<line x1="22" y1="32" x2="42" y2="32" ${o} stroke-width="2.6"/>` + pdot(32, 32, 3.2);
      else s += arrow(32, 44, 32, 18, 2.6) + `<line x1="22" y1="46" x2="42" y2="46" ${o} stroke-width="1.8" ${faint}/>`;
      break; }
    case 'marking': {
      s = frame;
      if (lv === 0) ([[20, 18], [44, 18], [32, 30], [20, 42], [44, 42]] as const).forEach(([x, y]) => { s += pdot(x, y, 3.4, false) + pdot(x + 2, y + 8, 3.2) + `<line x1="${x + .7}" y1="${y + 3.6}" x2="${x + 1.4}" y2="${y + 4.8}" ${o} stroke-width="1.8"/>`; });
      else { ([[13, 10], [33, 10], [13, 33], [33, 33]] as const).forEach(([x, y]) => { s += `<rect x="${x}" y="${y}" width="18" height="20" rx="1.5" ${o} stroke-width="1.8" stroke-dasharray="3 2.5"/>`; s += pdot(x + 9, y + 11, 3.4); }); }
      break; }
    case 'pressing': {
      s = frame;
      const y = [50, 43, 35, 27, 20][lv];
      if (lv) s += `<rect x="11" y="7" width="42" height="${y - 7}" fill="currentColor" opacity=".10"/>`;
      s += `<line x1="11" y1="${y}" x2="53" y2="${y}" ${o} stroke-width="2.4" stroke-dasharray="5 3"/>`;
      [19, 32, 45].forEach(x => { s += pdot(x, y, 3.4); if (lv > 0) s += arrow(x, y - 5, x, y - 14, 2.2, '', 5.5); });
      break; }
    case 'line': {
      s = frame;
      const y = [52, 46, 40, 34, 28][lv];
      s += `<rect x="11" y="${y}" width="42" height="${57 - y}" fill="currentColor" opacity=".10"/>`;
      s += `<path d="M11 ${y}H53" ${o} stroke-width="2.6" stroke-dasharray="6 3"/>`;
      [17, 27, 37, 47].forEach(x => { s += pdot(x, y, 3.4); });
      break; }
    case 'hard': {
      const gap = [10, 7, 4, 1.5, 0][lv];
      s = `<circle cx="${22 - gap}" cy="34" r="11" ${o} stroke-width="2.6"/><circle cx="${42 + gap}" cy="34" r="11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-dasharray="4 3"/>`;
      const rays = [0, 1, 2, 3, 4][lv];
      const angs = [[-90], [-120, -60], [-130, -90, -50], [-140, -105, -75, -40], [-150, -115, -90, -65, -30]][Math.max(0, rays - 1)] || [];
      if (rays > 0) angs.forEach(a => { const r = a * Math.PI / 180; s += `<line x1="${32 + 15 * Math.cos(r)}" y1="${34 + 15 * Math.sin(r)}" x2="${32 + 23 * Math.cos(r)}" y2="${34 + 23 * Math.sin(r)}" ${o} stroke-width="2.4"/>`; s += `<line x1="${32 + 15 * Math.cos(-r)}" y1="${34 + 15 * Math.sin(-r) }" x2="${32 + 22 * Math.cos(-r)}" y2="${34 + 22 * Math.sin(-r)}" ${o} stroke-width="2.4"/>`; });
      break; }
    case 'trap': {
      s = frame;
      if (lv) { s += `<path d="M11 30H53" ${o} stroke-width="2.4" stroke-dasharray="6 3"/>`; [17, 27, 37, 47].forEach(x => { s += pdot(x, 30, 3.4); }); s += pdot(32, 44, 3.6, false) + `<line x1="32" y1="39" x2="32" y2="35" ${o} stroke-width="1.6" ${faint}/>`; }
      else { s += `<path d="M11 40H53" ${o} stroke-width="2.4" stroke-dasharray="6 3"/>`; [17, 27, 37, 47].forEach(x => { s += pdot(x, 40, 3.4); }); s += pdot(32, 30, 3.6, false); }
      s += `<path d="M46 22V9" ${o} stroke-width="2"/><path d="M46 9h7l-2 3 2 3h-7" fill="${lv ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`;
      if (!lv) s += `<path d="M42 21l12-12" ${o} stroke-width="2"/>`;
      break; }
    case 'cpress': {
      if (lv === 1) { s = ball(32, 32, 5.5) + `<circle cx="32" cy="32" r="13" ${o} stroke-width="1.8" stroke-dasharray="3 3"/>`; [-90, 30, 150].forEach(d => { const r = d * Math.PI / 180; s += pdot(32 + 26 * Math.cos(r), 32 + 26 * Math.sin(r), 3.4) + arrow(32 + 22 * Math.cos(r), 32 + 22 * Math.sin(r), 32 + 15 * Math.cos(r), 32 + 15 * Math.sin(r), 2.4, '', 6); }); }
      else { s = ball(32, 12, 4) + `<line x1="12" y1="48" x2="52" y2="48" ${o} stroke-width="2.4" stroke-dasharray="5 3"/>`; ([[18, 26], [32, 22], [46, 26]] as const).forEach(([x, y]) => { s += pdot(x, y, 3); s += arrow(x, y + 5, x, 42, 2.2); }); }
      break; }
  }
  return s;
}

/**
 * Farbe der Stufe `i` von `n` (Wunsch Pascal 12.12.2026, Mockup D): ganz links Hellblau, ganz rechts
 * Lila, dazwischen gleichmäßig verteilt. Töne über `--tsym-from`/`--tsym-to` (hell 31-dossier.css,
 * Nachtholz 35-dark.css).
 */
export function stepColor(i: number, n: number): string {
  const pct = n < 2 ? 0 : Math.round((Math.max(0, Math.min(i, n - 1)) / (n - 1)) * 100);
  return `color-mix(in oklch, var(--tsym-to) ${pct}%, var(--tsym-from))`;
}

/** Feld/Hilfslinien (blasse Teile) grau statt in der Stufenfarbe. */
const greyFrame = (svg: string) => svg.replace(/<[^>]*opacity="\.28"[^>]*>/g, (m) => m.replace(/currentColor/g, 'var(--tsym-frame)').replace(' opacity=".28"', ''));

/**
 * Symbol als SVG; Farbe über `color` des Elternelements. Mit `tone` (Stufe i von n) färbt es sich
 * nach der Stufe (Hellblau → Lila), Feld und Hilfslinien bleiben grau.
 */
export function TacticSymbol({ k, lv, size = 96, className = '', tone }: { k: InstrKey; lv: number; size?: number; className?: string; tone?: number }) {
  const svg = symbolSvg(k, lv);
  return <svg className={`tsym ${className}`} viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" style={tone != null ? { color: stepColor(lv, tone) } : undefined} dangerouslySetInnerHTML={{ __html: tone != null ? greyFrame(svg) : svg }} />;
}
