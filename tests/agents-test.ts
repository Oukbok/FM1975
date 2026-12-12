// Spielerberater als Personen ohne UI:  npm run test:agents
// 1) Pool je Epoche: 1975 Anwälte/Manager, nach Bosman Berater/Agenturen, ab 2010 Superberater (auch durch Aufstieg).
// 2) Zuordnung: Spitzenspieler landen öfter bei Superberatern; eigene Spieler werden fest gebunden.
// 3) Wirkung: Provision/Forderung nach Art und Gier, Verhältnis zu dir senkt bzw. erhöht die Forderung.
// 4) Zerrüttetes Verhältnis zu einem Superberater → Absage; Spielstand bleibt JSON-tauglich und fest.
import { createNewGame } from '../src/game/newGame';
import { activeAgents, agentBlocks, agentFor, agentTerms, bindAgent, deskOf, ensureAgents, noteAgent, relOf } from '../src/game/agents';
import { agentOffersDaily, AGENT_OFFER, offerChance } from '../src/game/agentOffers';
import { agentBoost, agentTopics, holdAgentTalk, switchChance } from '../src/game/agentTalk';
import { chooseEventOption } from '../src/game/eventsGame';
import { CalendarEngine } from '../src/engine/calendar';
import { renewCtx } from '../src/game/contractTalk';
import { wishesFor } from '../src/game/playerWishesGame';
import { refusalFor } from '../src/game/transferRefusal';
import { Game } from '../src/game/state';
import { personOf } from '../src/game/person';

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
const ts = agentTerms(sup, 2020, 0, 'transfer', 0.5), tb = agentTerms(ber, 2020, 0, 'transfer', 0.5);
console.log(`Provision Super ${(ts.feeShare * 100).toFixed(1)} %, Berater ${(tb.feeShare * 100).toFixed(1)} %; Forderung ${ts.askF.toFixed(2)} / ${tb.askF.toFixed(2)}`);
ok(ts.feeShare > tb.feeShare * 1.3, 'Superberater kassiert deutlich mehr Provision');
const target = Object.values(g.players).filter((p) => p.clubId !== own.id && g.clubs[p.clubId] && !p.isYouth && agentFor(g, p))
  .sort((a, b) => b.overall - a.overall)[5];
const a = bindAgent(g, target)!;
deskOf(g).rel[a.id] = 80;
const good = wishesFor(g, target, own).demand;
deskOf(g).rel[a.id] = -80;
const bad = wishesFor(g, target, own).demand;
console.log(`Forderung bei gutem/schlechtem Verhältnis: ${good.ask} / ${bad.ask}, Provision ${good.agentFee} / ${bad.agentFee}`);
ok(good.ask < bad.ask && good.agentFee < bad.agentFee, 'Gutes Verhältnis senkt Forderung und Provision');
deskOf(g).rel[a.id] = 0;
noteAgent(g, a, 500, 'Test');
ok(relOf(g, a) === 100 && deskOf(g).log[a.id].length === 1 && !('rel' in a), 'Verhältnis bleibt in −100 … +100, Ereignis gemerkt');

// ---------------------------------------------------------------- 4) Absage, Spielstand
const supClient = Object.values(g.players).find((p) => p.clubId !== own.id && g.clubs[p.clubId] && agentFor(g, p)?.kind === 'super');
if (supClient) {
  const sa = bindAgent(g, supClient)!;
  deskOf(g).rel[sa.id] = -80;
  ok(!!agentBlocks(g, supClient), 'Zerrüttetes Verhältnis zu einem Superberater blockiert');
  const r = refusalFor(g, supClient, g.clubs[supClient.clubId]);
  ok(!!r && r.reasons[0].includes(sa.name) && r.agentName === sa.name, 'Absage nennt den Berater mit Namen');
  deskOf(g).rel[sa.id] = 0;
} else ok(false, 'Kein Spieler bei einem Superberater gefunden');
const copy = JSON.parse(JSON.stringify(g.agents));
ok(copy.list.length === g.agents!.list.length, 'Beraterpool ist JSON-tauglich');
const g2 = fresh();
g2.calendar.currentDate = '1975-08-01';
ensureAgents(g2);
ok(activeAgents(g2.agents!).map((x) => x.name).join(',') === names75, 'Gleicher Start ergibt denselben Pool');

// ---------------------------------------------------------------- 5) Teil 2
// Alte Stände (Teil 1): Verhältnis am Berater → Schreibtisch des Managers.
{
  const g3 = fresh();
  g3.calendar.currentDate = '2000-08-01';
  const w3 = ensureAgents(g3);
  (w3.list[0] as any).rel = -33; (w3.list[0] as any).log = [{ d: '2000-01-01', delta: -33, text: 'alt' }];
  delete w3.desks;
  g3.calendar.currentDate = '2001-08-01';
  ensureAgents(g3);
  ok(deskOf(g3).rel[w3.list[0].id] === Math.round(-33 * 0.85) && !('rel' in w3.list[0]), 'Altes Verhältnis zieht in den Schreibtisch um (und kühlt ab)');
}
// Angebote: selten, im Fenster, nur echte Verstärkungen.
{
  const g4 = fresh();
  const own4 = g4.clubs[g4.managedClubId];
  own4.finances.transferBudget = 30_000_000; own4.finances.wageBudget = 5_000_000;
  let d = '2005-06-01';
  while (d < '2005-09-01') { g4.calendar.currentDate = d; agentOffersDaily(g4, d); d = CalendarEngine.addDays(d, 1); }
  const offers = personOf(g4).messages.filter((m) => m.eventRef?.type === AGENT_OFFER);
  console.log(`Sommer 2005: ${offers.length} Angebote – ${offers.map((m) => `${m.date} ${m.subject}`).join(' | ')}`);
  ok(offers.length >= 1 && offers.length <= 6, 'Ein Sommerfenster bringt wenige Angebote (1–6)');
  ok(offerChance(g4, 2005, 3) < offerChance(g4, 2005, 0) * 0.5, 'Jedes Angebot senkt die Chance auf weitere');
  const m0 = offers[offers.length - 1];
  if (m0) {
    const p = g4.players[m0.eventRef!.playerId!];
    const txt = chooseEventOption(g4, m0, 'gespraech');
    ok(!!personOf(g4).transferTalks?.some((t) => t.playerId === p.id) || /nicht|Sperre|Fenster/.test(txt), `Angebot annehmen startet das Gespräch (${txt.slice(0, 80)})`);
  }
  const quiet = fresh();
  quiet.calendar.currentDate = '1980-07-07';
  agentOffersDaily(quiet, '1980-07-07');
  ok(!personOf(quiet).messages.some((m) => m.eventRef?.type === AGENT_OFFER), 'Vor 1988 keine Angebote');
  // Heilen: zerrüttet → monatlich +2.
  const a4 = activeAgents(g4.agents!)[0];
  deskOf(g4).rel[a4.id] = -70;
  g4.calendar.currentDate = '2005-10-01';
  agentOffersDaily(g4, '2005-10-01');
  ok(relOf(g4, a4) === -68, 'Zerrüttetes Verhältnis heilt langsam');
}
// Beraterwechsel im Spielergespräch.
{
  let switched = false, refused = false;
  for (let i = 0; i < 6 && !(switched && refused); i++) {
    const g5 = fresh();
    g5.calendar.currentDate = `2008-10-${String(6 + i).padStart(2, '0')}`;
    const own5 = g5.clubs[g5.managedClubId];
    const p = own5.playerIds.map((id) => g5.players[id]).filter((x) => x && !x.isYouth && agentFor(g5, x))[i];
    const old = agentFor(g5, p)!;
    old.gier = 40; old.serioes = 90;
    const lo = switchChance(g5, p.id);
    old.gier = 95; old.serioes = 20;
    p.contract.talks = { season: '2008', attempts: 0, blockedUntil: '2008-12-31' };
    if (i === 0) {
      ok(agentTopics(g5, p.id).length === 1, 'Thema „Berater wechseln“ erscheint bei gierigem Berater/gesperrtem Gespräch');
      ok(switchChance(g5, p.id) > lo, 'Gieriger Berater → höhere Chance');
    }
    const res = holdAgentTalk(g5, p.id);
    console.log(`Beraterwechsel ${p.lastName}: ${res.text} [${res.effects.join('; ')}]`);
    if (res.success && !switched) {
      switched = true;
      ok(agentFor(g5, p)!.id !== old.id && !p.contract.talks?.blockedUntil && agentBoost(g5, p.id), 'Neuer Berater, Gespräch wieder offen, Bonus aktiv');
      ok(relOf(g5, old) < 0, 'Alter Berater ist verärgert');
      ok(renewCtx(g5, p).ctx.startPatience > 0, 'Verlängerung mit Bonus möglich');
      ok(agentTopics(g5, p.id).length === 0, 'Nach einem Wechsel ein Jahr kein neues Thema');
    } else if (!res.success && !refused) {
      refused = true;
      ok(res.ok && relOf(g5, old) < 0 && !!p.contract.talks?.blockedUntil, 'Abgelehnt: Berater erfährt davon, Sperre bleibt');
    }
  }
  ok(switched, 'Mindestens ein Spieler nimmt den Rat an');
}

console.log(fails ? `\n${fails} Fehler` : '\nAlles OK');
process.exit(fails ? 1 : 0);
