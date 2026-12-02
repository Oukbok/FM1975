// Spielerinfo-Box im Transfermarkt ohne UI (game/marketInfoBox.ts, Wunsch Pascal „#8“):
// Arten normal / Vertrag endet vor und nach Bosman / vereinslos, Knöpfe je Lage (nie fehlend),
// Sperrgrund, laufendes Gespräch, „Mit Verein verhandeln“ trotz Bosman = Vereinsgespräch,
// Beobachtungsliste, Kenntnis (unbekannte Werte bleiben unbekannt), Preisblock.
//   node scripts/run-ts.mjs tests/marketinfo-test.ts
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { getAvailablePlayers } from '../src/engine/transfers';
import { monthsLeft } from '../src/engine/contractTalks';
import { marketInfoFor } from '../src/game/marketInfoBox';
import { marketInfoRows, rowsFor } from '../src/game/marketView';
import { cancelTalk, startTalk } from '../src/game/transferTalks';
import { isWatched, toggleWatch, watchIds } from '../src/game/watchlist';
import { poolRows } from '../src/game/playerPool';
import { setDisplayYear, fmtPriceFullRange, fmtWageFullRange } from '../src/ui/format';
import type { Game } from '../src/game/state';

let fails = 0;
const ok = (c: unknown, msg: string) => { if (!c) { fails++; console.error('FEHLER:', msg); } };
function load(f: string): Game {
  const raw = readFileSync(f, 'utf8');
  const g = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game as Game;
  prepareLoadedGame(g);
  setDisplayYear(Number(g.calendar.currentDate.slice(0, 4)));
  return g;
}

for (const f of ['public/saves/test-10-jahre.txt', 'public/saves/test-50-jahre.txt']) {
  const g = load(f);
  const today = g.calendar.currentDate;
  const bosman = Number(today.slice(0, 4)) >= 1996;
  const av = getAvailablePlayers(g.players, g.managedClubId);
  const rows = rowsFor(g, av);
  const info = marketInfoRows(g, rows);
  let n = 0;
  for (const r of rows) {
    const b = marketInfoFor(g, r.id, r, info.get(r.id))!;
    ok(b, `keine Daten für ${r.id}`);
    ok(b.club && b.pl && b.club.label && b.pl.label, `Knöpfe fehlen (${r.name})`);
    ok(b.tiles.length === 8, `${r.name}: ${b.tiles.length} Kacheln statt 8`);
    ok(b.scout.length >= 1 && b.scout.length <= 4, `${r.name}: ${b.scout.length} Scout-Punkte`);
    ok(b.price.some((l) => l.label === 'Gehaltsforderung' && l.lo! > 0 && l.hi! >= l.lo!), `${r.name}: Gehaltsforderung fehlt`);
    if (b.k < 0.45) ok(b.tiles.every((t) => t.tone === 'unknown'), `${r.name}: Charakter trotz geringer Kenntnis bekannt`);
    const m = monthsLeft(today, r.player!.contract.expiryDate);
    if (bosman && m <= 6) {
      ok(b.mode === 'expiring' && b.pl.look === 'navy' && b.club.look === 'primary', `${r.name}: Bosman-Fall falsch (${b.mode})`);
      ok(b.price.some((l) => l.label === 'Ablöse ab 1. Juli' && l.text === 'keine'), `${r.name}: „Ablöse ab 1. Juli: keine“ fehlt`);
    } else if (!bosman && m <= 12) {
      ok(b.mode === 'oldExpiring' && b.pl.look === 'off' && /Ablöse/.test(b.note ?? ''), `${r.name}: Vor-Bosman-Fall falsch`);
    } else ok(b.mode === 'normal' && b.pl.look === 'off' && (b.club.action === 'club' || b.club.action === 'talk' || (b.club.look === 'off' && !!b.note)), `${r.name}: normaler Fall falsch (${b.mode} ${JSON.stringify(b.club)})`);
    n++;
  }
  console.log(`${f}: ${n} Spieler geprüft (Bosman ${bosman ? 'ja' : 'nein'})`);
  console.log('  Beispiel:', fmtPriceFullRange(info.get(rows[0].id)!.value[0], info.get(rows[0].id)!.value[1]), '·', fmtWageFullRange(1000, 1200));

  // Bosman: „Mit Verein verhandeln“ startet ein Vereinsgespräch, „Mit Spieler“ einen Vorvertrag.
  const exp = rows.find((r) => monthsLeft(today, r.player!.contract.expiryDate) <= 6);
  if (exp && bosman) {
    const t1 = startTalk(g, exp.id, { preContract: false });
    ok(typeof t1 !== 'string' && t1.phase === 'club' && !t1.freeAgent, 'Vereinsgespräch trotz Bosman nicht möglich');
    if (typeof t1 !== 'string') {
      const b = marketInfoFor(g, exp.id)!;
      ok(b.club.action === 'talk' && b.pl.look === 'off', 'laufendes Vereinsgespräch: Knöpfe falsch');
      cancelTalk(g, t1.id);
    }
    const t2 = startTalk(g, exp.id);
    ok(typeof t2 !== 'string' && t2.freeAgent && t2.phase === 'player', 'Vorvertrag startet nicht');
    if (typeof t2 !== 'string') {
      const b = marketInfoFor(g, exp.id)!;
      ok(b.pl.action === 'talk' && b.pl.look === 'navy' && b.club.look === 'off', 'laufender Vorvertrag: Knöpfe falsch');
      cancelTalk(g, t2.id);
    }
  }
  // Sperre: Spieler aus der DDR vor 1990 bzw. Leihspieler → beide Knöpfe grau mit Grund.
  const ddr = Object.values(g.players).find((p) => p.clubId.startsWith('ddr'));
  if (ddr && !bosman) {
    const b = marketInfoFor(g, ddr.id);
    if (b) ok(b.club.look === 'off' && b.pl.look === 'off' && !!b.note, 'DDR-Sperre ohne Grund');
  }
  // Vereinslos (kommt im Spiel derzeit nicht vor, Verpflichtung ohne Verein kennt transferTalks nicht):
  // Art „free“, Marke, keine Ablöse; Knöpfe bleiben da, gesperrt mit Grund (talkBlocker).
  const fr = { ...rows[1], clubId: '', player: { ...rows[1].player!, clubId: '' } };
  const fb = marketInfoFor(g, fr.id, fr as any, marketInfoRows(g, [fr as any]).get(fr.id));
  ok(fb?.mode === 'free' && fb.club.look === 'off' && !!fb.pl.label && fb.status.includes('Vereinslos'), 'vereinsloser Fall falsch');
  ok(fb?.price.some((l) => l.text === 'keine, vereinslos'), 'vereinslos: Ablöse-Text fehlt');
  // Weltspieler aus dem Pool: Daten ohne vollen Spieler.
  const w = poolRows(g).rows.find((r) => r.kind === 'world');
  if (w) { const b = marketInfoFor(g, w.id); ok(!!b && b.tiles.length === 8 && b.scout.length >= 1, 'Weltspieler ohne Box-Daten'); }
  // Beobachtungsliste
  ok(toggleWatch(g, rows[0].id) && isWatched(g, rows[0].id) && watchIds(g)[0] === rows[0].id, 'Beobachten klappt nicht');
  ok(marketInfoFor(g, rows[0].id)!.watched, 'Box zeigt „Wird beobachtet“ nicht');
  ok(!toggleWatch(g, rows[0].id) && !isWatched(g, rows[0].id), 'Entfernen klappt nicht');
}
if (fails) { console.error(`${fails} Fehler`); process.exit(1); }
console.log('Spielerinfo-Box: alles in Ordnung.');
