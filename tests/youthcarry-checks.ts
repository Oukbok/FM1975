// Jugend bei Auf- und Abstieg (game/youthCarry.ts; Teil von `npm run test:worldyouth`):
//   echter Saisonwechsel (Aufsteiger Sim → voll, Absteiger voll → Sim), Zählung je Verein vorher/nachher,
//   Identität (Name/Jahrgang/Position/Stärke/Potenzial), keine doppelten IDs, Bericht/Beobachtung/Auftrag ziehen mit,
//   Rückweg voll → Sim → voll mit Kindern unter 15, DDR-Verein ohne Weltkader, Speichern/Laden.
import { startNextSeason } from '../src/game/season';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { buildProClub } from '../src/data/generate';
import { worldYouthKids, worldYouthOf, youthAsWP } from '../src/game/worldYouth';
import { adoptWorldYouth, youthToWorld } from '../src/game/youthCarry';
import { WP_FIELD as W } from '../src/game/worldPool';
import type { Game } from '../src/game/state';
import type { Player } from '../src/types';
import { personOf } from '../src/game/person';

type Ok = (c: boolean, msg: string) => void;
const key = (first: string, last: string, born: number, pos: string) => `${first} ${last}|${born}|${pos}`;

/** Alle Jugend-IDs (voll + Welt + unter 15) – jede nur einmal. */
function allYouthIds(g: Game): string[] {
  const out = Object.keys(g.youthPlayers);
  for (const a of Object.values(g.worldYouth?.c ?? {})) for (let i = 0; i < a.length; i += 3) out.push(`wy${a[i].toString(36)}`);
  for (const a of Object.values(g.worldYouth?.k ?? {})) for (let i = 0; i < a.length; i += 3) out.push(`wy${a[i].toString(36)}`);
  return out;
}
/** Identitäten der Weltjugend eines Vereins (Name|Jahrgang|Position → Stärke/Potenzial). */
function worldIds(g: Game, id: string): Map<string, { ov: number; pot: number; id: string }> {
  const m = new Map<string, { ov: number; pot: number; id: string }>();
  for (const e of [...worldYouthOf(g, id), ...worldYouthKids(g, id)]) {
    const w = youthAsWP(g, e, 'Deutschland');
    m.set(key(w[W.first], w[W.last], e.born, e.pos), { ov: e.ov, pot: e.pot, id: e.id });
  }
  return m;
}
const fullIds = (g: Game, cid: string) => {
  const m = new Map<string, { ov: number; pot: number; id: string; p: Player }>();
  for (const id of g.clubs[cid]?.youthPlayerIds ?? []) {
    const p = g.youthPlayers[id];
    if (p) m.set(key(p.firstName, p.lastName, Number(p.dateOfBirth.slice(0, 4)), p.naturalPosition), { ov: Math.round(p.overall), pot: Math.round(p.development.potentialAbility), id, p });
  }
  return m;
};

export function youthCarryChecks(mk: () => Game, ok: Ok): void {
  console.log('8. Jugend bei Auf- und Abstieg (echter Saisonwechsel)');
  const g = mk();
  const full0 = new Set(Object.keys(g.clubs).filter((id) => !id.startsWith('am') && !id.startsWith('w_')));
  const before = new Map<string, Map<string, { ov: number; pot: number; id: string }>>();
  for (const id of Object.keys(g.simClubs)) if (g.worldYouth!.c[id]) before.set(id, worldIds(g, id));
  const fullBefore = new Map([...full0].map((id) => [id, fullIds(g, id)]));
  // Verweise auf einen Weltjugendlichen eines Zweitligisten und einen Jugendspieler eines Erstligisten
  const refs: string[] = [];
  const refClub = new Map<string, string>();
  for (const [c, m] of before) { const v = [...m.values()][0]; if (v) { refs.push(v.id); refClub.set(v.id, c); } }
  for (const [c, m] of fullBefore) { const v = [...m.values()].find((x) => x.p.age >= 15 && x.p.age < 18); if (v) { refs.push(v.id); refClub.set(v.id, c); } }
  const listed = [...refs];
  personOf(g).scouting = { v: 1, jobs: [], reports: Object.fromEntries(refs.map((id) => [id, { k: 0.9, date: '1975-07-01' }])), queue: [] };
  personOf(g).watchLists = [{ id: 'std', name: 'Beobachtet', ids: [...refs] }];
  startNextSeason(g);
  const up = [...before.keys()].filter((id) => g.clubs[id] && !g.clubs[id].guest);
  const down = [...full0].filter((id) => !g.clubs[id] && g.simClubs[id]);
  ok(up.length > 0 && down.length > 0, `Aufsteiger ${up.join(', ')} · Absteiger ${down.join(', ')}`);
  // Aufsteiger: jede Weltjugend ist jetzt voller Jugendspieler mit gleicher Identität/Werten
  for (const id of up) {
    const was = before.get(id)!, now = fullIds(g, id);
    let same = 0, vals = 0;
    for (const [k, v] of was) { const n = now.get(k); if (n) { same++; if (n.ov === v.ov && n.pot === Math.max(v.ov, v.pot)) vals++; } }
    ok(same === was.size && vals === was.size, `${g.clubs[id].name}: ${was.size} Weltjugend → ${same} volle Jugendspieler, Werte gleich (${vals}), insgesamt ${now.size} mit jüngeren Jahrgängen`);
    ok(!g.worldYouth!.c[id] && !g.worldYouth!.k?.[id], `${g.clubs[id].name}: keine Weltjugend mehr`);
    ok([...now.values()].every((x) => x.p.isYouth && x.p.clubId === id && x.p.age >= 7 && x.p.age <= 19), 'gültige Jugendspieler (Alter 7–19, Verein, isYouth)');
  }
  // Absteiger: jeder Jugendspieler ist jetzt Weltjugend (unter 15 ruhen in k)
  for (const id of down) {
    const was = fullBefore.get(id)!, now = worldIds(g, id);
    // Werte: danach lief schon die Entwicklung der Weltjugend (worldPoolSeason) – Stärke nicht gesunken, Potenzial nahe.
    // Fehlende: mit 19 in den Profikader (Weltspieler) bzw. gegangen, sonst normale Abgänge (5 %).
    let same = 0, vals = 0, pros = 0, old = 0, gone = 0;
    for (const [k, v] of was) {
      const n = now.get(k);
      if (n) { same++; if (n.ov >= v.ov && Math.abs(n.pot - Math.max(v.ov, v.pot)) <= 4) vals++; continue; }
      if (g.worldPool!.p.some((w) => key(w[W.first], w[W.last], w[W.born], w[W.pos]) === k)) pros++;
      else if (v.p.age >= 18) old++; else gone++;
    }
    const kids = worldYouthKids(g, id).length;
    ok(same + pros + old + gone === was.size && gone <= Math.ceil(was.size * 0.15) && vals >= same * 0.8,
      `${g.simClubs[id].name}: ${was.size} Jugendspieler → Weltjugend ${same} (Werte entwickelt ${vals}, unter 15: ${kids}), Profis ${pros}, mit 19 weg ${old}, Abgang ${gone}; nach Auffüllen ${now.size}`);
  }
  const ids = allYouthIds(g);
  ok(new Set(ids).size === ids.length, `keine doppelten Jugend-IDs (${ids.length})`);
  const moved = refs.filter((id) => !personOf(g).scouting!.reports[id]);
  const newIds = Object.keys(personOf(g).scouting!.reports);
  ok(newIds.length === refs.length && personOf(g).watchLists![0].ids.length === refs.length, `Berichte/Beobachtung ziehen mit (${moved.length} neue IDs)`);
  const lost = personOf(g).watchLists![0].ids.filter((id) => !(g.youthPlayers[id] || ids.includes(id) || g.worldPool!.p.some((w) => w[W.id] === id)));
  console.log('  nicht mehr vorhanden:', lost.join(', ') || '–');
  // Übergänge: jede ID zieht mit; bei Vereinen ohne Übergang können 18-Jährige mit 19 gehen (wie bisher).
  const moving = new Set([...up, ...down]);
  const lostOrig = listed.filter((id, i) => lost.includes(personOf(g).watchLists![0].ids[i]) && moving.has(refClub.get(id)!));
  // Höchstens einer darf nach dem Übergang den normalen Abgang (5 % je Jugendjahr, worldYouthSeason) erwischt haben – je nach Zufallsfolge.
  ok(lostOrig.length <= 1, `beobachtete Spieler auf- und absteigender Vereine gibt es (bis auf zufällige Abgänge: ${lostOrig.length}; anderswo mit 19 gegangen: ${lost.length})`);

  console.log('9. Rückweg voll → Sim → voll, Kinder unter 15, Speichern/Laden');
  const cid = down[0];
  const sc = g.simClubs[cid];
  const kids0 = worldYouthKids(g, cid).length;
  const w0 = worldIds(g, cid);
  // eine Saison im Sim (Entwicklung, Kinder rücken mit 15 in die U17), dann Speichern/Laden
  const copy = JSON.parse(JSON.stringify(g)) as Game;
  prepareLoadedGame(copy);
  ok(worldIds(copy, cid).size === w0.size && worldYouthKids(copy, cid).length === kids0, 'Laden lässt die übernommene Jugend stehen');
  // zurück in die Spielerliga (wie season.ts 5a)
  const date = `${Number(g.season.slice(0, 4)) + 1}-07-01`;
  const club = buildProClub(sc, g.managedClubId, date, g.players, g.youthPlayers, 1);
  g.clubs[cid] = club;
  const gen = club.youthPlayerIds.length;
  const n = adoptWorldYouth(g, club, Number(date.slice(0, 4)));
  const back = fullIds(g, cid);
  let same = 0;
  for (const k of w0.keys()) if (back.has(k)) same++;
  ok(n === w0.size && same === w0.size, `${club.name}: ${n} zurück, Identität gleich (${same}); von ${gen} erzeugten füllen ${back.size - n} Lücken`);
  const agesNow = new Set([...back.values()].map((x) => x.p.age));
  ok([7, 8, 9, 10, 11, 12, 13, 14, 15, 16].every((a) => agesNow.has(a)), 'jeder Jahrgang 7–16 besetzt (Laden rüstet nichts nach)');
  const ids2 = allYouthIds(g);
  ok(new Set(ids2).size === ids2.length, 'keine doppelten IDs nach dem Rückweg');
  // DDR-Verein ohne Weltkader: Jugend wartet
  const ddr = Object.values(g.simClubs).find((s) => s.tier >= 100 && s.tier < 200);
  if (ddr) {
    const dc = buildProClub(ddr, g.managedClubId, date, g.players, g.youthPlayers, 1);
    const nn = dc.youthPlayerIds.length;
    youthToWorld(g, dc);
    for (const y of dc.youthPlayerIds) delete g.youthPlayers[y];
    const copy2 = JSON.parse(JSON.stringify(g)) as Game;
    prepareLoadedGame(copy2);
    const kept = worldYouthOf(copy2, ddr.id).length + worldYouthKids(copy2, ddr.id).length;
    ok(kept === nn, `DDR-Verein ${ddr.name} (Ebene ${ddr.tier}): ${kept} von ${nn} Jugendspielern bleiben ohne Weltkader`);
  }
}
