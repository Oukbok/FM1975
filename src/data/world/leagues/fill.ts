// =============================================================================
// ERSTE LIGEN ALLER LÄNDER – Vereine aus den Rahmendaten (data/world/leagues/types.ts).
// -----------------------------------------------------------------------------
// Je Stadt ein Verein „<Stadt> <Farbe>“ (verfremdet wie alle Vereine der Welt), Farben und
// Farbname fest aus Land/Stadt gezogen, nie zweimal derselbe Name im Land. Die Stärke folgt
// dem Landesniveau (`level` bzw. Schnitt der Kontinentalvereine) mit Abschlag nach Rang in der
// Städteliste und einer langsamen Welle (Perioden 12–30 Jahre), damit Meister wechseln und
// kleinere Vereine Blütezeiten haben. Ergebnis sind gewöhnliche `CtClub`-Einträge mit
// Stützpunkten alle fünf Jahre bis 2100 – alles fest, nichts im Spielstand außer den IDs.
// =============================================================================
import { CT_ANCHOR_YEARS, type CtClub, type CtCountry } from '../continents/types';
import type { Anchor4, LeagueDef } from './types';
import { NATION_BY_CODE, baseStrength } from '../../nationalTeams';

/** Farbe [Name, Grundfarbe, Zweitfarbe]. */
const PALETTE: [string, string, string][] = [
  ['Rot', '#c8202a', '#f2f2f2'], ['Blau', '#1f4aa0', '#f2f2f2'], ['Grün', '#1f7a3e', '#f2f2f2'], ['Gelb', '#f0c020', '#16181c'],
  ['Schwarz-Weiß', '#16181c', '#f2f2f2'], ['Rot-Weiß', '#c8202a', '#f2f2f2'], ['Blau-Weiß', '#1f4aa0', '#f2f2f2'], ['Grün-Weiß', '#1f7a3e', '#f2f2f2'],
  ['Rot-Schwarz', '#c8202a', '#16181c'], ['Blau-Gelb', '#1f4aa0', '#f0c020'], ['Gelb-Grün', '#f0c020', '#1f7a3e'], ['Orange', '#e8791e', '#16181c'],
  ['Himmelblau', '#6aa8dc', '#f2f2f2'], ['Weinrot', '#7a1f35', '#f2f2f2'], ['Violett', '#5b2c83', '#f2f2f2'], ['Rot-Blau', '#c8202a', '#1f4aa0'],
  ['Schwarz-Gelb', '#16181c', '#f0c020'], ['Grün-Rot', '#1f7a3e', '#c8202a'], ['Weiß', '#f2f2f2', '#16181c'], ['Blau-Rot', '#163a7a', '#c8202a'],
];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const frac = (s: string) => hash(s) / 4294967296;

/** Kürzel aus dem Städtenamen (ASCII, klein). */
export const townSlug = (town: string): string =>
  town.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 14) || 'x';

/** Wert einer Stützkurve 1975/1990/2005/2025 im Jahr (dazwischen linear, außerhalb gehalten). */
export function anchorAt(a: Anchor4, year: number): number {
  const ys = CT_ANCHOR_YEARS;
  if (year <= ys[0]) return a[0];
  for (let i = 1; i < ys.length; i++) if (year <= ys[i]) return a[i - 1] + ((a[i] - a[i - 1]) * (year - ys[i - 1])) / (ys[i] - ys[i - 1]);
  return a[3];
}

/** Landesniveau (Stärke des Spitzenvereins) – aus `level` oder dem Schnitt der Kontinentalvereine. */
export function levelCurve(def: LeagueDef, ct: CtCountry | undefined): Anchor4 {
  if (def.level) return def.level;
  // Ohne Kontinentalvereine: aus der Stärke der Nationalmannschaft (Insel 14 → 40, Bolivien 65 → 61, Senegal 82 → 68) + Zuschlag.
  const nation = def.nat && !ct?.clubs.length ? NATION_BY_CODE[def.nat] : undefined;
  if (nation) return CT_ANCHOR_YEARS.map((y) => Math.max(38, 38 + 0.42 * (baseStrength(nation, y) - 10) + (def.adj ?? 0))) as Anchor4;
  const out = [0, 0, 0, 0] as Anchor4;
  for (let i = 0; i < 4; i++) {
    const v = (ct?.clubs ?? []).map((cl) => cl.s[i]).filter((s) => s > 0);
    out[i] = v.length ? v.reduce((a, b) => a + b, 0) / v.length : i ? out[i - 1] : 60;
  }
  // Jahre ohne Verein (USA 1990): vom Nachbarn übernehmen.
  for (let i = 0; i < 4; i++) if (!out[i]) out[i] = out.find((x) => x > 0) ?? 60;
  return out;
}

const STEP_YEARS = Array.from({ length: (2100 - 1960) / 5 + 1 }, (_, i) => 1960 + 5 * i);

/**
 * Vereine aus der Städteliste (fest je Land). `taken` = Namen, die es im Land schon gibt
 * (Kontinentalvereine), damit kein Name doppelt vorkommt.
 */
export function fillerClubs(def: LeagueDef, ct: CtCountry | undefined): CtClub[] {
  const level = levelCurve(def, ct);
  const names = new Set((ct?.clubs ?? []).map((cl) => cl.nameDe ?? cl.name));
  const keys = new Set((ct?.clubs ?? []).map((cl) => cl.key));
  const shorts = new Set((ct?.clubs ?? []).map((cl) => cl.short));
  const below = ct?.clubs.length ? 2 : 0; // unter den Kontinentalvereinen
  return def.towns.map((town, i) => {
    let key = `t_${townSlug(town)}`;
    for (let k = 2; keys.has(key); k++) key = `t_${townSlug(town)}${k}`;
    keys.add(key);
    let p = hash(`${def.cc}|${key}|farbe`) % PALETTE.length;
    while (names.has(`${town} ${PALETTE[p][0]}`)) p = (p + 1) % PALETTE.length;
    const [word, c1, c2] = PALETTE[p];
    const name = `${town} ${word}`;
    names.add(name);
    const base = townSlug(town).toUpperCase().replace(/[^A-Z]/g, '');
    let short = (base.slice(0, 2) + word[0]).toUpperCase().padEnd(3, 'X');
    for (let k = 2; shorts.has(short) && k < base.length; k++) short = (base.slice(0, 1) + base[k] + word[0]).toUpperCase();
    shorts.add(short);
    // Rang: Abschlag nach Bedeutung, Welle aus zwei Sinusschwingungen (fest je Verein).
    const rank = below + 1.15 * Math.pow(i, 0.8);
    const p1 = 12 + 18 * frac(`${key}|p1`), f1 = 2 * Math.PI * frac(`${key}|f1`), a1 = 1.5 + 2 * frac(`${key}|a1`);
    const p2 = 6 + 5 * frac(`${key}|p2`), f2 = 2 * Math.PI * frac(`${key}|f2`);
    const at = (y: number) => Math.round(Math.max(38, anchorAt(level, y) - rank + a1 * Math.sin((2 * Math.PI * y) / p1 + f1) + Math.sin((2 * Math.PI * y) / p2 + f2)));
    const s = CT_ANCHOR_YEARS.map(at) as Anchor4;
    return { key, name, short, city: town, colors: [c1, c2], s, x: STEP_YEARS.filter((y) => !(CT_ANCHOR_YEARS as readonly number[]).includes(y)).map((y) => [y, at(y)] as [number, number]) };
  });
}
