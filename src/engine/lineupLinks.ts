// =============================================================================
// NACHBARN IN EINER AUFSTELLUNG (Wunsch Pascal: Verbindungen zu den Spielern in
// der Nähe, auf den Außenbahnen zu den Partnern der eigenen Seite)
// -----------------------------------------------------------------------------
// Reine Geometrie, unabhängig von der Formation – funktioniert mit jeder Lage
// der Slots, auch mit frei verschobenen (`Tactics.slotLayout`).
//
// Eingabe: Lagen in Formations-Koordinaten (data/formations.ts):
//   x = 0 links … 100 rechts, y = 8 vorne (Angriff) … 92 hinten (eigenes Tor).
// Gerechnet wird in Metern eines Felds 68 × 105 (Breite : Länge), nicht in rohen
// Prozent – sonst wären Nachbarn in der Breite scheinbar weiter weg als in der Tiefe.
//
// Regeln:
//  1. Gelockerter Gabriel-Graph: zwei Spieler sind Nachbarn, wenn kein Dritter im
//     Kreis um ihren Mittelpunkt steht. Der Kreis hat nur 80 % des halben Abstands
//     als Radius (`GABRIEL_RELAX`) – so bleiben auch Verbindungen, die ein Dritter
//     knapp streift (z. B. beide Innenverteidiger zum Sechser).
//  2. Höchstdistanz 42 % der Feldlänge (`MAX_LINK`, im Mockup 300 von 714 px):
//     Torwart und Sturm sind nie verbunden.
//  3. Außenbahn: Wer weit außen steht (mehr als 25 % der Breite neben der Mitte),
//     ist immer mit dem nächsten Vorder- und dem nächsten Hintermann derselben
//     Seite verbunden (dieser steht mehr als 12 % neben der Mitte) – das Pärchen
//     Außenverteidiger/Flügel. Solche Verbindungen tragen `wide: true`.
//  4. Der Torwart wird wie jeder andere behandelt (Regel 1 + 2): Er hängt an den
//     Innenverteidigern bzw. am Libero.
//  5. Sicherheitsnetz für ausgefallene Lagen: Wer danach weniger als zwei Nachbarn
//     hat, bekommt die nächsten Mitspieler dazu (ohne Höchstdistanz, Torwart ↔
//     Angriff ausgenommen); wer mehr als sechs hat, verliert die weitesten.
//
// Oberfläche: `lineupLinks(spots)` für die Linien, `neighborsOf(links, id)` für den
// angeklickten Spieler. Die Harmonie je Verbindung liefert game/harmonyGame.ts.
// =============================================================================

/** Lage eines Spielers: `id` frei wählbar (Slot- oder Spieler-ID), Koordinaten in Formations-Prozent. */
export interface LineupSpot { id: string; x: number; y: number }
/** Verbindung zweier Nachbarn; `a`/`b` in der Reihenfolge der Eingabe. */
export interface LineupLink {
  a: string;
  b: string;
  /** Abstand in Metern (Feld 68 × 105). */
  dist: number;
  /** Seitenpartner auf der Außenbahn (Regel 3). */
  wide?: true;
}

/** Feldmaße in Metern (Breite : Länge). */
export const PITCH_W = 68;
export const PITCH_L = 105;
/** Radius des freien Kreises als Anteil des halben Abstands (1 = strenger Gabriel-Graph). */
export const GABRIEL_RELAX = 0.8;
/** Höchstdistanz einer Verbindung: 42 % der Feldlänge. */
export const MAX_LINK = 0.42 * PITCH_L;
/** Ab hier (Prozent der Breite neben der Mitte) steht ein Spieler „weit außen“ … */
export const WIDE_FROM = 25;
/** … und ab hier gilt ein Mitspieler als Partner derselben Seite. */
export const SIDE_FROM = 12;
/** Vorder-/Hintermann: mindestens so viel Prozent der Länge versetzt. */
const AHEAD_MIN = 4;
const MIN_LINKS = 2;
const MAX_LINKS = 6;

interface P { id: string; x: number; y: number; mx: number; my: number; gk: boolean }

/**
 * Nachbar-Verbindungen einer Aufstellung.
 * @param spots Lagen der Spieler auf dem Platz (üblich 11, weniger nach Platzverweis).
 * @param keeperId ID des Torwarts; fehlt sie, gilt der hinterste Spieler nahe der Mitte als Torwart.
 * @returns jede Verbindung genau einmal, stabil sortiert nach der Reihenfolge der Eingabe.
 */
export function lineupLinks(spots: readonly LineupSpot[], keeperId?: string): LineupLink[] {
  const n = spots.length;
  if (n < 2) return [];
  let gkIdx = keeperId != null ? spots.findIndex((s) => s.id === keeperId) : -1;
  if (gkIdx < 0 && keeperId == null) {
    let best = -1;
    spots.forEach((s, i) => { if (s.y >= 84 && Math.abs(s.x - 50) <= 15 && (best < 0 || s.y > spots[best].y)) best = i; });
    gkIdx = best;
  }
  const ps: P[] = spots.map((s, i) => ({ id: s.id, x: s.x, y: s.y, mx: s.x / 100 * PITCH_W, my: s.y / 100 * PITCH_L, gk: i === gkIdx }));
  const d = (i: number, j: number) => Math.hypot(ps[i].mx - ps[j].mx, ps[i].my - ps[j].my);
  const key = (i: number, j: number) => (i < j ? i * n + j : j * n + i);
  const set = new Map<number, boolean>(); // Schlüssel → wide

  // Regeln 1 + 2
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const dist = d(i, j);
    if (dist > MAX_LINK || dist <= 0) continue;
    const cx = (ps[i].mx + ps[j].mx) / 2, cy = (ps[i].my + ps[j].my) / 2, r = dist / 2 * GABRIEL_RELAX;
    let free = true;
    for (let k = 0; k < n && free; k++) {
      if (k === i || k === j) continue;
      if (Math.hypot(ps[k].mx - cx, ps[k].my - cy) < r) free = false;
    }
    if (free) set.set(key(i, j), false);
  }

  // Regel 3: Außenbahn
  for (let i = 0; i < n; i++) {
    const a = ps[i];
    if (a.gk || Math.abs(a.x - 50) <= WIDE_FROM) continue;
    const side = Math.sign(a.x - 50);
    let front = -1, back = -1;
    for (let j = 0; j < n; j++) {
      const b = ps[j];
      if (j === i || b.gk || Math.sign(b.x - 50) !== side || Math.abs(b.x - 50) <= SIDE_FROM) continue;
      if (b.y <= a.y - AHEAD_MIN) { if (front < 0 || d(i, j) < d(i, front)) front = j; }
      else if (b.y >= a.y + AHEAD_MIN) { if (back < 0 || d(i, j) < d(i, back)) back = j; }
    }
    if (front >= 0) set.set(key(i, front), true);
    if (back >= 0) set.set(key(i, back), true);
  }

  // Regel 5: Sicherheitsnetz
  const count = (i: number) => { let c = 0; for (const k of set.keys()) if (Math.floor(k / n) === i || k % n === i) c++; return c; };
  for (let i = 0; i < n; i++) {
    if (count(i) >= MIN_LINKS) continue;
    const order = ps.map((_, j) => j).filter((j) => j !== i && !set.has(key(i, j)) && !(ps[i].gk && ps[j].y < 60) && !(ps[j].gk && ps[i].y < 60)).sort((x, y) => d(i, x) - d(i, y) || x - y);
    while (count(i) < MIN_LINKS && order.length) set.set(key(i, order.shift()!), false);
  }
  for (let i = 0; i < n; i++) {
    while (count(i) > MAX_LINKS) {
      // die weiteste Verbindung lösen, die kein Seitenpartner ist und dem anderen mindestens zwei lässt
      let worst = -1, wd = -1;
      for (const [k, wide] of set) {
        const x = Math.floor(k / n), y = k % n;
        if (x !== i && y !== i) continue;
        const o = x === i ? y : x;
        if (wide || count(o) <= MIN_LINKS) continue;
        const dist = d(i, o);
        if (dist > wd) { wd = dist; worst = k; }
      }
      if (worst < 0) break;
      set.delete(worst);
    }
  }

  return [...set.entries()].sort((x, y) => x[0] - y[0]).map(([k, wide]) => {
    const i = Math.floor(k / n), j = k % n;
    const link: LineupLink = { a: ps[i].id, b: ps[j].id, dist: Math.round(d(i, j) * 10) / 10 };
    if (wide) link.wide = true;
    return link;
  });
}

/** IDs der Nachbarn eines Spielers (für den angeklickten Spieler auf der Taktik-Seite). */
export function neighborsOf(links: readonly LineupLink[], id: string): string[] {
  const out: string[] = [];
  for (const l of links) { if (l.a === id) out.push(l.b); else if (l.b === id) out.push(l.a); }
  return out;
}

/** Schlüssel einer Verbindung unabhängig von der Reihenfolge („kleinere“ ID zuerst). */
export const linkKey = (a: string, b: string): string => (a < b ? `${a}|${b}` : `${b}|${a}`);
