// =============================================================================
// Starspieler 11/2026 (Teil von npm run test:legends): Sterne → Potenzial-Spanne,
// Kurzform `S`, Export/Import der Starspieler-Datei (mit Bildern), echter Startverein
// (Heimatland und Übersee → Europa), Flucht aus dem Ostblock (DDR häufiger).
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { BUILTIN_LEGENDS, LEGENDS, STAR_STEPS, isCentury, starPotRange, starsOf, type LegendDef } from '../src/data/legends';
import { S } from '../src/data/legends/compact';
import { defPotential } from '../src/game/legendFactory';
import { builtinDataset } from '../src/data/dataset/builtin';
import { exportStars, importStars, starClubIds, starClubOptions } from '../src/editor/starIo';
import { flightDay, starFlightDaily } from '../src/game/starFlight';
import { worldYouthClub } from '../src/game/worldYouth';
import { legendsDaily } from '../src/game/legendsGame';
import { WP_FIELD as W } from '../src/game/worldPool';
import type { Game } from '../src/game/state';

let fails = 0;
const fail = (m: string) => { console.error('FEHLER:', m); fails++; };
const ok = (m: string) => console.log('  ok ', m);
const opts = (extra: object = {}) => ({ managedClubId: 'fra', manager: { name: 'T', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' }, difficulty: 'normal', realisticSquads: true, injuriesEnabled: true, speedMs: 0, ...extra } as any);

// --- 1) Sterne ----------------------------------------------------------------
for (const st of STAR_STEPS) {
  const [lo, hi] = starPotRange(st);
  for (let i = 0; i < 12; i++) {
    const d = S(`probe-${st}-${i}`, 'Vor', 'Nach', '1990-01-01', 'GER', 'ZM', '', 'R', 'antreiber', st, 180);
    const p = defPotential(d);
    if (p < lo || p > hi) fail(`${st} Sterne: Potenzial ${p} außerhalb ${lo}–${hi}`);
    if (isCentury(d) !== (st >= 5)) fail(`${st} Sterne: Jahrhunderttalent falsch`);
    if (starsOf(d) !== st) fail(`${st} Sterne: starsOf ${starsOf(d)}`);
  }
}
{
  const c = BUILTIN_LEGENDS.filter(isCentury).map((d) => defPotential(d));
  if (c.some((p) => p < 93 || p > 97)) fail(`Jahrhunderttalente außerhalb 93–97: ${c.join(',')}`);
  const hist = new Map<number, number>();
  for (const d of BUILTIN_LEGENDS) hist.set(d.stars!, (hist.get(d.stars!) ?? 0) + 1);
  ok(`Sterne → Potenzial in der Spanne; Liste: ${[...hist].sort((a, b) => a[0] - b[0]).map(([s, n]) => `${s}★ ${n}`).join(', ')}; Jahrhunderttalente ${c.join('/')}`);
}

// --- 2) Export/Import ------------------------------------------------------------
{
  const ds = builtinDataset();
  ds.legendsV2 = JSON.parse(JSON.stringify(BUILTIN_LEGENDS));
  ds.playerPhotos = [{ id: 'foto1', legendId: ds.legendsV2![0].id, photos: [{ pose: 'general', img: 'data:image/webp;base64,AAAA' }], portrait: 'data:image/webp;base64,BBBB' } as any];
  const file = exportStars(ds, true, '2026-11-29');
  const text = JSON.stringify(file);
  if (file.legends.length !== BUILTIN_LEGENDS.length || file.photos?.length !== 1) fail('Export: Einträge/Bilder fehlen');
  const ds2 = builtinDataset();
  const r = importStars(ds2, text, true);
  if (!r.ok || ds2.legendsV2!.length !== BUILTIN_LEGENDS.length || r.photos !== 1 || ds2.playerPhotos?.[0]?.portrait !== 'data:image/webp;base64,BBBB') fail(`Import ersetzen: ${JSON.stringify(r)}`);
  // Ergänzen: geänderter Eintrag ersetzt, neuer angehängt, kaputter übersprungen; Sterne ohne Potenzial.
  const mine: LegendDef = { ...JSON.parse(JSON.stringify(BUILTIN_LEGENDS[3])), id: 'eigener-star', firstName: 'Eigen', lastName: 'Gemacht', stars: 4.5, club: 'esp-madrid-rot-weiss' };
  delete (mine as any).potential;
  const changed = { ...BUILTIN_LEGENDS[5], stars: 2 };
  const r2 = importStars(ds2, JSON.stringify({ format: 'fm1975-starspieler', version: 1, legends: [mine, changed, { id: 'Kaputt!' }] }), false);
  const got = ds2.legendsV2!.find((l) => l.id === 'eigener-star');
  if (!r2.ok || r2.added !== 1 || r2.replaced !== 1 || r2.skipped !== 1 || !got || !Number.isFinite(got.potential)) fail(`Import ergänzen: ${JSON.stringify(r2)}`);
  const [lo, hi] = starPotRange(4.5);
  if (got && (defPotential(got) < lo || defPotential(got) > hi)) fail('Import: Potenzial nicht in die Sterne gelegt');
  const ch = ds2.legendsV2!.find((l) => l.id === changed.id)!;
  if (defPotential(ch) > starPotRange(2)[1]) fail('Import: geänderte Sterne wirken nicht');
  if (!starClubIds(ds2).has('esp-madrid-rot-weiss') || !starClubOptions(ds2, 'ESP')[0]?.value.startsWith('esp-')) fail('Startverein: Weltdaten-Vereine fehlen in der Auswahl');
  if (importStars(ds2, 'kein json', false).ok) fail('Import: kaputte Datei angenommen');
  ok(`Starspieler-Datei: ${file.legends.length} Einträge + Bilder hin und zurück, ergänzen/ersetzen, Sterne ohne Potenzial`);
}

// --- 3) Echter Startverein ---------------------------------------------------------
{
  const extra: LegendDef[] = [
    S('probe-esp', 'Probe', 'Spanier', '1960-03-01', 'ESP', 'OM', '', 'R', 'kuenstler', 3.5, 178),
    S('probe-bra', 'Probe', 'Brasilianer', '1957-03-01', 'BRA', 'MS', '', 'R', 'torjaeger', 3.5, 178),
  ];
  extra[0].club = 'esp-madrid-rot-weiss';
  extra[1].club = 'ita-mailand-rot-schwarz';
  LEGENDS.push(...extra);
  const g = createNewGame(opts());
  const yid = g.legends2!.done['probe-esp'];
  const yc = yid && yid !== '~' ? worldYouthClub(g, yid) : undefined;
  if (yc !== 'w_esp-madrid-rot-weiss' && yc !== 'esp-madrid-rot-weiss') fail(`Startverein Heimatland: ${yid} bei ${yc}`);
  if (g.legends2!.done['probe-bra'] !== '~') fail(`Übersee mit Startverein schon sichtbar: ${g.legends2!.done['probe-bra']}`);
  let at: string | undefined;
  for (let y = 1976; y <= 1984 && !at; y++) {
    g.calendar.currentDate = `${y}-07-01`;
    legendsDaily(g, `${y}-07-01`);
    const id = g.legends2!.done['probe-bra'];
    if (id && id !== '~') at = g.worldPool!.p.find((w) => w[W.id] === id)?.[W.club] ?? g.players[id]?.clubId ?? '?';
  }
  if (at !== 'w_ita-mailand-rot-schwarz' && at !== 'ita-mailand-rot-schwarz') fail(`Übersee mit Startverein: ${at}`);
  LEGENDS.splice(LEGENDS.length - extra.length, extra.length);
  ok(`Startverein: Spanier in der Jugend von ${yc}, Brasilianer wechselt zu ${at}`);
}

// --- 4) Flucht aus dem Ostblock ------------------------------------------------------
{
  let ddr = 0, east = 0, star = 0;
  for (const salt of ['|f1', '|f2', '|f3', '|f4']) {
    const g: Game = createNewGame(opts());
    g.youthSalt = salt;
    const stars = new Set(Object.keys(g.legends2!.done));
    for (let s = 1975; s <= 1989; s++) for (const n of [0, 1]) starFlightDaily(g, flightDay(g, s, n));
    const fl = g.messages.filter((m) => /Flucht in den Westen/.test(m.subject ?? ''));
    for (const m of fl) { if (/der DDR\)/.test(m.bodyText ?? '')) ddr++; else east++; }
    for (const k of stars) { const v = g.legends2!.done[k]; if (v && v !== '~' && LEGENDS.find((l) => l.id === k)?.country === 'DDR' && g.players[v]?.suspensionMatches) star++; }
    for (const m of fl) if (!m.subject) fail('Flucht ohne Betreff');
  }
  if (ddr <= east) fail(`DDR-Fluchten (${ddr}) nicht häufiger als übrige (${east})`);
  if (ddr + east < 8 || ddr + east > 54) fail(`Fluchten in 4 × 15 Jahren: ${ddr + east}`);
  ok(`Flucht 1975–1989 (4 Spielstände): DDR ${ddr}, übriger Ostblock ${east}, davon DDR-Starspieler gesperrt ${star}`);
}

if (fails) { console.error(`${fails} Fehler`); process.exit(1); }
console.log('Starspieler-Zusatzprüfungen bestanden.');
