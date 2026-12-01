// =============================================================================
// Ladekreis vor Hover-Erklärungen (Wunsch Pascal 12/2026, Vorbild Strategiespiele
// wie Crusader Kings): Ruht die Maus 0,5 s über einer Fläche mit Erklärung, startet
// neben dem Zeiger ein kleiner Kreis, der sich in 1 s füllt – danach öffnet sich
// die Erklärung (zusammen 1,5 s). Jede echte Bewegung (ab 4 px) bricht ab und
// startet neu. Genutzt von ui/RestTip.tsx und ui/InfoTip.tsx (Hover; Klick/Fokus
// öffnen weiter sofort). Ein Kreis zugleich, als festes Element in document.body.
// CSS `.hover-ring` in styles/28-icons.css, Tokens `--hover-ring-*` in 00-base.css.
// =============================================================================

/** Ruhezeit bis der Kreis startet. */
export const RING_DELAY_MS = 500;
/** Dauer, bis der Kreis voll ist und die Erklärung öffnet. */
export const RING_FILL_MS = 1000;
/** Bewegung unter dieser Strecke zählt als Ruhe (Zittern der Hand). */
const JITTER = 4;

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

/** Ruhe beginnt (Eintritt oder Bewegung). `done` öffnet die Erklärung. Kleine Bewegungen ignorieren. */
export function restAt(who: object, x: number, y: number, done: () => void): void {
  if (owner === who && at && Math.hypot(x - at.x, y - at.y) < JITTER) return;
  cancelRest();
  owner = who;
  at = { x, y };
  t1 = window.setTimeout(() => {
    const r = ringEl();
    r.style.left = `${x + 14}px`;
    r.style.top = `${y + 14}px`;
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

/** Hat sich die Maus seit dem Ruhepunkt merklich bewegt? */
export function movedFrom(who: object, x: number, y: number): boolean {
  return owner !== who || !at || Math.hypot(x - at.x, y - at.y) >= JITTER;
}
