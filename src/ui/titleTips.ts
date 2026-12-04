// =============================================================================
// Einheitliche Hover-Erklärung für alle title-Attribute (Wunsch Pascal 12/2026:
// alle Hover laden mit dem Ladekreis). Statt des Browser-Tooltips übernimmt ein
// einziger Hörer am Dokument jedes Element mit `title` (oder `data-tip`): Kommt
// die Maus darauf, läuft der Ladekreis (ui/hoverRing.ts), danach erscheint der
// Text im Stil der i-Hilfen und bleibt, bis die Maus das Element verlässt.
// Bewegung innerhalb des Elements bricht nicht ab. Das `title` wird beim ersten
// Überfahren nach `data-tip` verschoben (sonst zeigt der Browser seinen eigenen
// Tooltip zusätzlich); fehlt dem Element ein zugänglicher Name, wird der Text
// als `aria-label` gesetzt. Komponenten mit eigener Erklärung (RestTip, InfoTip,
// Zustands-Symbole) beanspruchen das Ereignis vorher (`claimHover`) und gehen vor.
// Aufruf einmal in App.tsx (`installTitleTips()`), CSS `.title-pop` in 28-icons.css.
// =============================================================================
import { cancelRest, claimHover, restAt } from './hoverRing';
import { placeNear, uiScale } from './floating';

const MAX_W = 280;
let cur: Element | null = null;
let pop: HTMLDivElement | null = null;
let installed = false;

/** Text des Elements; verschiebt ein `title` nach `data-tip`. */
function tipText(el: Element): string {
  const t = el.getAttribute('title');
  if (t != null) {
    el.removeAttribute('title');
    if (t.trim()) {
      el.setAttribute('data-tip', t);
      if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby') && !(el.textContent ?? '').trim()) el.setAttribute('aria-label', t);
    }
  }
  return (el.getAttribute('data-tip') ?? '').trim();
}

function hidePop() {
  if (pop) { pop.remove(); pop = null; }
}

function hide() {
  if (cur) cancelRest(cur);
  cur = null;
  hidePop();
}

function show(el: Element, text: string) {
  if (cur !== el || !el.isConnected) return;
  hidePop();
  const s = uiScale();
  const d = document.createElement('div');
  d.className = 'itip-pop title-pop';
  d.setAttribute('role', 'tooltip');
  d.textContent = text;
  d.style.maxWidth = `${MAX_W}px`;
  d.style.left = '-9999px';
  d.style.top = '-9999px';
  d.style.transform = `scale(${s})`;
  d.style.transformOrigin = 'top left';
  document.body.appendChild(d);
  const { left, top } = placeNear(el.getBoundingClientRect(), d.offsetWidth * s, d.offsetHeight * s, 8);
  d.style.left = `${left}px`;
  d.style.top = `${top}px`;
  pop = d;
}

function onMove(e: MouseEvent) {
  const target = e.target instanceof Element ? e.target : null;
  const el = target?.closest('[title], [data-tip]') ?? null;
  const text = el ? tipText(el) : '';
  // Eine Komponente mit eigener Erklärung hat das Ereignis schon: deren Erklärung geht vor.
  if (!claimHover(e) || !el || !text || e.buttons) { if (cur) hide(); return; }
  if (el !== cur) { hide(); cur = el; } else if (pop) return;
  restAt(el, e.clientX, e.clientY, () => show(el, text));
}

function onOut(e: MouseEvent) {
  if (!cur) return;
  const to = e.relatedTarget as Node | null;
  if (!to || !cur.contains(to)) hide();
}

/** Einmal beim Start aufrufen. */
export function installTitleTips(): void {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  document.addEventListener('mouseover', onMove);
  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseout', onOut);
  document.addEventListener('mousedown', hide, true);
  document.addEventListener('wheel', hide, { capture: true, passive: true });
  window.addEventListener('scroll', hide, true);
  window.addEventListener('blur', hide);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
}
