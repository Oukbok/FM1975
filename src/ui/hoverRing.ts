// =============================================================================
// Ladekreis vor Hover-Erklärungen (Wunsch Pascal 12/2026, Vorbild Strategiespiele
// wie Crusader Kings): Kommt die Maus auf eine Fläche mit Erklärung, startet nach
// 0,5 s neben dem Zeiger ein kleiner Kreis, der sich in 0,7 s füllt (Wunsch Pascal 7.12.2026, vorher 1 s) – danach öffnet
// sich die Erklärung (zusammen 1,2 s) und bleibt, bis die Maus die Fläche verlässt.
// Bewegung innerhalb der Fläche bricht nicht ab, der Kreis folgt dem Zeiger.
// Gilt für Hover-Einblendungen: ui/RestTip.tsx, ui/titleTips.ts
// (alle title-Attribute), Merkmale, Zustands-Symbole, Spieler-Infokarten.
// Ausnahme: i-Symbole (ui/InfoTip.tsx) öffnen sofort ohne Kreis (Regel Pascal 6.12.2026).
// Ein Kreis zugleich, als festes Element in document.body.
// CSS `.hover-ring` in styles/28-icons.css, Tokens `--hover-ring-*` in 00-base.css.
// =============================================================================

/** Wartezeit bis der Kreis startet. */
export const RING_DELAY_MS = 500;
/** Dauer, bis der Kreis voll ist und die Erklärung öffnet. */
export const RING_FILL_MS = 700;

let el: HTMLDivElement | null = null;
let t1: number | undefined;
let t2: number | undefined;
let owner: object | null = null;
let at: { x: number; y: number } | null = null;

function ringEl(): HTMLDivElement {
  if (el && el.isConnected) return el;
  el = document.createElement('div');
  el.className = 'hover-ring';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<svg viewBox="0 0 20 20"><circle class="hr-track" cx="10" cy="10" r="7.5"/><circle class="hr-fill" cx="10" cy="10" r="7.5"/></svg>';
  document.body.appendChild(el);
  return el;
}

function hideRing() {
  if (el) el.classList.remove('on');
}

/** Maus ist über einer Fläche mit Erklärung (Eintritt oder Bewegung). Hat `who` den Kreis schon,
 *  läuft er weiter und folgt nur dem Zeiger (Wunsch Pascal 12/2026: im Bereich bleiben reicht, die Maus
 *  muss nicht stillhalten). `done` öffnet die Erklärung. */
export function restAt(who: object, x: number, y: number, done: () => void): void {
  if (owner === who) {
    at = { x, y };
    if (el && el.classList.contains('on')) { el.style.left = `${x + 14}px`; el.style.top = `${y + 14}px`; }
    return;
  }
  cancelRest();
  owner = who;
  at = { x, y };
  t1 = window.setTimeout(() => {
    const r = ringEl();
    const p = at ?? { x, y };
    r.style.left = `${p.x + 14}px`;
    r.style.top = `${p.y + 14}px`;
    r.style.setProperty('--hr-ms', `${RING_FILL_MS}ms`);
    r.classList.remove('on');
    void r.offsetWidth; // Animation neu starten
    r.classList.add('on');
    t2 = window.setTimeout(() => { hideRing(); owner = null; at = null; done(); }, RING_FILL_MS);
  }, RING_DELAY_MS);
}

/** Abbrechen (Verlassen, Klick, echte Bewegung). Nur der Besitzer bricht ab, wenn `who` angegeben. */
export function cancelRest(who?: object): void {
  if (who && owner !== who) return;
  window.clearTimeout(t1);
  window.clearTimeout(t2);
  hideRing();
  owner = null;
  at = null;
}


const CLAIM = '__hoverTipClaimed';
/** Verschachtelte Erklärungen: das innerste Element gewinnt. Gibt false zurück, wenn ein inneres
 *  Element dasselbe Maus-Ereignis schon beansprucht hat. */
export function claimHover(ev: Event): boolean {
  const e = ev as Event & { [CLAIM]?: boolean };
  if (e[CLAIM]) return false;
  e[CLAIM] = true;
  return true;
}
