// Datensätze nach Bereichen kombinieren (data/dataset/combine.ts): gewählte Bereiche überschreiben,
// andere bleiben; mehrere Quellen nacheinander; Starspieler/Kaderspieler getrennt; Texte je Sprache
// werden zusammengelegt; Merkliste gelöschter Einträge folgt dem Bereich.
//   node scripts/run-ts.mjs tests/dataset-combine.ts
import { builtinDataset } from '../src/data/dataset/builtin';
import { areaCount, combineDatasets, DATASET_AREAS, differingAreas, mergeAreas } from '../src/data/dataset/combine';
import type { Dataset } from '../src/data/dataset/schema';

let n = 0; const errs: string[] = [];
const check = (name: string, ok: boolean) => { n++; if (!ok) errs.push(name); };
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

const std = builtinDataset();
const a = clone(std); a.meta = { ...a.meta, id: 'a', name: 'A' };
const b = clone(std); b.meta = { ...b.meta, id: 'b', name: 'B' };
const c = clone(std); c.meta = { ...c.meta, id: 'c', name: 'C' };

check('gleiche Datensätze: keine Unterschiede', differingAreas(a, b).length === 0);

// B: Chronik, Einrichtungen, ein Starspieler weniger (gelöscht), Texte. C: Mitarbeiter, Chronik anders.
b.timeline[0].title = 'B-Titel';
b.facilities[0].name = 'B-Stadion';
const star = (b.legendsV2 ?? []).find((l) => !l.squad)!;
b.legendsV2 = (b.legendsV2 ?? []).filter((l) => l !== star);
b.removed = [`legend:${star.id}`, 'press:favorit'];
b.i18n = { fr: { Stadion: 'Stade' }, en: { Stadion: 'Ground' } };
c.staff[0].name = 'C-Trainer';
c.timeline[0].title = 'C-Titel';
c.i18n = { en: { Stadion: 'Arena', Trainer: 'Coach' } };

const dAB = differingAreas(a, b).sort().join(',');
check(`Unterschiede A/B erkannt (${dAB})`, dAB === 'facilities,press,stars,texts,timeline');

// Nur Einrichtungen aus B.
const t1 = clone(a);
mergeAreas(t1, b, ['facilities']);
check('Einrichtungen übernommen', t1.facilities[0].name === 'B-Stadion');
check('Chronik unberührt', t1.timeline[0].title === a.timeline[0].title);
check('Starspieler unberührt', (t1.legendsV2 ?? []).length === (a.legendsV2 ?? []).length && !t1.removed);

// Starspieler aus B: Liste und Merkliste folgen, Kaderspieler bleiben.
const t2 = clone(a);
mergeAreas(t2, b, ['stars']);
const squadA = (a.legendsV2 ?? []).filter((l) => l.squad).length;
check('Starspieler ersetzt', !(t2.legendsV2 ?? []).some((l) => l.id === star.id));
check('Kaderspieler bleiben', (t2.legendsV2 ?? []).filter((l) => l.squad).length === squadA);
check('gelöschter Starspieler gemerkt, Presse-Eintrag nicht', JSON.stringify(t2.removed) === JSON.stringify([`legend:${star.id}`]));
// … und zurück auf den Standard: Spieler wieder da, Merkliste leer.
mergeAreas(t2, std, ['stars']);
check('Starspieler zurückgesetzt', (t2.legendsV2 ?? []).some((l) => l.id === star.id) && !t2.removed);

// Mehrere Importe kombinieren: B (Chronik, Texte), dann C (Chronik, Mitarbeiter, Texte) – C gewinnt.
const combo = combineDatasets(a, [{ source: b, areas: ['timeline', 'texts', 'press'] }, { source: c, areas: ['timeline', 'staff', 'texts'] }], { id: 'combo', name: 'Kombi' });
check('Kombination: spätere Quelle gewinnt', combo.timeline[0].title === 'C-Titel');
check('Kombination: Mitarbeiter aus C', combo.staff[0].name === 'C-Trainer');
check('Kombination: Einrichtungen aus der Grundlage', combo.facilities[0].name === a.facilities[0].name);
check('Kombination: Texte zusammengelegt', combo.i18n?.fr?.Stadion === 'Stade' && combo.i18n?.en?.Stadion === 'Arena' && combo.i18n?.en?.Trainer === 'Coach');
check('Kombination: Presse-Merkliste aus B', JSON.stringify(combo.removed) === JSON.stringify(['press:favorit']));
check('Kombination: eigene ID und Name', combo.meta.id === 'combo' && combo.meta.name === 'Kombi' && !!combo.meta.description?.includes('B (Chronik und Regeln'));
check('Quellen unverändert', b.timeline[0].title === 'B-Titel' && a.timeline[0].title !== 'C-Titel');

// Jeder Bereich lässt sich zählen und übernehmen, ohne den Rest zu ändern.
for (const ar of DATASET_AREAS) {
  check(`Zahl ${ar.key}`, areaCount(std, ar.key) >= 0);
  const t = clone(a);
  mergeAreas(t, b, [ar.key]);
  const d = differingAreas(a, t as Dataset);
  check(`Bereich ${ar.key} ändert nur sich selbst (${d.join(',')})`, d.every((k) => k === ar.key || (ar.key === 'squadPlayers' && k === 'stars')));
}

if (errs.length) { console.log(`FEHLER (${errs.length} von ${n}):\n- ` + errs.join('\n- ')); process.exit(1); }
console.log(`Datensätze kombinieren: ${n} Prüfungen bestanden.`);
