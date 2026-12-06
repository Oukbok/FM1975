// Alte Datensatz-Kopien bekommen neue Spieldaten (data/dataset/upgrade.ts, Wunsch Pascal 6.12.2026):
// fehlende Starspieler/Vereine/Saisons/Amateur-Städte werden ergänzt, bewusst gelöschte nicht,
// eigene Änderungen bleiben. Beim Anwenden im Spiel gilt dasselbe.
//   node scripts/run-ts.mjs tests/dataset-upgrade.ts
import { builtinDataset } from '../src/data/dataset/builtin';
import { markRemoved, upgradeDataset } from '../src/data/dataset/upgrade';
import { applyDataset } from '../src/data/dataset/apply';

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
old.poolTowns = old.poolTowns!.slice(0, 5);

const n = upgradeDataset(old, std);
check('Starspieler ergänzt', old.legendsV2.length === all - 1, old.legendsV2.length);
check('Gelöschter Starspieler bleibt weg', !old.legendsV2.some((l) => l.id === goneLegend));
check('Eigene Änderung bleibt', old.legendsV2[0].firstName === 'Eigenname', old.legendsV2[0].firstName);
check('Verein ergänzt', ita.clubs.some((c) => c.id === lastClub.id));
check('Saison ergänzt', !!ita.seasons[years[years.length - 1]]);
check('Gelöschte Saison bleibt weg', !ita.seasons[years[years.length - 2]]);
check('Amateur-Städte ergänzt', old.poolTowns!.length === std.poolTowns!.length, old.poolTowns!.length);
check('Anzahl gemeldet', n > all - 100, n);
check('Zweiter Lauf ändert nichts', upgradeDataset(old, std) === 0);
check('Standard bleibt unverändert', upgradeDataset(builtinDataset(), std) === 0);

// Im Spiel: Anwenden einer alten Kopie ergänzt ebenfalls.
const old2 = builtinDataset(); old2.meta = { ...old2.meta, id: 'alt' }; old2.legendsV2 = old2.legendsV2!.slice(0, 100);
applyDataset(old2);
check('Spiel: alte Kopie beim Anwenden ergänzt', old2.legendsV2.length === all, old2.legendsV2.length);
applyDataset(null);

if (errs.length) { console.error('FEHLER:\n' + errs.join('\n')); process.exit(1); }
console.log(`Datensatz-Ergänzung geprüft (${all} Starspieler, ${n} Einträge ergänzt).`);
