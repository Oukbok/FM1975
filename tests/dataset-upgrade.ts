// Alte Datensatz-Kopien bekommen neue Spieldaten (data/dataset/upgrade.ts, Wunsch Pascal 6.12.2026):
// fehlende Starspieler/Vereine/Saisons/Amateur-Städte werden ergänzt, bewusst gelöschte nicht,
// eigene Änderungen bleiben. Beim Anwenden im Spiel gilt dasselbe.
//   node scripts/run-ts.mjs tests/dataset-upgrade.ts
import { builtinDataset } from '../src/data/dataset/builtin';
import { markRemoved, upgradeDataset } from '../src/data/dataset/upgrade';
import { applyDataset } from '../src/data/dataset/apply';
import { DEEP_TOWNS } from '../src/data/world/deepTowns';
import { poolTownList } from '../src/data/poolTowns';

const errs: string[] = [];
const check = (name: string, ok: boolean, got?: unknown) => { if (!ok) errs.push(`${name}${got !== undefined ? ` (${JSON.stringify(got)})` : ''}`); };

const std = builtinDataset();
const all = std.legendsV2!.length;
const old = builtinDataset();
// „Alte Kopie“: nur die ersten 100 Starspieler, ein Land mit weniger Vereinen/Saisons, weniger Amateur-Städte.
old.legendsV2 = old.legendsV2!.slice(0, 100);
old.legendsV2[0].firstName = 'Eigenname';
const goneLegend = old.legendsV2[1].id;
old.legendsV2.splice(1, 1); markRemoved(old, `legend:${goneLegend}`);
const ita = old.worldData!.ita;
const lastClub = ita.clubs.pop()!;
const years = Object.keys(ita.seasons).sort();
delete ita.seasons[years[years.length - 1]];
delete ita.seasons[years[years.length - 2]]; markRemoved(old, `season:ita:${years[years.length - 2]}`);
// Altes Feld `poolTowns` (nur Deutschland, deutsche Regionen) statt `amateurPools`; Spanien mit gekürzter Liste.
delete old.amateurPools;
old.poolTowns = [{ town: 'Cuxhaven', group: 'nord' }, { town: 'Eigenstadt', group: 'sued' }];
markRemoved(old, 'pool:Celle');
(old.amateurPools ??= {}).esp = std.amateurPools!.esp.slice(0, 5);
markRemoved(old, `pool:esp:${std.amateurPools!.esp[7].town}`);

const n = upgradeDataset(old, std);
check('Starspieler ergänzt', old.legendsV2.length === all - 1, old.legendsV2.length);
check('Gelöschter Starspieler bleibt weg', !old.legendsV2.some((l) => l.id === goneLegend));
check('Eigene Änderung bleibt', old.legendsV2[0].firstName === 'Eigenname', old.legendsV2[0].firstName);
check('Verein ergänzt', ita.clubs.some((c) => c.id === lastClub.id));
check('Saison ergänzt', !!ita.seasons[years[years.length - 1]]);
check('Gelöschte Saison bleibt weg', !ita.seasons[years[years.length - 2]]);
check('Altes Feld poolTowns umgestellt', !old.poolTowns && !!old.amateurPools?.ger);
const ger = old.amateurPools!.ger;
check('Eigener Ort bleibt (Region englisch)', ger.some((t) => t.town === 'Eigenstadt' && t.region === 'south'));
check('Deutsche Orte ergänzt', ger.length === std.amateurPools!.ger.length, ger.length);
check('Gelöschter deutscher Ort bleibt weg', !ger.some((t) => t.town === 'Celle'));
check('Spanien ergänzt', old.amateurPools!.esp.length === std.amateurPools!.esp.length - 1, old.amateurPools!.esp.length);
check('Gelöschter Ort Spanien bleibt weg', !old.amateurPools!.esp.some((t) => t.town === std.amateurPools!.esp[7].town));
check('Anzahl gemeldet', n > all - 100, n);
check('Zweiter Lauf ändert nichts', upgradeDataset(old, std) === 0);
check('Standard bleibt unverändert', upgradeDataset(builtinDataset(), std) === 0);

// Im Spiel: Anwenden einer alten Kopie ergänzt ebenfalls.
const old2 = builtinDataset(); old2.meta = { ...old2.meta, id: 'alt' }; old2.legendsV2 = old2.legendsV2!.slice(0, 100);
applyDataset(old2);
check('Spiel: alte Kopie beim Anwenden ergänzt', old2.legendsV2.length === all, old2.legendsV2.length);
applyDataset(null);

// Im Spiel: eigener Pool eines Landes wirkt (tiefere Ligen/Nachschub), fehlende Länder bleiben eingebaut.
const own = builtinDataset(); own.meta = { ...own.meta, id: 'pool' };
own.amateurPools = { esp: [{ town: 'Villa Prueba' }, { town: 'Pueblo Nuevo' }], ger: [{ town: 'Teststadt', region: 'north' }] };
// Im Editor gelöschte eingebaute Orte stehen in `removed` (sonst ergänzt upgradeDataset sie wieder).
own.removed = [...std.amateurPools!.esp.map((t) => `pool:esp:${t.town}`), ...std.amateurPools!.ger.map((t) => `pool:ger:${t.town}`)];
applyDataset(own);
check('Spiel: Pool Spanien aus dem Datensatz', JSON.stringify(DEEP_TOWNS.esp) === JSON.stringify(['Villa Prueba', 'Pueblo Nuevo']), DEEP_TOWNS.esp);
check('Spiel: Italien eingebaut', DEEP_TOWNS.ita.length === std.amateurPools!.ita.length, DEEP_TOWNS.ita.length);
check('Spiel: deutscher Pool aus dem Datensatz', poolTownList().length === 1 && poolTownList()[0].group === 'nord', poolTownList().length);
applyDataset(null);
check('Spiel: zurück auf eingebaut', DEEP_TOWNS.esp.length === std.amateurPools!.esp.length && poolTownList().length === std.amateurPools!.ger.length);

if (errs.length) { console.error('FEHLER:\n' + errs.join('\n')); process.exit(1); }
console.log(`Datensatz-Ergänzung geprüft (${all} Starspieler, ${n} Einträge ergänzt).`);
