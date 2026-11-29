// =============================================================================
// Entwicklungskurve (Wunsch Pascal): `DEV=1 node scripts/sim.mjs 30`
// -----------------------------------------------------------------------------
// Verfolgt am Saisonende jeden Profi (g.players, ohne Jugend/Weltspieler), dessen
// Laufbahn mit ≤ 21 im Datensatz beginnt: Höchstwert, Alter beim Höchstwert, wahres
// Potenzial, Trainingsbedingungen (Trainingsfaktor des Vereins, Decke des Trainerteams,
// Spielpraxis) je Saison bis 27.
// Ausgabe:
//   DEV-POT    Anteil, der ≥ Potenzial − 1 erreicht, nach Trainingsbedingungen
//              (nur Laufbahnen bis mindestens 28)
//   DEV-PEAK   Alter beim Höchstwert (Ø, Median, Verteilung) abgeschlossener Laufbahnen (≥ 32)
// =============================================================================
import type { Game } from '../src/game/state';
import type { Player } from '../src/types';
import { devContextFor } from '../src/game/staffGame';
import { coachCutFor, truePotential } from '../src/engine/development';

interface Track { first: number; last: number; max: number; ageMax: number; lastMax: number; pot: number; tr: number[]; cut: number[]; mins: number[]; start: number; pot0: number }
const tracks = new Map<string, Track>();

/** Am Saisonende (vor startNextSeason) aufrufen. */
export function devTrack(g: Game): void {
  const ctx = devContextFor(g, g.calendar.currentDate);
  for (const p of Object.values(g.players) as Player[]) {
    if (p.isYouth || !p.clubId || (p as Player & { world?: boolean }).world) continue;
    let t = tracks.get(p.id);
    if (!t) {
      if (p.age > 21) continue; // Vorgeschichte unbekannt
      t = { first: p.age, last: p.age, max: 0, ageMax: p.age, lastMax: p.age, pot: 0, tr: [], cut: [], mins: [], start: p.overall, pot0: truePotential(p) };
      tracks.set(p.id, t);
    }
    const born = Number((p.dateOfBirth ?? '1950').slice(0, 4));
    for (const h of [...(p.development.abilityHistory ?? []), { date: g.calendar.currentDate, ability: p.overall }]) {
      const a = Number(h.date.slice(0, 4)) - born - (Number(h.date.slice(5, 7)) < 7 ? 1 : 0);
      const aa = Math.max(t.first, Math.min(p.age, a));
      if (h.ability > t.max) { t.max = h.ability; t.ageMax = aa; t.lastMax = aa; } else if (h.ability === t.max) t.lastMax = Math.max(t.lastMax, aa);
    }
    t.last = p.age;
    t.pot = truePotential(p);
    const club = g.clubs[p.clubId];
    if (club && p.age <= 27) {
      const c = ctx(club);
      t.tr.push(c.training * (c.playerFactor ? c.playerFactor(p) : 1));
      t.cut.push(coachCutFor(p));
      t.mins.push(p.seasonStats?.minutesPlayed ?? 0);
    }
  }
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : '-');

export function devSummary(): void {
  // Nur Laufbahnen mit echter Entwicklung: beim ersten Auftauchen mindestens 4 Punkte unter dem Potenzial.
  const all = [...tracks.values()].filter((t) => t.last >= 28 && t.tr.length >= 3 && t.start <= t.pot0 - 4);
  const reach = (xs: Track[]) => xs.filter((t) => t.max >= t.pot - 1).length;
  const over = (xs: Track[]) => xs.filter((t) => t.max > t.pot).length;
  const gap = (xs: Track[]) => avg(xs.map((t) => t.pot - t.max)).toFixed(1);
  const line = (l: string, xs: Track[]) => `${l} n=${xs.length} ≥Pot−1 ${pct(reach(xs), xs.length)} (über Pot ${pct(over(xs), xs.length)}, Ø Abstand ${gap(xs)})`;
  console.log(`DEV-POT gesamt: ${line('', all)}`);
  const tr = (t: Track) => avg(t.tr);
  const bands: [string, (t: Track) => boolean][] = [
    ['Training < 0,95', (t) => tr(t) < 0.95], ['0,95–1,02', (t) => tr(t) >= 0.95 && tr(t) < 1.02],
    ['1,02–1,10', (t) => tr(t) >= 1.02 && tr(t) < 1.1], ['≥ 1,10', (t) => tr(t) >= 1.1],
  ];
  console.log(`DEV-POT nach Training: ${bands.map(([l, f]) => line(l, all.filter(f))).join(' | ')}`);
  const cutB: [string, (t: Track) => boolean][] = [['Trainer-Decke 0', (t) => avg(t.cut) < 0.5], ['Decke ≥ 0,5', (t) => avg(t.cut) >= 0.5]];
  console.log(`DEV-POT nach Trainerteam: ${cutB.map(([l, f]) => line(l, all.filter(f))).join(' | ')}`);
  const mB: [string, (t: Track) => boolean][] = [['Minuten < 900/Saison', (t) => avg(t.mins) < 900], ['900–2000', (t) => avg(t.mins) >= 900 && avg(t.mins) < 2000], ['≥ 2000', (t) => avg(t.mins) >= 2000]];
  console.log(`DEV-POT nach Spielpraxis: ${mB.map(([l, f]) => line(l, all.filter(f))).join(' | ')}`);
  const pB: [string, (t: Track) => boolean][] = [['Pot < 70', (t) => t.pot < 70], ['70–79', (t) => t.pot >= 70 && t.pot < 80], ['80–85', (t) => t.pot >= 80 && t.pot < 86], ['≥ 86', (t) => t.pot >= 86]];
  console.log(`DEV-POT nach Potenzial: ${pB.map(([l, f]) => line(l, all.filter(f))).join(' | ')}`);
  // Bestes Viertel: gutes Training, keine Decke, Spielpraxis.
  const best = all.filter((t) => tr(t) >= 1.02 && avg(t.cut) < 0.5 && avg(t.mins) >= 1500);
  const worst = all.filter((t) => tr(t) < 0.95 || avg(t.cut) >= 1.5 || avg(t.mins) < 600);
  console.log(`DEV-POT Bedingungen: ${line('sehr gut (Training ≥ 1,02, keine Decke, ≥ 1500 Min.)', best)} | ${line('schlecht (Training < 0,95 oder Decke ≥ 1,5 oder < 600 Min.)', worst)}`);
  const done = [...tracks.values()].filter((t) => t.last >= 32 && t.first <= 21);
  const ages = done.map((t) => t.ageMax).sort((a, b) => a - b);
  const hist: Record<number, number> = {};
  for (const a of ages) { const k = Math.max(20, Math.min(34, a)); hist[k] = (hist[k] ?? 0) + 1; }
  const strong = done.filter((t) => t.max >= 75);
  console.log(`DEV-PEAK n=${done.length} Ø ${avg(ages).toFixed(1)} Median ${ages[Math.floor(ages.length / 2)] ?? '-'} | 25–28: ${pct(ages.filter((a) => a >= 25 && a <= 28).length, ages.length)}, < 25: ${pct(ages.filter((a) => a < 25).length, ages.length)}, > 28: ${pct(ages.filter((a) => a > 28).length, ages.length)} | Höchstwert ≥ 75: Ø ${avg(strong.map((t) => t.ageMax)).toFixed(1)} (n=${strong.length}) | Mitte des Höchstwert-Plateaus Ø ${avg(done.map((t) => (t.ageMax + t.lastMax) / 2)).toFixed(1)}, ≥ 75: ${avg(strong.map((t) => (t.ageMax + t.lastMax) / 2)).toFixed(1)}`);
  console.log(`DEV-PEAK Verteilung: ${Object.entries(hist).map(([a, n]) => `${a}${a === '20' ? '−' : a === '34' ? '+' : ''}: ${n}`).join(', ')}`);
}
