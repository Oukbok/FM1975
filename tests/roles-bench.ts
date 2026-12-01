// =============================================================================
// Rollen & Spielzeit (Wunsch Pascal): Wird eine gesunde Mannschaft bei realistischer Kadergröße
// nur in wenigen Fällen unzufrieden, weil Spieler ihre Minuten nicht bekommen?
//   node scripts/run-ts.mjs tests/roles-bench.ts            (Standard: drei Vereine × 1975/1996/2021, je 1 Saison)
//   CLUBS=mgl,muc YEARS=1975 SEASONS=2 LINEUP=ai|coach node scripts/run-ts.mjs tests/roles-bench.ts
// Ablauf wie im Spiel: Tagesablauf `processDay`, eigener Verein im Autopilot (`simAutoManage`),
// Aufstellung je Spieltag neu – `ai` = wie die KI (Eignung × Frische, Standard), `coach` = Co-Trainer
// (`autoFillLineup`, beste Elf); Wechsel macht die Engine wie bei jedem Spiel.
// Ausgabe je Verein/Saison: Kader, Rollen-Verteilung, Unzufriedene (Rollen-Zufriedenheit < 45 / < 30),
// verfehlte Rollen am Saisonende (Spielzeit < Erwartung × Toleranz), Wechselwünsche wegen der Rolle,
// je Rolle Ø Minutenanteil gegen den Bedarf. Am Ende die Summe.
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { leagueClubs } from '../src/game/season';
import { CalendarEngine } from '../src/engine/calendar';
import { calculateTeamStrength } from '../src/engine/match';
import { ROLE_DEF, ROLE_SHOW, ROLE_TOLERANCE, roleNeed, roleShare, type RoleKey } from '../src/engine/squadRoles';
import { autoFillLineup } from '../src/engine/lineupAI';
import { startNextSeason } from '../src/game/season';
import { roleSatOf, wageEnvyOf } from '../src/game/squadRolesGame';
import type { Game } from '../src/game/state';
import type { Player } from '../src/types';

let seed = Number(process.env.SEED ?? 1975);
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pct = (x: number) => `${Math.round(x * 100)} %`;
const YEARS = (process.env.YEARS ?? '1975,1996,2021').split(',').map(Number);
const SEASONS = Number(process.env.SEASONS ?? 1);
const LINEUP = process.env.LINEUP ?? 'ai';

const mk = (club: string, year: number): Game => createNewGame({
  managedClubId: club,
  manager: { name: 'Sim', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
  ...(year !== 1975 ? { startYear: year } : {}),
});

/** Stärkster, mittlerer und schwächster Verein der 1. Liga im Startjahr (falls CLUBS fehlt). */
function pickClubs(year: number): string[] {
  if (process.env.CLUBS) return process.env.CLUBS.split(',');
  const g = mk('mgl', year);
  const r = leagueClubs(g).map((c) => ({ id: c.id, s: calculateTeamStrength(c, g.players).overall })).sort((a, b) => b.s - a.s);
  return [r[0].id, r[Math.floor(r.length / 2)].id, r[r.length - 1].id];
}

interface Tot { players: number; unhappy: number; angry: number; missed: number; judged: number; out: number; seasons: number; byRole: Record<string, { n: number; min: number; miss: number }> }
const tot: Tot = { players: 0, unhappy: 0, angry: 0, missed: 0, judged: 0, out: 0, seasons: 0, byRole: {} };

for (const year of YEARS) {
  for (const id of pickClubs(year)) {
    const g = mk(id, year);
    (g as any).simAutoManage = true;
    for (let s = 0; s < SEASONS; s++) {
      const club = () => g.clubs[g.managedClubId];
      let guard = 0, low = 0, lowN = 0;
      while (!CalendarEngine.isSeasonOver(g.calendar)) {
        const c = club(), t = c?.tactics;
        if (t && LINEUP === 'ai' && t.startingXI?.length) { t.startingXI = []; t.lineupMap = undefined; }
        if (t && LINEUP === 'coach') c.tactics = autoFillLineup(c, g.players, t);
        processDay(g, HEADLESS_UI);
        if (g.calendar.currentDate.slice(8) === '15' && !['07', '06'].includes(g.calendar.currentDate.slice(5, 7))) {
          const sq = c.playerIds.map((x) => g.players[x]).filter((p): p is Player => !!p && !p.isYouth && !!p.role);
          low += sq.filter((p) => p.role!.sat < 45).length; lowN += sq.length;
        }
        if (++guard > 1000) throw new Error('Saison endet nicht');
      }
      const c = club();
      const yr = Number(g.season.slice(0, 4));
      const sq = c.playerIds.map((x) => g.players[x]).filter((p): p is Player => !!p && !p.isYouth && !!p.role);
      const rows: string[] = [];
      const dist: Record<string, number> = {};
      let unhappy = 0, angry = 0, missed = 0, judged = 0, out = 0;
      const bad: string[] = [];
      for (const p of sq) {
        const r = p.role!;
        const h = r.h?.find((x) => x[0] === yr);
        const sh = roleShare(r.c);
        dist[r.r] = (dist[r.r] ?? 0) + 1;
        if (r.sat < 45) unhappy++;
        if (r.sat < 30) angry++;
        if (r.out === g.season) out++;
        const br = (tot.byRole[r.r] ??= { n: 0, min: 0, miss: 0 });
        if (h && h[5] !== 0) {
          judged++; br.n++; br.min += sh.minShare;
          if (h[5] >= 2) { missed++; br.miss++; bad.push(`${p.lastName} ${ROLE_DEF[r.r].short} ${pct(sh.minShare)}/${pct(roleNeed(r.r, yr) * ROLE_TOLERANCE)} (${p.age} J., ${p.overall}, sat ${r.sat})`); }
        }
      }
      for (const k of ROLE_SHOW) if (dist[k]) rows.push(`${ROLE_DEF[k].short} ${dist[k]}`);
      console.log(`${year} ${c.shortName.padEnd(4)} ${g.season} Kader ${sq.length} | Rollen ${rows.join(', ')} | unzufrieden (<45) ${unhappy}, verärgert (<30) ${angry}, Ø unzufrieden je Monat ${(low / Math.max(1, lowN) * sq.length).toFixed(1)} | Rolle verfehlt ${missed}/${judged} | Wechselwunsch ${out}`);
      if (bad.length) console.log(`   verfehlt: ${bad.join('; ')}`);
      if (process.env.DBG) for (const p of [...sq].sort((a, b) => a.naturalPosition.localeCompare(b.naturalPosition))) { const sh = roleShare(p.role!.c); console.log(`     ${p.lastName.padEnd(14)} ${p.naturalPosition.padEnd(3)} ${p.age} ov ${p.overall} ${ROLE_DEF[p.role!.r].short.padEnd(8)} ${p.role!.src} seit ${p.role!.on} min ${pct(sh.minShare)} start ${pct(sh.startShare)} avail ${sh.avail}/${sh.games} Eins ${p.seasonStats.appearances} sat ${p.role!.sat} lohn ${p.contract.weeklyWage} neid ${wageEnvyOf(p, sq).toFixed(2)} | ${roleSatOf(g, p)?.why.slice(0, 3).map((w) => `${w.label} ${w.value}`).join('; ')}`); }
      tot.players += sq.length; tot.unhappy += unhappy; tot.angry += angry; tot.missed += missed; tot.judged += judged; tot.out += out; tot.seasons++;
      if (s + 1 < SEASONS) startNextSeason(g);
    }
  }
}
console.log(`SUMME ${tot.seasons} Saisons (Aufstellung ${LINEUP}): unzufrieden ${tot.unhappy} (${(tot.unhappy / tot.seasons).toFixed(1)} je Kader), verärgert ${tot.angry}, Rolle verfehlt ${tot.missed}/${tot.judged} (${pct(tot.missed / Math.max(1, tot.judged))}), Wechselwunsch ${tot.out}`);
console.log(`JE ROLLE: ${ROLE_SHOW.filter((k) => tot.byRole[k]?.n).map((k) => { const b = tot.byRole[k]; return `${ROLE_DEF[k].short} n=${b.n} Ø ${pct(b.min / b.n)} verfehlt ${b.miss}`; }).join(' | ')}`);
