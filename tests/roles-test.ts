// Rollen im Kader ohne UI (Wunsch Pascal: Rollen-Forderung in der Verhandlung,
// Messung über die Saison, Zufriedenheit, Folgen, Migration; Jugend-/Profivertrag).
//   npm run test:roles [saisons]   (Standard 1; Bilanz der Zufriedenheit je Saison)
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { startNextSeason } from '../src/game/season';
import { CalendarEngine } from '../src/engine/calendar';
import {
  deriveRole, ROLE_DEF, roleDemand, rolePoints, roleSatTarget, roleShare, roleVerdict, squadSpot, type RoleDemandIn, type RoleKey,
} from '../src/engine/squadRoles';
import { buildDemand, counterOffer, packageValue } from '../src/engine/contractNegotiation';
import { ensureRoles, migrateRoles, roleDemandFor, rolePromiseStatus, setRole, aiRoleMissed } from '../src/game/squadRolesGame';
import { renewCtx } from '../src/game/contractTalk';
import { youthOptionFor, signAsYouth } from '../src/game/youthContract';
import { minorBlockerAt } from '../src/game/talentTransfer';
import { holdRoleTalk, roleTopics } from '../src/game/roleTalk';
import { roleChangeChecks } from './role-change-checks';
import { trustOf } from '../src/game/promises';
import { giveSeasonPromises, pendingSeasonPromises } from '../src/game/seasonPromisesGame';
import type { Game } from '../src/game/state';
import { autoFillLineup } from '../src/engine/lineupAI';
import type { Player } from '../src/types';
import { personOf } from '../src/game/person';

let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function fail(msg: string): never { console.error('FEHLER:', msg); process.exit(1); }
const expect = (cond: unknown, msg: string) => { if (!cond) fail(msg); };
const pct = (x: number) => `${Math.round(x * 100)} %`;

// ---------------------------------------------------------------- 1) Rechnung
const mk = (id: string, ov: number, pos: string) => ({ id, overall: ov, naturalPosition: pos as Player['naturalPosition'], lastName: id });
const squad = [mk('a', 80, 'MS'), mk('b', 78, 'MS'), mk('c', 70, 'ZM'), mk('d', 71, 'ZM'), mk('e', 69, 'ZM'), mk('f', 72, 'IV'), mk('g', 72, 'IV'), mk('h', 70, 'TW'), mk('i', 70, 'RV'), mk('j', 70, 'LV'), mk('k', 70, 'RA'), mk('l', 70, 'LA')];
const pe = { ehrgeiz: 50, loyalitaet: 50, geld: 50, rampenlicht: 50 };
const dem = (p: { overall: number; pos: string; age?: number }, x: Partial<RoleDemandIn> = {}) => {
  const me = mk('me', p.overall, p.pos);
  return roleDemand({ age: p.age ?? 26, overall: p.overall, pot: p.overall, spot: squadSpot(me, squad), pe, ...x });
};
// Konkurrenz: Zwei stärkere Stürmer → er akzeptiert weniger; niemand stärker → Stammspieler; klar besser → Starspieler.
const weakST = dem({ overall: 72, pos: 'MS' });
const topST = dem({ overall: 79, pos: 'MS' });
const starST = dem({ overall: 88, pos: 'MS' });
console.log(`Stürmer 72 hinter a/b: will ${weakST.want}, nimmt ${weakST.min} | Stürmer 79: ${topST.want} | Stürmer 88: ${starST.want}`);
console.log(`  Gründe: ${weakST.reasons[0]}`);
expect(['rotation', 'sub', 'backup'].includes(weakST.want), 'Mit zwei stärkeren Stürmern fordert er trotzdem einen Stammplatz');
expect(/a und b/.test(weakST.reasons[0]), 'Grund nennt die Konkurrenz nicht');
expect(topST.want === 'key' || topST.want === 'star', `Stürmer 79 sollte mindestens Stammspieler fordern (${topST.want})`);
const midST = dem({ overall: 76, pos: 'IV' });
expect(midST.want === 'key', `Innenverteidiger 76 (bester der Gruppe, knapp über der Elf) sollte Stammspieler fordern (${midST.want})`);
expect(starST.want === 'star', `Stürmer 88 sollte Starspieler fordern (${starST.want})`);
// Leistung: gute Saison → eine Stufe mehr.
const perfST = dem({ overall: 72, pos: 'MS' }, { perf: { games: 30, apps: 28, minShare: 0.75, rating: 6.6, when: 'Letzte Saison' } });
const ambST = dem({ overall: 77, pos: 'MS' }, { pe: { ...pe, ehrgeiz: 80 } });
console.log(`Gute Saison: ${weakST.want} → ${perfST.want} | Ehrgeiz 80 (77 hinter a): ${ambST.want}`);
expect(ROLE_DEF[perfST.want].need >= ROLE_DEF[weakST.want].need, 'Gute Leistung senkt die Forderung');
// Paketwert: mehr Rolle = mehr wert, unter der Untergrenze teuer.
const d0 = dem({ overall: 76, pos: 'IV' });
const pts = (r: RoleKey) => rolePoints(r, d0, 70);
console.log(`Rollenpunkte (fordert ${d0.want}, min ${d0.min}): Star ${pts('star').toFixed(1)}, Stamm ${pts('key').toFixed(1)}, Rotation ${pts('rotation').toFixed(1)}, Ersatz ${pts('backup').toFixed(1)}`);
expect(pts('star') > 0 && pts('key') === 0 && pts('rotation') < 0 && pts('backup') < pts('rotation') - 8, 'Rollenpunkte haben nicht die erwartete Ordnung');
// Zufriedenheit: zu wenig Spielzeit → unzufrieden, Konkurrenz mildert (ohne Zusage), schwache Noten auch.
const sat = (minShare: number, x: Partial<Parameters<typeof roleSatTarget>[0]> = {}) => roleSatTarget({ role: 'key', share: { avail: 20, games: 20, minShare, startShare: minShare, apps: 20 }, rating: 5.2, rated: 15, base: 'key', promised: false, pe: { ehrgeiz: 50, loyalitaet: 50 }, age: 26, ...x }).value;
console.log(`Zufriedenheit Stammspieler: 70 % → ${sat(0.7)}, 50 % → ${sat(0.5)}, 20 % → ${sat(0.2)}; 20 % mit Konkurrenz → ${sat(0.2, { base: 'sub' })}, mit Zusage → ${sat(0.2, { base: 'sub', promised: true })}; Note 3,9 → ${sat(0.2, { rating: 3.9 })}`);
expect(sat(0.7) > 65 && sat(0.5) < 60 && sat(0.2) < 35, 'Zufriedenheit folgt der Spielzeit nicht');
expect(sat(0.2, { base: 'sub' }) > sat(0.2) && sat(0.2, { base: 'sub', promised: true }) < sat(0.2, { base: 'sub' }), 'Konkurrenz/Zusage wirken nicht');
expect(sat(0.2, { rating: 3.9 }) > sat(0.2), 'Schwache Leistung macht nicht einsichtiger');
// Ersatzspieler (meist außerhalb des Spieltagskaders, Wunsch Pascal 11/2026) erwarten wenig: ganz ohne
// Einsatz nicht zufrieden („geht so“), unzufrieden nur mit Ehrgeiz.
const noAppsOf = (ehrgeiz: number) => roleSatTarget({ role: 'backup', share: { avail: 25, games: 25, minShare: 0, startShare: 0, apps: 0 }, rating: 0, rated: 0, base: 'backup', promised: false, pe: { ehrgeiz, loyalitaet: 50 }, age: 27 }).value;
const noApps = noAppsOf(50), noAppsAmb = noAppsOf(85);
console.log(`Ersatzspieler ohne Einsatz: ${noApps}, ehrgeizig ${noAppsAmb}`);
expect(noApps < 60 && noApps >= 40, `Ersatzspieler ohne einen Einsatz: ${noApps} (erwartet „geht so“)`);
expect(noAppsAmb < 45, `Ehrgeiziger Ersatzspieler ohne Einsatz bleibt zufrieden (${noAppsAmb})`);
expect(roleVerdict('key', { avail: 30, games: 32, minShare: 0.55, startShare: 0.6, apps: 25 }) === 'kept' && roleVerdict('key', { avail: 30, games: 32, minShare: 0.4, startShare: 0.4, apps: 20 }) === 'missed'
  && roleVerdict('star', { avail: 4, games: 34, minShare: 0, startShare: 0, apps: 0 }) === 'excused', 'Saisonbilanz (Toleranz/entschuldigt) falsch');
expect(deriveRole({ age: 19, overall: 60, pot: 80 }, squadSpot(mk('y', 60, 'ZM'), squad)) === 'prospect', 'Junges Talent wird kein Perspektivspieler');
console.log('Rechnung: Konkurrenz, Leistung, Charakter, Paketwert, Zufriedenheit, Bilanz – ok');

// ---------------------------------------------------------------- 2) Spielablauf
const g: Game = createNewGame({
  managedClubId: 'fra',
  manager: { name: 'Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
(g as any).simAutoManage = true;
const club = g.clubs[g.managedClubId];
const own = () => club.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p && !p.isYouth);
expect(own().every((p) => p.role), 'Nicht jeder eigene Spieler hat zum Start eine Rolle');
const dist = (ps: Player[]) => Object.entries(ps.reduce((m, p) => { m[p.role!.r] = (m[p.role!.r] ?? 0) + 1; return m; }, {} as Record<string, number>)).map(([k, v]) => `${ROLE_DEF[k as RoleKey].short} ${v}`).join(', ');
console.log(`Rollen zum Start: ${dist(own())}`);

// Verhandlung: Rolle in der Verlängerung.
const starter = own().sort((a, b) => b.overall - a.overall)[1];
const { ctx } = renewCtx(g, starter);
expect(!!ctx.role, 'Verlängerung ohne Rollen-Forderung');
const d = buildDemand(starter, ctx);
expect(d.keys.includes('role') && d.ask.role === ctx.role!.want, 'Rolle fehlt in den Vertragspunkten');
const lowRole = { ...d.fair, role: 'backup' as RoleKey };
const highRole = { ...d.fair, role: 'star' as RoleKey };
const cLow = counterOffer(lowRole, d.ask, d, ctx, d.reservation, 1);
const vLow = packageValue(lowRole, d, ctx), vHigh = packageValue(highRole, d, ctx), vFair = packageValue(d.fair, d, ctx);
console.log(`Verlängerung ${starter.fullName}: fordert ${ctx.role!.want} (min ${ctx.role!.min}); Wert Ersatz ${Math.round(vLow)} < fair ${Math.round(vFair)} ≤ Star ${Math.round(vHigh)}; Gegenangebot auf Ersatz-Rolle → ${cLow.role}`);
expect(vLow < vFair && vHigh >= vFair, 'Rolle wirkt nicht auf den Paketwert');
expect(cLow.role !== 'backup' || cLow.wage > d.fair.wage, 'Zu kleine Rolle wird weder abgelehnt noch über das Gehalt ausgeglichen');

// Zusagen: Ersatzspieler bekommt „Starspieler“ zugesagt (wird nicht spielen), bester Spieler „Stammspieler“.
const bench = own().filter((p) => p.naturalPosition !== 'TW').sort((a, b) => a.overall - b.overall)[0];
const best = own().filter((p) => p.naturalPosition !== 'TW').sort((a, b) => b.overall - a.overall)[0];
setRole(g, bench, 'star', 'neg');
setRole(g, best, 'key', 'neg');
const trust0 = trustOf(g);

// Rollengespräch
const topics = roleTopics(g, bench.id);
console.log(`Gesprächsthemen ${bench.lastName}: ${topics.map((t) => t.kind).join(', ') || 'keine'}`);

const seasons = Number(process.argv[2] ?? 1);
for (let s = 0; s < seasons; s++) {
  let guard = 0;
  let midSat: number[] = [];
  while (!CalendarEngine.isSeasonOver(g.calendar)) {
    processDay(g, HEADLESS_UI);
    if (pendingSeasonPromises(g)) giveSeasonPromises(g, []);
    // Ein Manager, der jede Woche seine beste Elf aufstellt (das Autopilot-Spiel behält sonst die Startaufstellung).
    if (new Date(`${g.calendar.currentDate}T00:00:00Z`).getUTCDay() === 5 && club.tactics) club.tactics = autoFillLineup(club, g.players, club.tactics);
    if (g.calendar.currentDate.slice(5) === '01-15') midSat = own().map((p) => p.role?.sat ?? 60);
    if (++guard > 1000) fail(`Saison endet nicht (${g.calendar.currentDate})`);
  }
  const ps = own();
  const leagueGames = g.fixtures.filter((m) => m.result && (m.homeClubId === club.id || m.awayClubId === club.id)).length;
  const counted = Math.max(...ps.map((p) => p.role?.c[0] ?? 0));
  const unhappy = ps.filter((p) => (p.role?.sat ?? 60) < 40).length;
  const out = ps.filter((p) => p.role?.out === g.season).length;
  const kept = ps.filter((p) => p.role?.h?.at(-1)?.[5] === 1).length, missed = ps.filter((p) => (p.role?.h?.at(-1)?.[5] ?? 0) >= 2).length;
  console.log(`Saison ${g.season}: Ligaspiele ${leagueGames}, gezählte Vereinsspiele ${counted}; unzufrieden (<40) ${unhappy}/${ps.length}, Wechselwunsch ${out}, Bilanz erfüllt ${kept}/verfehlt ${missed}; Mitte Januar Ø ${Math.round(midSat.reduce((a, b) => a + b, 0) / Math.max(1, midSat.length))}`);
  if (process.env.DBG) for (const p of ps) { const sh = roleShare(p.role!.c); console.log(`    ${p.lastName.padEnd(14)} ${p.age} ov ${p.overall} ${p.naturalPosition.padEnd(3)} ${ROLE_DEF[p.role!.r].short.padEnd(8)} ${p.role!.src} min ${pct(sh.minShare)} start ${pct(sh.startShare)} avail ${sh.avail}/${sh.games} sat ${p.role!.sat}`); }
  expect(counted >= leagueGames && counted <= leagueGames + 15, `Gezählte Vereinsspiele (${counted}) passen nicht zu den Ligaspielen (${leagueGames})`);
  expect(unhappy <= Math.ceil(ps.length * 0.35), `Zu viele Unzufriedene (${unhappy}/${ps.length})`);
  if (s === 0) {
    for (const p of [bench, best].filter((x) => x.clubId === club.id)) {
      const sh = roleShare(p.role!.c);
      console.log(`  ${p.fullName} (${ROLE_DEF[p.role!.r].label}, Zusage): ${pct(sh.minShare)} der Minuten, Zufriedenheit ${p.role!.sat}, Bilanz ${['entschuldigt', 'erfüllt', 'verfehlt', 'verfehlt'][p.role!.h!.at(-1)![5]]}, Stand ${rolePromiseStatus(g, p)?.s}`);
    }
    if (bench.clubId === club.id) expect(bench.role!.h!.at(-1)![5] === 2 || bench.role!.h!.at(-1)![5] === 0, 'Gebrochene Starspieler-Zusage nicht als verfehlt gewertet');
    if (best.clubId === club.id && !best.injury) expect(best.role!.h!.at(-1)![5] !== 2 || roleShare(best.role!.c).avail < 8, 'Gehaltene Stammspieler-Zusage als verfehlt gewertet');
    expect(trustOf(g) < trust0 + 3 || bench.clubId !== club.id, 'Gebrochene Zusage kostet keine Glaubwürdigkeit');
    expect(personOf(g).messages.some((m) => /Zusage nicht gehalten|erinnert an die zugesagte Rolle/.test(m.subject)), 'Keine Nachricht zur verfehlten Zusage');
  }
  startNextSeason(g);
  processDay(g, HEADLESS_UI);
  expect(own().every((p) => p.role && p.role.season === g.season && p.role.c[0] <= 2), 'Messung beginnt in der neuen Saison nicht neu');
}

// Gespräch über die Rolle: „Rolle erklären“ (bei Unzufriedenen) + „Rolle verändern“ (Rolle → Begründung).
const talkP = own().find((p) => roleTopics(g, p.id).some((t) => t.kind === 'rolle_klar'));
if (talkP) {
  const r = holdRoleTalk(g, talkP.id, 'rolle_klar');
  console.log(`Rollengespräch ${talkP.lastName} (erklären): ${r.text} | ${r.effects.join(', ')}`);
  expect(r.ok, 'Rollengespräch nicht geführt');
}
roleChangeChecks(g, own, expect);

// KI: Leistungsträger ohne Spielzeit will weg.
const ai = Object.values(g.clubs).find((c) => c.id !== club.id && c.playerIds.length > 15)!;
const aiSquad = ai.playerIds.map((id) => g.players[id]).filter(Boolean) as Player[];
const star = [...aiSquad].sort((a, b) => b.overall - a.overall)[0];
const keep = { m: star.development.recentMinutes, pe: star.persona && { ...star.persona } };
star.development.recentMinutes = 0;
if (star.persona) star.persona.ehrgeiz = 70;
expect(star.age < 22 || star.age > 31 || !!star.injury || aiRoleMissed(star, aiSquad), `KI: Leistungsträger ohne Spielzeit will nicht weg (${star.age} J., verletzt ${!!star.injury})`);
star.development.recentMinutes = keep.m; if (keep.pe) star.persona = keep.pe;
const listed = Object.values(g.clubs).filter((c) => c.id !== club.id).reduce((n, c) => n + c.playerIds.filter((id) => g.players[id]?.transferListed).length, 0);
console.log(`KI: Spieler auf Transferlisten ${listed}`);

// Migration: alte Spielstände ohne Rollen.
for (const p of own()) delete p.role;
migrateRoles(g);
expect(own().every((p) => p.role?.src === 'auto'), 'Migration vergibt keine Rollen');
ensureRoles(g);

// ---------------------------------------------------------------- 3) Jugend-/Profivertrag, Altersgrenzen
const youngPool = Object.values(g.players).filter((p) => p.clubId !== club.id && !p.isYouth && p.age >= 16 && p.age <= 18);
const yo = youngPool.map((p) => ({ p, o: youthOptionFor(g, p, club) })).filter((x) => x.o);
console.log(`Junge Spieler 16–18 anderer Vereine: ${yo.length}; wollen Jugend ${yo.filter((x) => x.o!.want === 'youth').length}, Profi ${yo.filter((x) => x.o!.want === 'pro').length}, beides ${yo.filter((x) => x.o!.want === 'either').length}`);
if (yo.length) {
  const x = yo[0];
  console.log(`  ${x.p.fullName} (${x.p.age}, Stärke ${x.p.overall}): Jugendgehalt ${x.o!.fair}, bis ${x.o!.maxYears} J. – ${x.o!.reasons[0]}`);
  const p = x.p;
  const from = g.clubs[p.clubId];
  from.playerIds = from.playerIds.filter((id) => id !== p.id);
  p.clubId = club.id; club.playerIds.push(p.id);
  signAsYouth(g, p, club, g.calendar.currentDate);
  expect(!!g.youthPlayers[p.id] && !g.players[p.id] && club.youthPlayerIds.includes(p.id) && !club.playerIds.includes(p.id) && p.isYouth, 'Jugendvertrag: Spieler nicht in der eigenen Jugend');
}
expect(/^Unter 16 – kein Vertrag möglich/.test(minorBlockerAt(g, 15, ai.id) ?? ''), 'Grund „Unter 16“ fehlt');
expect(minorBlockerAt(g, 17, ai.id) === null, '17-Jähriger im Inland gesperrt');
const demand = roleDemandFor(g, own()[0], club);
expect(!!demand.want, 'roleDemandFor ohne Ergebnis');
console.log('Rollen-Test bestanden.');
