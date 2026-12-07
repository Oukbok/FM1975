// Prüft, ob ein freigestellter Kopf (PlayerAvatar .pa-photo) oben/seitlich von einem Eltern-Element
// mit overflow ≠ visible abgeschnitten wird (Regel Pascal: Profilbilder nie abschneiden).
// Die Bilder haben oben ≈ 15 % leeren Rand; gezählt wird ab 8 % (Haare können höher reichen).
//   import { faceClips } from './face-clip-probe.mjs'; const bad = await faceClips(page, '.mrs');
export async function faceClips(page, root = 'body') {
  return page.evaluate((sel) => {
    const out = [];
    for (const box of document.querySelectorAll(`${sel} .pa-photo.loaded:not(.own)`)) {
      const img = box.querySelector('img'); if (!img) continue;
      const r = img.getBoundingClientRect();
      if (r.width < 40) continue; // Listen-Miniaturen sind bewusst Ausschnitte
      const hair = r.top + r.height * 0.08;
      for (let el = box.parentElement; el && el !== document.body; el = el.parentElement) {
        const cs = getComputedStyle(el);
        if (cs.overflowY === 'visible' && cs.overflowX === 'visible' && cs.clipPath === 'none') continue;
        const c = el.getBoundingClientRect();
        // Scroll-Bereiche: abgeschnitten nur, wenn der Kopf ganz oben sitzt
        if (hair < c.top - 0.5 && el.scrollTop === 0) {
          out.push(`${box.closest('[class]')?.parentElement?.className || '?'}: Kopf ${Math.round(c.top - hair)} px über ${el.className || el.tagName}`);
          break;
        }
      }
    }
    return out;
  }, root);
}
