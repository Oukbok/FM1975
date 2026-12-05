// Spielerberater als Personen ohne UI:  npm run test:agents
// 1) Pool je Epoche: 1975 Anwälte/Manager, nach Bosman Berater/Agenturen, ab 2010 Superberater (auch durch Aufstieg).
// 2) Zuordnung: Spitzenspieler landen öfter bei Superberatern; eigene Spieler werden fest gebunden.
// 3) Wirkung: Provision/Forderung nach Art und Gier, Verhältnis zu dir senkt bzw. erhöht die Forderung.
// 4) Zerrüttetes Verhältnis zu einem Superberater → Absage; Spielstand bleibt JSON-tauglich und fest.
import { createNewGame } from '../src/game/newGame';
import { activeAgents, agentBlocks, agentFor, agentTerms, bindAgent, ensureAgents, noteAgent } from '../src/game/agents';
import { wishesFor } from '../src/game/playerWishesGame';
import { refusalFor } from '../src/game/transferRefusal';
import { Game } from '../src/game/state';

let seed = 23;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) fails++; console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); };
function fresh(): Game {
  return createNewGame({
    managedClubId: 'mgl',
    manager: { name: 'Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
  });
}
const kinds = (g: Game) => {
  const c: Record<string, number> = {};
  for (const a of activeAgents(g.agents!)) c[a.kind] = (c[a.kind] ?? 0) + 1;
  return c;
};

// ---------------------------------------------------------------- 1) Pool
const g = fresh();
g.calendar.currentDate = '1975-08-01';
ensureAgents(g);
let k = kinds(g);
console.log('1975', JSON.stringify(k));
ok((k.anwalt ?? 0) >= 5 && !k.berater && !k.super, '1975: nur Anwälte und wenige Manager');
const players = Object.values(g.players).filter((p) => !p.isYouth);
const with75 = players.filter((p) => agentFor(g, p)).length / players.length;
console.log(`1975 mit Berater: ${(with75 * 100).toFixed(0)} %`);
ok(with75 < 0.25, '1975: kaum ein Spieler hat einen Berater');
const names75 = activeAgents(g.agents!).map((a) => a.name).join(',');

g.calendar.currentDate = '1997-08-01';
ensureAgents(g);
k = kinds(g);
console.log('1997', JSON.stringify(k));
ok((k.berater ?? 0) >= 25 && (k.agentur ?? 0) >= 5, '1997: nach Bosman viele Berater und erste Agenturen');
const with97 = players.filter((p) => agentFor(g, p)).length / players.length;
console.log(`1997 mit Berater: ${(with97 * 100).toFixed(0)} %`);
ok(with97 > 0.7, '1997: fast jeder Profi hat einen Berater');

g.calendar.currentDate = '2020-08-01';
ensureAgents(g);
k = kinds(g);
console.log('2020', JSON.stringify(k));
ok(k.super === 5 && !k.anwalt && !k.manager, '2020: fünf Superberater, keine Anwälte/Manager mehr');
ok(activeAgents(g.agents!).some((a) => a.kind === 'super' && a.since < 2010), 'Mindestens ein Superberater ist aus einem früheren Berater aufgestiegen');
ok(g.agents!.list.length < 140, `Pool bleibt klein (${g.agents!.list.length} Einträge inkl. Rentner)`);

// ---------------------------------------------------------------- 2) Zuordnung
const top = players.filter((p) => p.overall >= 82);
const low = players.filter((p) => p.overall <= 65);
const share = (list: typeof players) => list.filter((p) => agentFor(g, p)?.kind === 'super').length / Math.max(1, list.length);
console.log(`Superberater-Anteil: Spitze ${(share(top) * 100).toFixed(0)} % (${top.length}), Breite ${(share(low) * 100).toFixed(0)} % (${low.length})`);
ok(share(low) === 0 && (top.length === 0 || share(top) > 0.1), 'Superberater vertreten nur Spitzenspieler');
const own = g.clubs[g.managedClubId];
const mine = own.playerIds.map((id) => g.players[id]).find((p) => p && agentFor(g, p))!;
ok(!!mine && g.agents!.clients[mine.id] === agentFor(g, mine)!.id, 'Eigene Spieler sind fest an ihren Berater gebunden');

// ---------------------------------------------------------------- 3) Wirkung
const sup = activeAgents(g.agents!).find((a) => a.kind === 'super')!;
const ber = activeAgents(g.agents!).find((a) => a.kind === 'berater')!;
const ts = agentTerms(sup, 2020, false, 'transfer', 0.5), tb = agentTerms(ber, 2020, false, 'transfer', 0.5);
console.log(`Provision Super ${(ts.feeShare * 100).toFixed(1)} %, Berater ${(tb.feeShare * 100).toFixed(1)} %; Forderung ${ts.askF.toFixed(2)} / ${tb.askF.toFixed(2)}`);
ok(ts.feeShare > tb.feeShare * 1.3, 'Superberater kassiert deutlich mehr Provision');
const target = Object.values(g.players).filter((p) => p.clubId !== own.id && g.clubs[p.clubId] && !p.isYouth && agentFor(g, p))
  .sort((a, b) => b.overall - a.overall)[5];
const a = bindAgent(g, target)!;
a.rel = 80;
const good = wishesFor(g, target, own).demand;
a.rel = -80;
const bad = wishesFor(g, target, own).demand;
console.log(`Forderung bei gutem/schlechtem Verhältnis: ${good.ask} / ${bad.ask}, Provision ${good.agentFee} / ${bad.agentFee}`);
ok(good.ask < bad.ask && good.agentFee < bad.agentFee, 'Gutes Verhältnis senkt Forderung und Provision');
a.rel = 0;
noteAgent(g, a, 500, 'Test');
ok(a.rel === 100 && a.log!.length === 1, 'Verhältnis bleibt in −100 … +100, Ereignis gemerkt');

// ---------------------------------------------------------------- 4) Absage, Spielstand
const supClient = Object.values(g.players).find((p) => p.clubId !== own.id && g.clubs[p.clubId] && agentFor(g, p)?.kind === 'super');
if (supClient) {
  const sa = bindAgent(g, supClient)!;
  sa.rel = -80;
  ok(!!agentBlocks(g, supClient), 'Zerrüttetes Verhältnis zu einem Superberater blockiert');
  const r = refusalFor(g, supClient, g.clubs[supClient.clubId]);
  ok(!!r && r.reasons[0].includes(sa.name) && r.agentName === sa.name, 'Absage nennt den Berater mit Namen');
  sa.rel = 0;
} else ok(false, 'Kein Spieler bei einem Superberater gefunden');
const copy = JSON.parse(JSON.stringify(g.agents));
ok(copy.list.length === g.agents!.list.length, 'Beraterpool ist JSON-tauglich');
const g2 = fresh();
g2.calendar.currentDate = '1975-08-01';
ensureAgents(g2);
ok(activeAgents(g2.agents!).map((x) => x.name).join(',') === names75, 'Gleicher Start ergibt denselben Pool');

console.log(fails ? `\n${fails} Fehler` : '\nAlles OK');
process.exit(fails ? 1 : 0);
