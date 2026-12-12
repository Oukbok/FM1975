// =============================================================================
// Starspieler-Menge beim Spielstart (npm run test:legends, Teil 3; Wunsch Pascal 11./12.12.2026):
// alle / die meisten / manche / keine vorgefertigten Starspieler. Weggelassene ersetzt ein erzeugter
// Star gleicher Stärke (game/starAmount.ts, starGen.ts `replaceDef`) – am Ende gleich viele Top- und
// Mittelklassespieler. Echte Kaderspieler bleiben immer.
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { LEGENDS, isCentury, legendById, legendGamePot } from '../src/data/legends';
import { defOfKey, legendsDaily } from '../src/game/legendsGame';
import { legendAllowed, REPL_PREFIX, STAR_AMOUNTS, type StarAmount } from '../src/game/starAmount';
import { replaceDef } from '../src/game/starGen';
import type { Game } from '../src/game/state';

let fails = 0;
const fail = (m: string) => { console.error('FEHLER:', m); fails++; };
const ok = (m: string) => console.log('  ok ', m);
const opts = (starAmount?: StarAmount) => ({ managedClubId: 'fra', manager: { name: 'T', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' }, difficulty: 'normal', realisticSquads: true, injuriesEnabled: true, speedMs: 0, ...(starAmount ? { starAmount } : {}) } as any);
const list = LEGENDS.filter((d) => !d.squad);

// 1) Auswahl nach Bedeutung
{
  const n = (a: StarAmount) => list.filter((d) => legendAllowed(a, d)).length;
  const all = n('all'), most = n('most'), some = n('some'), none = n('none');
  if (all !== list.length || none !== 0 || !(most > some && some > 0 && most < all)) fail(`Anteile: alle ${all}, meisten ${most}, manche ${some}, keine ${none}`);
  else ok(`Anteile: alle ${all}, die meisten ${most}, manche ${some}, keine 0`);
  const avg = (a: StarAmount, inc: boolean) => { const l = list.filter((d) => legendAllowed(a, d) === inc); return l.reduce((s, d) => s + (d.stars ?? 0), 0) / Math.max(1, l.length); };
  if (avg('some', true) <= avg('some', false) + 0.3) fail(`„manche“ nimmt nicht die größten: ${avg('some', true).toFixed(2)} vs. ${avg('some', false).toFixed(2)} Sterne`);
  else ok(`„manche“ = die größten (Ø ${avg('some', true).toFixed(2)} ★ gegenüber ${avg('some', false).toFixed(2)} ★ ersetzt)`);
  const c5 = list.filter((d) => isCentury(d) && !legendAllowed('some', d));
  if (c5.length) fail(`Jahrhunderttalente bei „manche“ ersetzt: ${c5.map((d) => d.id).join(', ')}`); else ok('Jahrhunderttalente bleiben bei „manche“');
  if (LEGENDS.some((d) => d.squad && !legendAllowed('none', d))) fail('Kaderspieler werden weggelassen'); else ok('Kaderspieler immer dabei');
}

// 2) Ersatz gleicher Stärke, fest je Salz
{
  let bad = 0, same = 0;
  for (const d of list.slice(0, 400)) {
    const r = replaceDef('|x', d), r2 = replaceDef('|x', d);
    if (JSON.stringify(r) !== JSON.stringify(r2)) bad++;
    if (legendGamePot(r) !== legendGamePot(d) || r.stars !== d.stars || isCentury(r) !== isCentury(d) || r.birth.slice(0, 4) !== d.birth.slice(0, 4) || r.country !== d.country || r.pos !== d.pos) bad++;
    if (r.lastName === d.lastName && r.firstName === d.firstName) same++;
  }
  if (bad) fail(`${bad} Ersatz-Stars weichen ab (Stärke/Jahrgang/Land/Position/Determinismus)`); else ok('Ersatz-Stars: gleiche Stärke, Jahrgang, Land, Position; fest je Salz');
  if (same > 4) fail(`${same} Ersatz-Stars tragen den Namen des Vorbilds`); else ok('Ersatz-Stars mit eigenem Namen');
}

// 3) Spielstart + 6 Jahre: gleiche Einträge (Vorbild ↔ Ersatz), gleiche Stärke
const run = (a?: StarAmount): Game => {
  const g = createNewGame(opts(a));
  for (let y = 1976; y <= 1981; y++) legendsDaily(g, `${y}-07-01`);
  return g;
};
const base = (k: string) => (k.startsWith(REPL_PREFIX) ? k.slice(REPL_PREFIX.length) : k);
const isList = (k: string) => !!legendById(base(k)) && !legendById(base(k))!.squad;
const g0 = run();
const keys0 = Object.keys(g0.legends2!.done).filter(isList).sort();
const pots = (g: Game) => { const out: number[] = []; for (const [k, v] of Object.entries(g.legends2!.done)) { if (!isList(k) || v === '-' || v === '~') continue; out.push(legendGamePot(defOfKey(g, k)!)); } return out.sort((a, b) => b - a); };
const pot0 = pots(g0);
const full = (g: Game) => Object.entries(g.legends2!.done).filter(([k, v]) => isList(k) && (g.players[v] || g.youthPlayers[v])).length;
console.log('  Info: vorgefertigt in vollen Kadern (alle):', full(g0));
for (const a of ['most', 'some', 'none'] as StarAmount[]) {
  const g = run(a);
  const done = g.legends2!.done;
  const keys = Object.keys(done).filter(isList);
  const mapped = keys.map(base).sort();
  if (mapped.join() !== keys0.join()) fail(`${a}: andere Einträge als „alle“ (${mapped.length} statt ${keys0.length})`);
  const repl = keys.filter((k) => k.startsWith(REPL_PREFIX)).length;
  const orig = keys.length - repl;
  if (a === 'none' && orig) fail(`keine: ${orig} vorgefertigte Starspieler erschienen`);
  if (a !== 'none' && (!orig || !repl)) fail(`${a}: ${orig} vorgefertigt, ${repl} ersetzt`);
  const p = pots(g);
  const top = (l: number[], t: number) => l.filter((x) => x >= t).length;
  const diff = [90, 85, 80].map((t) => Math.abs(top(p, t) - top(pot0, t)) / Math.max(1, top(pot0, t)));
  if (Math.abs(p.length - pot0.length) > Math.max(3, pot0.length * 0.05) || diff.some((x) => x > 0.12)) fail(`${a}: Stärkeverteilung weicht ab – ${p.length} vs. ${pot0.length} Spieler, ≥90 ${top(p, 90)}/${top(pot0, 90)}, ≥85 ${top(p, 85)}/${top(pot0, 85)}, ≥80 ${top(p, 80)}/${top(pot0, 80)}`);
  else ok(`${a}: ${orig} vorgefertigt + ${repl} ersetzt; erschienen ${p.length}/${pot0.length}, Pot ≥90 ${top(p, 90)}/${top(pot0, 90)}, ≥85 ${top(p, 85)}/${top(pot0, 85)}, ≥80 ${top(p, 80)}/${top(pot0, 80)}`);
  console.log(`  Info: ${a} in vollen Kadern: ${full(g)}`);
  if (a === 'none') {
    const sq0 = Object.keys(g0.legends2!.done).filter((k) => legendById(k)?.squad).length;
    const sq = Object.keys(done).filter((k) => legendById(k)?.squad).length;
    if (sq !== sq0) fail(`keine: echte Kaderspieler ${sq} statt ${sq0}`); else ok(`keine: echte Kaderspieler unverändert (${sq})`);
    if ((g.legends2!.amount) !== 'none') fail('Spielstand merkt sich die Wahl nicht');
  }
}
if (g0.legends2!.amount !== undefined) fail('„alle“ schreibt ein Feld in den Spielstand');
if (STAR_AMOUNTS.map((x) => x.id).join() !== 'all,most,some,none') fail('Auswahl im Assistenten unvollständig');

if (fails) { console.error(`\n${fails} Fehler`); process.exit(1); }
console.log('\nStarspieler-Menge: alles ok');
