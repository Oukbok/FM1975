// =============================================================================
// SPRACHSCHICHT – Übersetzung der Oberfläche im DOM
// =============================================================================
// Ein MutationObserver übersetzt jeden Text, den React (oder sonst wer) ins DOM
// schreibt, über das Wörterbuch (engine.ts). Vorteil: die rund 1.600 Quelldateien
// bleiben unverändert und jede Sprache ist reine Datenarbeit.
// • Den deutschen Ursprung jedes Textknotens/Attributs merken wir uns (WeakMap);
//   so lässt sich jederzeit neu übersetzen oder auf Deutsch zurückschalten.
// • Ein Element, das nur aus Textknoten besteht (React zerlegt `{n} Spieler` in zwei
//   Knoten), wird als Ganzes übersetzt: Ergebnis im ersten Knoten, die übrigen leer.
// • Ausgelassen: alles unter `translate="no"` oder `[data-i18n="off"]` (Namen,
//   Eingaben des Spielers), <script>/<style>/<textarea>, editierbare Bereiche.
// • Eigene Schreibvorgänge erzeugen Mutationen; die verwerfen wir per takeRecords().
// =============================================================================
import { lookupLines, lookupText } from './index';
import { AMBIGUOUS } from './ambiguous';

const ATTRS = ['title', 'placeholder', 'aria-label', 'alt', 'data-tip'];
const SKIP_SEL = '[translate="no"],[data-i18n="off"],script,style,textarea,[contenteditable="true"]';

const origText = new WeakMap<Text, string>();
const origAttr = new WeakMap<Element, Map<string, string>>();
let observer: MutationObserver | null = null;

const skipped = (el: Element | null) => !!el && !!el.closest(SKIP_SEL);

/** Doppeldeutige Wörter (Abschluss = Fähigkeit oder Saisonende): `data-tx="attr"` an einem
 *  Vorfahren wählt zuerst den Eintrag „Wort@attr“ im Wörterbuch. */
const ctxOf = (el: Element | null) => (el ? el.closest('[data-tx]')?.getAttribute('data-tx') ?? null : null);

function tr(src: string, ctx?: string | null): string | null {
  const k = src.trim();
  if (ctx) {
    const hit = lookupText(`${k}@${ctx}`);
    if (hit != null) return src.replace(k, hit);
  }
  if (AMBIGUOUS.has(k)) return null;
  return src.includes('\n') ? lookupLines(src) : lookupText(src);
}

function srcOf(t: Text): string {
  let s = origText.get(t);
  if (s === undefined) { s = t.nodeValue ?? ''; origText.set(t, s); }
  return s;
}

function setText(t: Text, v: string) {
  if (t.nodeValue !== v) t.nodeValue = v;
}

function doElementTexts(p: Element) {
  const kids = p.childNodes;
  const ctx = ctxOf(p);
  let allText = kids.length > 1;
  for (let i = 0; allText && i < kids.length; i++) if (kids[i].nodeType !== 3) allText = false;
  if (allText) {
    const texts = Array.from(kids) as Text[];
    const srcs = texts.map(srcOf);
    const joined = srcs.join('');
    const out = tr(joined, ctx);
    if (out != null) {
      setText(texts[0], out);
      for (let i = 1; i < texts.length; i++) setText(texts[i], '');
      return;
    }
    texts.forEach((t, i) => setText(t, tr(srcs[i], ctx) ?? srcs[i]));
    return;
  }
  for (let i = 0; i < kids.length; i++) {
    const k = kids[i];
    if (k.nodeType === 3) { const s = srcOf(k as Text); setText(k as Text, tr(s, ctx) ?? s); }
  }
}

function doAttrs(el: Element) {
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (v == null || !v.trim()) continue;
    let m = origAttr.get(el);
    let src = m?.get(a);
    if (src === undefined) {
      src = v;
      // titleTips verschiebt ein bereits übersetztes `title` nach `data-tip`: Ursprung mitnehmen.
      if (a === 'data-tip' && m?.has('title')) src = m.get('title')!;
      if (!m) { m = new Map(); origAttr.set(el, m); }
      m.set(a, src);
    }
    const out = tr(src) ?? src;
    if (v !== out) el.setAttribute(a, out);
  }
}

/** Übersetzt einen ganzen Teilbaum. */
function walk(root: Node) {
  if (root.nodeType === 3) {
    const p = (root as Text).parentElement;
    if (p && !skipped(p)) doElementTexts(p);
    return;
  }
  if (root.nodeType !== 1) return;
  const el = root as Element;
  if (skipped(el)) return;
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT, {
    acceptNode: (n) => ((n as Element).matches(SKIP_SEL) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  let n: Node | null = el;
  while (n) {
    const e = n as Element;
    doAttrs(e);
    if (e.firstChild) doElementTexts(e);
    n = tw.nextNode();
  }
}

function onMutations(records: MutationRecord[]) {
  const parents = new Set<Element>();
  const roots: Node[] = [];
  for (const r of records) {
    if (r.type === 'characterData') {
      const t = r.target as Text;
      origText.set(t, t.nodeValue ?? ''); // fremder Schreibvorgang = neuer Ursprung
      if (t.parentElement) parents.add(t.parentElement);
    } else if (r.type === 'childList') {
      r.addedNodes.forEach((n) => {
        if (n.nodeType === 3) { if (!origText.has(n as Text)) origText.set(n as Text, n.nodeValue ?? ''); if (n.parentElement) parents.add(n.parentElement); }
        else roots.push(n);
      });
      if (r.removedNodes.length && r.target.nodeType === 1) parents.add(r.target as Element);
    } else if (r.type === 'attributes') {
      const el = r.target as Element;
      const a = r.attributeName!;
      const m = origAttr.get(el);
      if (m) m.delete(a);
      parents.add(el);
      const v = el.getAttribute(a);
      if (v != null && v.trim()) { doAttrsOne(el, a, v); }
    }
  }
  for (const n of roots) if (n.isConnected) walk(n);
  for (const p of parents) if (p.isConnected && !skipped(p)) doElementTexts(p);
  observer?.takeRecords();
}

function doAttrsOne(el: Element, a: string, v: string) {
  if (skipped(el)) return;
  let m = origAttr.get(el);
  if (!m) { m = new Map(); origAttr.set(el, m); }
  let src = v;
  if (a === 'data-tip' && m.has('title')) src = m.get('title')!;
  m.set(a, src);
  const out = tr(src) ?? src;
  if (out !== v) el.setAttribute(a, out);
}

export function installDomTranslation(): void {
  if (typeof document === 'undefined' || observer) return;
  observer = new MutationObserver(onMutations);
  observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  if (document.body) walk(document.body);
  observer.takeRecords();
}

export function uninstallDomTranslation(): void {
  observer?.disconnect();
  observer = null;
}

/** Nach einem Sprachwechsel alles neu setzen (bei Deutsch: Ursprung zurück). */
export function refreshDom(): void {
  if (typeof document === 'undefined' || !document.body) return;
  const active = !!observer;
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let n: Node | null = tw.currentNode;
  while (n) {
    if (n.nodeType === 3) {
      const s = origText.get(n as Text);
      if (s !== undefined && !active) setText(n as Text, s);
    } else {
      const m = origAttr.get(n as Element);
      if (m && !active) for (const [a, s] of m) if ((n as Element).hasAttribute(a)) (n as Element).setAttribute(a, s);
    }
    n = tw.nextNode();
  }
  if (active) walk(document.body);
  observer?.takeRecords();
}
