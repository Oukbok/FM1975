// Neue Rollen auf der Position (Spielerwerte 2.0 Teil 5a): KI wählt sie in passender Häufigkeit, Dreierketten-Rollen nur mit
// drei Innenverteidigern, jede Rolle hat ≥ 10 Sätze im Textmodus. node scripts/run-ts.mjs tests/tactic-roles-test.ts
import { createNewGame } from '../src/game/newGame';
import { leagueClubs } from '../src/game/season';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { onPitch } from '../src/engine/match/state';
import { ROLES } from '../src/engine/tacticRoles';
import { ROLE_TEXT } from '../src/data/ticker/roles';

let seed = 7;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const g = createNewGame({
  managedClubId: 'mgl',
  manager: { name: 'T', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
const clubs = leagueClubs(g, Object.keys(g.leagues)[0]);
const NEW = ['sch', 'av_inv', 'iv_halb', 'iv_komp', 'dm_abk', 'zm_box', 'zm_halb', 'am_def', 'om_press', 'raum', 'ms_f9', 'ms_press'];
let fail = 0;
const check = (ok: boolean, msg: string) => { console.log(`${ok ? 'OK  ' : 'FEHL'} ${msg}`); if (!ok) fail++; };
for (const id of NEW) {
  check(!!ROLES.find((r) => r.id === id), `Rolle ${id} vorhanden`);
  check((ROLE_TEXT[`role_${id}`]?.length ?? 0) >= 10, `Rolle ${id}: ≥ 10 Sätze (${ROLE_TEXT[`role_${id}`]?.length ?? 0})`);
}
for (const year of [1980, 2020]) {
  setEraYear(year);
  const count: Record<string, number> = {};
  let all = 0, threeBad = 0;
  for (let i = 0; i < 40; i++) {
    const h = clubs[i % clubs.length], a = clubs[(i * 7 + 3) % clubs.length];
    if (h === a) continue;
    const sim = new MatchSim(h, a, g.players, { year, seed: i * 31 + year, humanClubIds: [] });
    sim.step(); sim.step();
    for (const t of [sim.home, sim.away]) {
      const ps = onPitch(t);
      const cbs = ps.filter((m) => m.pos === 'IV' || m.pos === 'LIB').length;
      for (const m of ps) {
        all++;
        if (m.role) count[m.role] = (count[m.role] ?? 0) + 1;
        if ((m.role === 'sch' || m.role === 'iv_halb') && cbs < 3) threeBad++;
      }
    }
  }
  const nNew = NEW.reduce((s, k) => s + (count[k] ?? 0), 0);
  console.log(year, 'neue Rollen', `${((nNew / all) * 100).toFixed(1)} %`, NEW.filter((k) => count[k]).map((k) => `${k} ${count[k]}`).join(' · '));
  check(threeBad === 0, `${year}: Dreierketten-Rollen nur mit drei IV (${threeBad})`);
  if (year === 1980) check(!count.ms_f9 && !count.raum && !count.zm_halb, '1980: keine modernen Rollen');
  else check(nNew / all < 0.3, '2020: neue Rollen unter 30 %');
}
console.log(fail ? `${fail} Fehler` : 'Alle Prüfungen bestanden');
process.exit(fail ? 1 : 0);
