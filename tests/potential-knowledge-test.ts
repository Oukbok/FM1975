// Potenzial-Kenntnis des eigenen Kaders ohne UI:  npm run test:potknow
// (Wunsch Pascal: „Der Spieler spielt seit mehreren Jahren im Verein – da sollte man wissen, welches Talent er hat.“)
// 1) Rechnung: Spanne je Saison im Verein nie breiter, nach drei vollen Saisons genau; Trainerteam besser → schmaler;
//    fremde Spieler unverändert.
// 2) Zugehörigkeit: Zugang = 0 Saisons, Winterzugang zählt erst ab der nächsten Saison, Jugendjahre zählen mit.
// 3) Spielablauf: neues Spiel, Zugang in den eigenen Kader, Saisonwechsel (echt) → schmaler; danach künstlich 1/2/3 Jahre.
// 4) Alter Spielstand (public/saves/test-50-jahre.txt): langjährige Spieler genau, fremde Spannen unverändert.
// 5) Nur Anzeige: 30 Tage mit und ohne Einschätzung des eigenen Kaders → identischer Spielverlauf.
// `SEASON=0` überspringt den echten Saisonwechsel, `SAVE=…` anderer Spielstand.
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { recordTransfer, setTransferSink } from '../src/engine/history';
import { hiddenKnowledge } from '../src/game/hiddenTraits';
import { CalendarEngine } from '../src/engine/calendar';
import { startNextSeason } from '../src/game/season';
import { fullSeasonsSince, scoutRange, updateScoutEstimate, KNOWN_AFTER_SEASONS } from '../src/engine/scouting';
import { coachKnowledge, isFullyKnown, refreshOwnEstimates, seasonsAtClub } from '../src/game/potentialKnowledge';
import type { Game } from '../src/game/state';
import type { Player } from '../src/types';

let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FEHL'} ${msg}`); };
const reseed = (s: number) => { let seed = s; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; };
const width = (p: Player) => { const [a, b] = scoutRange(p); return b - a; };
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const newGame = (): Game => {
  reseed(11);
  return createNewGame({
    managedClubId: 'fra', manager: { name: 'T', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
  });
};
const loadSave = (file: string): Game => {
  const txt = readFileSync(file, 'utf8');
  const raw = JSON.parse(txt.startsWith('LZ1:') ? decompressFromUTF16(txt.slice(4)) : txt);
  return raw.game ?? raw;
};

// ---------------------------------------------------------------------------
// 1) Rechnung
// ---------------------------------------------------------------------------
const g0 = newGame();
const sample = Object.values(g0.players).filter((p) => !p.isYouth).slice(0, 400);
{
  let wider = 0, notExact = 0, coachWider = 0, broad = 0;
  for (const src of sample) {
    const p = clone(src);
    const ws: number[] = [];
    for (let s = 0; s <= KNOWN_AFTER_SEASONS; s++) { updateScoutEstimate(p, 0.3, true, s); ws.push(width(p)); }
    if (ws.some((w, i) => i > 0 && w > ws[i - 1] + 1e-9)) wider++;
    if (ws[0] >= 0.5) broad++;
    const [a, b] = scoutRange(p);
    if (!(a === b && a === p.potentialStars)) notExact++;
    for (let s = 0; s < KNOWN_AFTER_SEASONS; s++) {
      updateScoutEstimate(p, 0.3, true, s); const wLow = width(p);
      updateScoutEstimate(p, 0.9, true, s); const wHigh = width(p);
      if (wHigh > wLow + 1e-9) coachWider++;
    }
  }
  check(broad > sample.length * 0.5, `neuer Spieler: breite Spanne (≥ 0,5 Sterne) bei ${broad}/${sample.length}`);
  check(wider === 0, `jede Saison im Verein macht die Spanne nie breiter (${wider} Verstöße)`);
  check(notExact === 0, `nach ${KNOWN_AFTER_SEASONS} vollen Saisons genau = wahres Potenzial (${notExact} Verstöße)`);
  check(coachWider === 0, `bessere Genauigkeit (Trainerteam) → nie breiter (${coachWider} Verstöße)`);
  // Fremde Spieler: Saisons zählen nicht, Ergebnis wie bisher.
  const p = clone(sample[0]);
  updateScoutEstimate(p, 0.2, false, 0); const before = scoutRange(p).join('-');
  updateScoutEstimate(p, 0.2, false, 5);
  check(scoutRange(p).join('-') === before && width(p) > 0, 'fremder Spieler: Jahre im Verein ohne Wirkung, Spanne bleibt');
  const young = sample.filter((x) => x.age < 24).map(clone);
  const ws = [0, 1, 2].map((s) => young.reduce((a, x) => { updateScoutEstimate(x, 0.4, true, s); return a + width(x); }, 0) / young.length);
  console.log(`     Ø Spanne junger Spieler (Genauigkeit 0,4): ${ws.map((w) => w.toFixed(2)).join(' → ')} → 0`);
  check(ws[0] > ws[1] && ws[1] >= ws[2], 'Ø Spanne sinkt mit den Saisons');
  check(coachKnowledge(55) < coachKnowledge(78) && coachKnowledge(78) < coachKnowledge(90), 'Trainer-Niveau → Genauigkeit steigt');
}

// ---------------------------------------------------------------------------
// 2) Zugehörigkeit
// ---------------------------------------------------------------------------
check(fullSeasonsSince('1980-07-20', 1980) === 0 && fullSeasonsSince('1980-07-20', 1981) === 1 && fullSeasonsSince('1980-08-31', 1983) === 3,
  'Sommerzugang: laufende Saison zählt, nach drei Saisonwechseln 3');
check(fullSeasonsSince('1981-01-10', 1981) === 0 && fullSeasonsSince('1980-10-01', 1981) === 0 && fullSeasonsSince('1980-10-01', 1982) === 1,
  'Winterzugang zählt erst ab der nächsten Saison');
check(fullSeasonsSince(undefined, 1990) === 0, 'ohne Datum 0');

// ---------------------------------------------------------------------------
// 3) Spielablauf
// ---------------------------------------------------------------------------
{
  const g = g0;
  const club = g.clubs[g.managedClubId];
  const own = club.playerIds.map((id) => g.players[id]).filter((p) => !p.isYouth);
  const knownStart = own.filter((p) => seasonsAtClub(g, p) >= KNOWN_AFTER_SEASONS && width(p) === 0).length;
  const lt3 = own.filter((p) => seasonsAtClub(g, p) < KNOWN_AFTER_SEASONS);
  console.log(`     Spielbeginn ${g.season}: ${own.length} Profis, ${knownStart} genau bekannt, ${lt3.length} mit kürzerer Vereinszeit`);
  check(own.every((p) => seasonsAtClub(g, p) < KNOWN_AFTER_SEASONS || width(p) === 0), 'Spielbeginn: wer schon drei Saisons da ist, ist genau bekannt');
  check(lt3.length === 0 && own.every((p) => isFullyKnown(g, p) && width(p) === 0 && hiddenKnowledge(g, p) === 1),
    'Spielbeginn: ganzer Kader voll bekannt (Potenzial genau, verdeckte Werte genau)');
  // Neuzugang über einen echten Wechsel: sofort voll bekannt (vorher gescoutet).
  {
    const src = Object.values(g.clubs).find((c) => c.id !== club.id && c.playerIds.length > 15)!;
    const nid = src.playerIds.map((id) => g.players[id]).filter((x) => x && !x.isYouth).sort((a, b) => a.age - b.age)[0].id;
    const n = g.players[nid];
    src.playerIds = src.playerIds.filter((id) => id !== nid);
    club.playerIds.push(nid); n.clubId = club.id;
    recordTransfer(n, src.name, club.name, 0, g.calendar.currentDate);
    refreshOwnEstimates(g);
    check(isFullyKnown(g, n) && width(n) === 0 && hiddenKnowledge(g, n) === 1, `Neuzugang ${n.fullName}: sofort voll bekannt`);
    // zurück zum alten Verein (Testaufbau rückgängig), dort wieder fremd
    club.playerIds = club.playerIds.filter((id) => id !== nid); src.playerIds.push(nid); n.clubId = src.id;
    check(!isFullyKnown(g, n), 'abgegebener Spieler gilt nicht mehr als voll bekannt');
  }
  // Zugang: ein junger Spieler eines anderen Vereins wechselt heute zu uns.
  const other = Object.values(g.clubs).find((c) => c.id !== club.id && c.playerIds.length > 15)!;
  const pid = other.playerIds.map((id) => g.players[id]).filter((p) => p && !p.isYouth && p.age <= 22)
    .sort((a, b) => b.overall - a.overall)[0].id;
  const p = g.players[pid];
  other.playerIds = other.playerIds.filter((id) => id !== pid);
  club.playerIds.push(pid);
  p.clubId = club.id;
  setTransferSink(null); // Jahre-im-Verein-Mechanik prüfen (gilt weiter für Eigengewächse): ohne Neuzugang-Merker
  recordTransfer(p, other.name, club.name, 0, g.calendar.currentDate);
  check(seasonsAtClub(g, p) === 0, `Zugang ${p.fullName}: Zugehörigkeit 0`);
  refreshOwnEstimates(g);
  const w0 = width(p);
  check(w0 > 0, `Zugang: Spanne ${scoutRange(p).join('–')} (noch nicht genau)`);
  const season0 = g.season;
  if (process.env.SEASON !== '0') {
    reseed(3);
    (g as any).simAutoManage = true;
    let guard = 0;
    while (!CalendarEngine.isSeasonOver(g.calendar) && guard++ < 420) processDay(g, HEADLESS_UI);
    startNextSeason(g);
    (g as any).simAutoManage = false;
    const q = g.players[pid];
    check(g.season !== season0, `echter Saisonwechsel ${season0} → ${g.season}`);
    if (q && q.clubId === club.id && club.playerIds.includes(pid)) {
      check(seasonsAtClub(g, q) === 1, `nach dem Saisonwechsel 1 volle Saison (${seasonsAtClub(g, q)})`);
      check(width(q) <= w0, `Spanne nach 1 Saison ${width(q)} ≤ ${w0}`);
    } else console.log(`     (${p.fullName} hat den Verein verlassen – Saisonwechsel-Prüfung übersprungen)`);
  }
  // Weitere Saisons künstlich: Saisonbezeichnung vorstellen und neu rechnen.
  const q = g.players[pid];
  if (q && club.playerIds.includes(pid)) {
    const y0 = Number(g.season.slice(0, 4));
    const seen: number[] = [];
    for (let k = 0; k <= 3; k++) {
      const y = y0 + k;
      g.season = `${y}/${String((y + 1) % 100).padStart(2, '0')}`;
      refreshOwnEstimates(g);
      seen.push(width(q));
    }
    const n = seasonsAtClub(g, q);
    console.log(`     ${q.fullName}: Spanne je Jahr ${seen.join(' → ')} (zuletzt ${n} Saisons)`);
    check(seen.every((w, i) => i === 0 || w <= seen[i - 1]), 'Zugang: Spanne wird Jahr für Jahr nicht breiter');
    check(seen[seen.length - 1] === 0 && scoutRange(q)[0] === q.potentialStars, 'Zugang: nach drei vollen Saisons genau');
  }
}

// ---------------------------------------------------------------------------
// 4) Alter Spielstand
// ---------------------------------------------------------------------------
const SAVE = process.env.SAVE ?? 'public/saves/test-50-jahre.txt';
{
  const g = loadSave(SAVE);
  const before = new Map<string, string>();
  for (const p of Object.values(g.players)) if (p.clubId !== g.managedClubId && !p.isYouth) before.set(p.id, `${p.scoutedPotentialMin}|${p.scoutedPotentialMax}`);
  const ownBefore = g.clubs[g.managedClubId].playerIds.map((id) => g.players[id]).filter((p) => p && !p.isYouth);
  const wBefore = ownBefore.reduce((a, p) => a + width(p), 0) / Math.max(1, ownBefore.length);
  prepareLoadedGame(g);
  const club = g.clubs[g.managedClubId];
  const own = club.playerIds.map((id) => g.players[id]).filter((p) => p && !p.isYouth);
  const long = own.filter((p) => seasonsAtClub(g, p) >= KNOWN_AFTER_SEASONS);
  const exact = long.filter((p) => width(p) === 0 && scoutRange(p)[0] === p.potentialStars);
  const wAfter = own.reduce((a, p) => a + width(p), 0) / Math.max(1, own.length);
  console.log(`     ${SAVE.split('/').pop()} (${g.season}, ${club.name}): ${own.length} Profis, ${long.length} mit ≥ 3 Saisons, Ø Spanne ${wBefore.toFixed(2)} → ${wAfter.toFixed(2)}`);
  check(long.length > 0 && exact.length === long.length, `alter Spielstand: langjährige Spieler genau (${exact.length}/${long.length})`);
  check(wAfter <= wBefore, 'alter Spielstand: eigene Spannen im Schnitt nicht breiter');
  let changed = 0;
  for (const [id, v] of before) { const p = g.players[id]; if (p && p.clubId !== g.managedClubId && `${p.scoutedPotentialMin}|${p.scoutedPotentialMax}` !== v) changed++; }
  check(changed === 0, `fremde Spieler: Spannen beim Laden unverändert (${changed} geändert)`);
  // Zweites Laden ändert nichts (idempotent).
  const snap = own.map((p) => scoutRange(p).join('-')).join(',');
  refreshOwnEstimates(g);
  check(own.map((p) => scoutRange(p).join('-')).join(',') === snap, 'erneutes Rechnen ändert nichts');
}

// ---------------------------------------------------------------------------
// 5) Nur Anzeige: Spielverlauf unabhängig von der Einschätzung des eigenen Kaders
// ---------------------------------------------------------------------------
{
  const days = Number(process.env.DAYS ?? 30);
  const SKIP = new Set(['scoutedPotentialMin', 'scoutedPotentialMax', 'messages']);
  const run = (blur: boolean): string => {
    const g = loadSave(SAVE);
    prepareLoadedGame(g);
    if (blur) for (const id of g.clubs[g.managedClubId].playerIds) { const p = g.players[id]; if (p) { p.scoutedPotentialMin = 1; p.scoutedPotentialMax = 5; } }
    reseed(99);
    for (let i = 0; i < days; i++) processDay(g, HEADLESS_UI);
    return JSON.stringify(g, (k, v) => (SKIP.has(k) ? undefined : v));
  };
  const a = run(false), b = run(true);
  check(a === b, `${days} Tage mit genauer bzw. ganz offener Einschätzung des eigenen Kaders: identischer Spielverlauf`);
}

console.log(fails ? `\n${fails} Fehler` : '\nAlles ok');
process.exit(fails ? 1 : 0);
