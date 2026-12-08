// =============================================================================
// Entwicklungsmodell unter festen Bedingungen (Vergleich alt/neu, 12/2026):
//   node scripts/run-ts.mjs tests/devmodel-bench.ts [saisons=12]
// Alle Profis eines neuen Spiels (Start YEAR, Standard 1995) laufen ohne echte Spiele durch die
// Entwicklung: je Verein die 14 Stärksten 80 Minuten je Woche, der Rest 15. Bewertungsrunden zu den
// Terminen des Kalenders. Ausgabe: mittlere Veränderung der Stärke je Lebensjahr (Feld/Torhüter),
// Anzahl ≥ 85 und Ø Top 10 je Saison.
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import * as dev from '../src/engine/development';
import { devContextFor } from '../src/game/staffGame';
import type { Player } from '../src/types';

let seed = 4711;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const SEASONS = Number(process.argv[2] ?? 12);
const YEAR0 = Number(process.env.YEAR ?? 1995);
const g = createNewGame({
  managedClubId: 'mgl', manager: { name: 'Sim', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: false, speedMs: 300, startYear: YEAR0,
});
const ps = () => Object.values(g.players).filter((p) => !p.isYouth && p.clubId && g.clubs[p.clubId]) as Player[];
const byAge = new Map<string, number[]>();
const add = (k: string, v: number) => { const a = byAge.get(k) ?? []; a.push(v); byAge.set(k, a); };
const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const anyDev = dev as any;
for (let s = 0; s < SEASONS; s++) {
  const y = YEAR0 + s;
  const start = new Map(ps().map((p) => [p.id, { o: p.overall, a: p.age, gk: p.naturalPosition === 'TW' }]));
  for (const p of ps()) { p.seasonStats = { ...p.seasonStats, appearances: 0, starts: 0, minutesPlayed: 0, goals: 0, assists: 0, ratingSum: 0, ratedMatches: 0, averageRating: 0, cleanSheets: 0 } as any; }
  const top = new Set<string>();
  for (const c of Object.values(g.clubs)) c.playerIds.map((id) => g.players[id]).filter(Boolean).sort((a, b) => b.overall - a.overall).slice(0, 14).forEach((p) => top.add(p.id));
  for (let w = 0; w < 48; w++) {
    const date = new Date(Date.UTC(y, 6, 7 + w * 7)).toISOString().slice(0, 10);
    g.calendar.currentDate = date;
    dev.updateAges(g.players, date);
    const playing = w >= 3 && w <= 45 && !(w >= 23 && w <= 27);
    for (const p of ps()) {
      const m = playing ? (top.has(p.id) ? 80 : 15) : 0;
      p.careerStats.minutesPlayed += m;
      if (m) { p.seasonStats.minutesPlayed += m; p.seasonStats.appearances++; p.seasonStats.ratedMatches++; p.seasonStats.ratingSum += 5.2 + Math.random() * 0.8; p.seasonStats.averageRating = p.seasonStats.ratingSum / p.seasonStats.ratedMatches; }
      if (anyDev.noteWeekMinutes) anyDev.noteWeekMinutes(p, m);
    }
    dev.weeklyDevelopment(g.players, g.clubs, y, devContextFor(g, date), g.managedClubId);
    const ev = g.calendar.events.filter((e) => e.type === 'rating_update' && !e.processed && e.date <= date);
    for (const e of ev) {
      e.processed = true;
      const desc = e.description;
      const type = desc.includes('Große') ? 'large' : desc.includes('Winter') ? 'medium' : 'small';
      dev.runRatingCeremony(g.players, g.clubs, g.managedClubId, type as any, date, 0.5, desc);
    }
  }
  for (const p of ps()) {
    const st = start.get(p.id); if (!st) continue;
    add(`${st.gk ? 'TW' : 'F'}${st.a}`, p.overall - st.o);
  }
  const ov = ps().map((p) => p.overall).sort((a, b) => b - a);
  console.log(`${y}: ≥85 ${ov.filter((o) => o >= 85).length} | ≥80 ${ov.filter((o) => o >= 80).length} | Top10 ${(ov.slice(0, 10).reduce((a, b) => a + b, 0) / 10).toFixed(1)} | Ø ${(ov.reduce((a, b) => a + b, 0) / ov.length).toFixed(1)} | n ${ov.length}`);
  // Kalender der nächsten Saison: Termine um ein Jahr verschieben
  for (const e of g.calendar.events) if (e.type === 'rating_update') { e.date = `${Number(e.date.slice(0, 4)) + 1}${e.date.slice(4)}`; e.processed = false; }
  for (const p of ps()) p.age; // noop
}
const row = (pre: string) => { const out: string[] = []; for (let a = 17; a <= 38; a++) { const v = byAge.get(pre + a); if (v && v.length >= 5) out.push(`${a}:${(v.reduce((x, y) => x + y, 0) / v.length).toFixed(1)}`); } return out.join(' '); };
console.log('Feld Δ/Saison je Alter  ', row('F'));
console.log('Torhüter Δ/Saison je Alter', row('TW'));
