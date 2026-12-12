// =============================================================================
// Co-Trainer zur Grundidee mit Namen (Wunsch Pascal 7.12.2026: keine Allgemeinplätze wie
// „Klare Idee“ oder „Greift erst, wenn eingespielt“). Jeder Satz nennt, wer aus der
// aufgestellten Elf die Idee trägt oder wo sie bricht – immer gemessen an der eigenen Elf,
// ohne Zahlen. Reine Funktion, keine Wirkung auf das Spiel.
// =============================================================================
import type { Player, Position, Tactics } from '../../types';
import { PRESETS, instructionState, type InstrPatch } from './instructions';

export interface XiP { p: Player; pos: Position }
type A = Player['attributes'];
const DEF: Position[] = ['LIB', 'IV', 'LV', 'RV'];
const CB: Position[] = ['LIB', 'IV'];
const MID: Position[] = ['DM', 'ZM', 'OM'];
const WIDE: Position[] = ['LA', 'RA', 'LM', 'RM', 'LV', 'RV'];
const FRONT: Position[] = ['MS', 'HS', 'LA', 'RA'];
const STRIKER: Position[] = ['MS', 'HS'];
const pace = (a: A) => a.speed * 0.55 + a.acceleration * 0.45;
const nm = (x: XiP) => x.p.lastName;
const and = (xs: XiP[]) => (xs.length > 1 ? `${xs.slice(0, -1).map(nm).join(', ')} und ${nm(xs[xs.length - 1])}` : nm(xs[0]));

interface Hint { pro?: string; con?: string; w: number }

/** Spieler einer Gruppe nach Wert; `mean` = Schnitt der Feldspieler. */
function rank(xi: XiP[], ps: Position[] | null, f: (a: A) => number) {
  const field = xi.filter((x) => x.pos !== 'TW');
  const mean = field.reduce((s, x) => s + f(x.p.attributes), 0) / Math.max(1, field.length);
  const g = field.filter((x) => !ps || ps.includes(x.pos)).sort((a, b) => f(b.p.attributes) - f(a.p.attributes));
  return { g, mean, v: (x: XiP) => f(x.p.attributes) };
}

export function squadHints(patch: InstrPatch, base: Tactics, year: number, xi: XiP[]): { pro: string[]; con: string[] } {
  if (xi.filter((x) => x.pos !== 'TW').length < 7) return { pro: [], con: [] };
  const st = instructionState({ ...base, ...patch } as Tactics, year);
  const was = instructionState(base, year);
  const ns = instructionState({ ...base, ...PRESETS[0].patch } as Tactics, year);
  /** Stufe, aber nur wenn die Idee hier von „Ausgewogen“ abweicht (sonst −9 = greift nirgends). */
  const i = (k: keyof typeof st) => (st[k].i !== ns[k].i ? st[k].i : -9);
  const out: Hint[] = [];

  // Laufarbeit: Pressing, Gegenpressing, hoher Einsatz
  const runs = (i('pressing') >= 3 ? 1 : 0) + (i('cpress') >= 1 ? 1 : 0) + (i('effort') >= 3 ? 1 : 0) + (i('tempo') >= 4 ? 1 : 0);
  if (runs) {
    const r = rank(xi, null, (a) => a.stamina * 0.7 + a.workRate * 0.3);
    const low = r.g.filter((x) => r.v(x) <= r.mean - 7).slice(-2).reverse();
    if (low.length) out.push({ con: `${and(low)} ${low.length > 1 ? 'halten' : 'hält'} das Laufpensum kaum 90 Minuten`, w: 3 + runs });
    else out.push({ pro: `Die Elf hat die Luft dafür, vorneweg ${and(r.g.slice(0, 2))}`, w: 1 + runs });
  }
  // Hohe Linie / Abseitsfalle: langsamster Verteidiger, Stellungsspiel
  if (i('line') >= 3) {
    const r = rank(xi, DEF, (a) => pace(a));
    const slow = r.g[r.g.length - 1];
    if (slow && r.v(slow) <= r.mean - 5) out.push({ con: `Hinter ${nm(slow)} wird es bei hoher Linie eng, er ist der Langsamste hinten`, w: 4 });
    else if (r.g.length) out.push({ pro: `Schnelle Abwehr um ${and(r.g.slice(0, 2))} deckt den Raum hinter der Linie`, w: 2 });
  }
  if (i('trap') >= 1) {
    const r = rank(xi, DEF, (a) => a.positioning);
    const w = r.g[r.g.length - 1];
    if (w && r.v(w) <= r.mean - 3) out.push({ con: `${nm(w)} rückt oft zu spät heraus: die Falle hat eine Lücke`, w: 4 });
  }
  // Tiefe Linie: Kopfball der Innenverteidiger
  if (i('line') >= 0 && i('line') <= 1) {
    const r = rank(xi, CB, (a) => a.heading * 0.6 + a.jumping * 0.4);
    if (r.g.length >= 2 && r.v(r.g[1]) >= r.mean + 4) out.push({ pro: `${and(r.g.slice(0, 2))} räumen hohe Bälle im Strafraum ab`, w: 3 });
    else if (r.g.length) out.push({ con: `Tief stehen heißt viele Flanken, und nur ${nm(r.g[0])} ist hinten kopfballstark`, w: 3 });
  }
  // Kurzer Aufbau: Passspiel hinten
  if (i('buildup') === 0 || (st.buildup.i === 0 && i('tempo') >= 0 && i('tempo') <= 1)) {
    const r = rank(xi, [...DEF, 'DM'], (a) => a.passing * 0.6 + a.firstTouch * 0.2 + a.ballControl * 0.2);
    const weak = r.g[r.g.length - 1];
    if (weak && r.v(weak) <= r.mean - 6) out.push({ con: `Im kurzen Aufbau ist ${nm(weak)} der Schwachpunkt, dort wird der Gegner anlaufen`, w: 3 });
    if (r.g[0] && r.v(r.g[0]) >= r.mean + 3) out.push({ pro: `${nm(r.g[0])} verteilt die Bälle von hinten`, w: 2 });
  }
  // Lange Bälle / hohe Flanken: Kopfball der Spitzen
  if (i('buildup') === 2 || i('cross') === 2) {
    const r = rank(xi, STRIKER, (a) => a.heading * 0.5 + a.jumping * 0.25 + a.strength * 0.25);
    const top = r.g[0];
    if (top && r.v(top) >= r.mean + 4) out.push({ pro: `${i('buildup') === 2 ? 'Lange Bälle' : 'Hohe Flanken'} finden ${nm(top)}, er gewinnt die Kopfbälle`, w: 3 });
    else if (top) out.push({ con: `Kein echter Zielspieler vorn, auch ${nm(top)} verliert viele Kopfbälle`, w: 3 });
  }
  // Flügelspiel: Flankengeber
  if (i('width') >= 3) {
    const r = rank(xi, WIDE, (a) => a.crossing);
    const good = r.g.filter((x) => r.v(x) >= r.mean + 5).slice(0, 2);
    if (good.length) out.push({ pro: `Die Flanken ${good.length > 1 ? 'schlagen' : 'schlägt'} ${and(good)}`, w: 3 });
    else out.push({ con: 'Auf den Flügeln steht kein guter Flankengeber', w: 3 });
  }
  // Kurz durch die Mitte: Technik im Zentrum
  if ((i('width') >= 0 && i('width') <= 1) || (i('tempo') >= 0 && i('tempo') <= 1 && st.buildup.i === 0)) {
    const r = rank(xi, MID, (a) => a.passing * 0.4 + a.technique * 0.3 + a.vision * 0.3);
    const good = r.g.filter((x) => r.v(x) >= r.mean + 3).slice(0, 2);
    if (good.length) out.push({ pro: `Im Zentrum halten ${and(good)} den Ball`, w: 2 });
    else if (r.g.length) out.push({ con: `Im Zentrum fehlt ein Ballverteiler, ${nm(r.g[0])} ist noch der beste`, w: 3 });
  }
  // Konter: Tempo vorn
  if (i('style') === 0 || i('tempo') >= 3) {
    const r = rank(xi, FRONT, (a) => pace(a));
    const fast = r.g.filter((x) => r.v(x) >= r.mean + 4).slice(0, 2);
    if (fast.length) out.push({ pro: `${and(fast)} ${fast.length > 1 ? 'sind' : 'ist'} schnell genug für Bälle in die Tiefe`, w: 3 });
    else out.push({ con: 'Vorn fehlt Tempo: Steilpässe in die Tiefe kommen selten an', w: 3 });
  }
  // Harte Zweikämpfe
  if (i('hard') >= 3) {
    const r = rank(xi, [...DEF, 'DM', 'ZM'], (a) => a.tackling);
    const w = r.g[r.g.length - 1];
    if (w && r.v(w) <= r.mean - 3) out.push({ con: `${nm(w)} kommt oft zu spät in den Zweikampf: Kartengefahr`, w: 2 });
    else if (r.g[0]) out.push({ pro: `${and(r.g.slice(0, 2))} gewinnen die harten Duelle`, w: 2 });
  }
  // Umstellung der Deckung
  if (st.marking.i !== was.marking.i) out.push({ con: i('marking') === 1 ? 'Die Elf kennt bisher nur Manndeckung: die ersten Spiele mit Raumdeckung werden wacklig' : 'Zurück zur Manndeckung: die Spieler müssen sich erst wieder Gegenspieler suchen', w: 1 });

  const pick = (k: 'pro' | 'con') => [...new Set(out.filter((h) => h[k]).sort((a, b) => b.w - a.w).map((h) => h[k]!))].slice(0, 2);
  return { pro: pick('pro'), con: pick('con') };
}
