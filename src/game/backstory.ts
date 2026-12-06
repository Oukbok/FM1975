// =============================================================================
// Erzeugte Vorgeschichte der übrigen Spieler (Entscheidung Pascal 6.12.2026: „Erzeugte
// Vorgeschichte“). Beim Spielstart bekommt jeder Profi ohne eingetragene Laufbahn
// frühere Vereine, Wechsel und Ablösen passend zu Alter, Stärke und Herkunft:
//  • Eintritt in den jetzigen Verein = derselbe Tag wie in der Harmonie
//    (engine/harmony.ts `joinedDay`), damit sich am Spielgefühl nichts ändert;
//  • davor alle 2,5–5,5 Jahre ein Wechsel (Regler im Datensatz `backstory.moveEvery`),
//    frühestens ab 18, zu Vereinen ähnlicher Stärke (jüngere Jahre etwas schwächer),
//    meist im Land seiner Nationalität (Ausländer oft schon vorher im Heimatland des Spiels);
//  • Ablöse nach seinem damaligen Wert, ein Teil ablösefrei (nach Bosman 1995 mehr).
// Eigengewächse (Jugendeintritt) und Starspieler (eigene Laufbahn) bleiben unberührt.
// Alles fest je Spieler (Zufall aus der ID) – gleicher Start = gleiche Vorgeschichte.
// Einstellungen: Datensatz-Feld `backstory` (`setBackstoryRules`, Editor › Spieler & Personal).
// =============================================================================
import type { Player } from '../types';
import type { Game } from './state';
import { homeCountryKey } from './state';
import { dayNo, isoOfDay, joinedDay } from '../engine/harmony';
import { recordTransfer } from '../engine/history';
import { economyScale } from '../engine/economy';
import { worldKeyOf } from '../data/starRules';
import { seededRng } from './legendFactory';
import { pickW, starCands, type StarCand } from './starPlace';
import { careerClubName } from './legendCareer';
import { legendIds } from './legendsGame';

import { backstoryRules } from './backstoryRules';
import { setWorldBackstory } from './worldPool';


const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Stärke im Alter `a`, wenn er heute mit `age` die Stärke `ov` hat (grobe Alterskurve). */
function ovAt(ov: number, age: number, a: number): number {
  const curve = (x: number) => (x < 27 ? -(27 - x) * 1.6 : x > 30 ? -(x - 30) * 1.2 : 0);
  return clamp(ov + curve(a) - curve(age), 40, 95);
}

/** Vorgeschichte für alle Profis ohne Historie (Spielstart). Rückgabe: Zahl der Spieler mit Wechseln. */
export function seedBackstories(g: Game, date: string): number {
  const rules = backstoryRules();
  if (rules.off) return 0;
  const year = Number(date.slice(0, 4));
  const t0 = dayNo(date);
  const cands = starCands(g, year).filter((c) => c.level <= 4);
  if (!cands.length) return 0;
  const byCountry = new Map<string, StarCand[]>();
  for (const c of cands) { const l = byCountry.get(c.country) ?? []; l.push(c); byCountry.set(c.country, l); }
  const home = homeCountryKey(g);
  const stars = legendIds(g);
  const every = clamp(rules.moveEvery ?? 4, 1.5, 12);
  let n = 0;
  for (const p of Object.values(g.players)) {
    if (p.isYouth || p.youthJoined || p.clubSince || stars.has(p.id) || p.history?.transfers?.length || !g.clubs[p.clubId]) continue;
    if (seedOne(g, p, t0, year, every, byCountry, home, cands)) n++;
  }
  return n;
}

// Kandidaten je Spiel und Jahr zwischengespeichert (Weltspieler werden oft einzeln gebaut).
const candCache = new WeakMap<Game, { year: number; all: StarCand[]; by: Map<string, StarCand[]> }>();

/**
 * Vorgeschichte für einen einzelnen Weltspieler (Auslands-/Amateurverein, worldPool.ts `buildWorldPlayer`):
 * gleiche Regeln wie beim Spielstart, fest je Spieler-ID – Vorschau und spätere Übernahme zeigen dieselbe Historie.
 */
export function seedWorldBackstory(g: Game, p: Player): void {
  const rules = backstoryRules();
  if (rules.off || p.isYouth || p.history?.transfers?.length) return;
  const date = g.calendar.currentDate;
  const year = Number(date.slice(0, 4));
  let c = candCache.get(g);
  if (!c || c.year !== year) {
    const all = starCands(g, year).filter((x) => x.level <= 4);
    const by = new Map<string, StarCand[]>();
    for (const x of all) { const l = by.get(x.country) ?? []; l.push(x); by.set(x.country, l); }
    c = { year, all, by };
    candCache.set(g, c);
  }
  if (!c.all.length) return;
  const clubCountry = c.all.find((x) => x.id === p.clubId)?.country ?? worldKeyOf(p.nationality, year) ?? homeCountryKey(g);
  seedOne(g, p, dayNo(date), year, clamp(rules.moveEvery ?? 4, 1.5, 12), c.by, clubCountry, c.all);
}

function seedOne(g: Game, p: Player, t0: number, year: number, every: number, byCountry: Map<string, StarCand[]>, home: string, all: StarCand[]): boolean {
  const born = Number(p.dateOfBirth.slice(0, 4));
  const r = seededRng(`bs|${p.id}`);
  const joined = isoOfDay(joinedDay(p, t0));
  const jy = Number(joined.slice(0, 4));
  if (jy - born < 19) return false; // seit der Jugend im Verein
  // Wechsel rückwärts ab dem Eintritt: alle `every` Jahre (± 40 %), frühestens mit 18.
  const dates: string[] = [joined];
  let y = jy;
  for (;;) {
    y -= Math.max(1, Math.round(every * (0.6 + r() * 0.8)));
    if (y - born < 18) break;
    dates.unshift(`${y}-07-01`);
    if (dates.length >= 7) break;
  }
  // Erst mit 19+ zum jetzigen Verein, aber kein Wechsel davor passte: erster Verein ab 18 (meist eine Ebene tiefer).
  if (dates.length === 1 && born + 18 < jy) dates.unshift(`${born + 18}-07-01`);
  // Stationen: dates[0] = erster Verein (ab Karrierebeginn), jeder weitere Eintrag = Wechsel.
  const nat = worldKeyOf(p.nationality, year) ?? home;
  // Meist im Land seiner Nationalität; Ausländer haben oft schon vorher im Heimatland des Spiels gespielt.
  const own = byCountry.get(nat), here = byCountry.get(home);
  const pool = () => (own && (nat === home || r() < 0.7) ? own : here ?? own ?? all);
  const clubs: string[] = [];
  for (let i = 0; i < dates.length - 1; i++) {
    const ay = Number(dates[i].slice(0, 4));
    const t = ovAt(p.overall, year - born, ay - born) - 1;
    const list = pool().filter((c) => c.id !== p.clubId && c.id !== clubs[clubs.length - 1]);
    const c = pickW(list, (x) => Math.exp(-Math.abs(x.s - t) / 4) * (x.level <= 1 ? 1 : x.level === 2 ? 0.7 : 0.4), r);
    if (!c) return false;
    clubs.push(c.id);
  }
  if (!clubs.length) return false;
  clubs.push(p.clubId);
  const startDate = isoOfDay(t0);
  for (let i = 1; i < clubs.length; i++) {
    const d = dates[i];
    const ay = Number(d.slice(0, 4));
    const free = r() < (d >= '1995-07-01' ? backstoryRules().freeShareBosman ?? 0.4 : backstoryRules().freeShare ?? 0.25);
    const v = p.contract.transferValue * Math.exp((ovAt(p.overall, year - born, ay - born) - p.overall) / 6) * economyScale(ay) * (0.6 + r() * 0.6);
    const fee = free ? 0 : Math.round(v / 5000) * 5000;
    if (d > startDate) continue;
    recordTransfer(p, careerClubName(g, clubs[i - 1], ay), careerClubName(g, clubs[i], ay), fee, d);
  }
  p.clubSince = dates[0];
  return true;
}

setWorldBackstory(seedWorldBackstory);
