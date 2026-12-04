// Bildaufträge für „Über die Stadt“ in der Vorschau „Nächstes Spiel“ (Wunsch Pascal 12/2026):
// • je Stadt ein Bild für alle Vereine, die je in der 1. oder 2. Liga der acht wichtigsten Länder
//   (data/world/countries.ts top8) gespielt haben, dazu die DDR-Oberliga – ohne Städte, die schon ein Bild haben;
// • je Region zehn allgemeine Bilder, die sich alle übrigen Städte teilen (data/prematchImages.ts PHOTO_REGIONS).
// Aufruf: node scripts/prematch-photo-prompts.mjs <ausgabeordner>
// Erzeugt city-photo-prompts.md (zum Lesen) und city-photo-jobs.json ([{ file, prompt }], für Stapelläufe).
// Ablage der Ergebnisse: images/prematch/cities/<datei>.webp bzw. images/prematch/regions/<region>-NN.webp.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2];
if (!out) { console.error('Aufruf: node scripts/prematch-photo-prompts.mjs <ausgabeordner>'); process.exit(1); }
mkdirSync(out, { recursive: true });

/** Wie data/prematchImages.ts citySlug. */
const slug = (city) => city.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const LANDS = [
  ['ger', 'Germany', ['t1', 't2']], ['gdr', 'Germany (former East Germany)', ['t1']], ['eng', 'England', ['t1', 't2']],
  ['ita', 'Italy', ['t1', 't2']], ['esp', 'Spain', ['t1', 't2']], ['fra', 'France', ['t1', 't2']],
  ['ned', 'the Netherlands', ['t1', 't2']], ['por', 'Portugal', ['t1', 't2']], ['bel', 'Belgium', ['t1', 't2']],
];
const have = new Set(existsSync(join(ROOT, 'images/prematch/cities')) ? readdirSync(join(ROOT, 'images/prematch/cities')).map((f) => f.replace(/\.webp$/, '')) : []);

// Stadt je Vereins-ID aus allen Vereinsdateien (DDR-Vereine stehen zum Teil in den deutschen Saisons)
const cityOf = {};
for (const f of readdirSync(join(ROOT, 'src/data/world/clubs'))) {
  const t = readFileSync(join(ROOT, 'src/data/world/clubs', f), 'utf8');
  for (const m of t.matchAll(/id: '([^']+)'[^}]*?city: (?:"([^"]+)"|'([^']+)')/g)) cityOf[m[1]] = m[2] ?? m[3];
}

const BASE = (place) => `Landscape 1536 × 1024. Calm photorealistic photograph of ${place}, seen from a typical well-known viewpoint, blue hour, soft light, slightly desaturated, horizon in the lower third, no people close to the camera, no readable signs, no logos, no text, no watermark. A single full-bleed photograph, not a collage. Recognisable local architecture and landmarks. Consistent restrained blue-hour photographic look for a football management game city profile.`;

const jobs = [];
let md = '';
const seen = new Set(have);
for (const [cc, country, tiers] of LANDS) {
  const t = readFileSync(join(ROOT, 'src/data/world/seasons', `${cc}.ts`), 'utf8');
  const cities = new Set();
  for (const m of t.matchAll(/\b(t[12])\w*: \[([^\]]*)\]/g)) {
    if (!tiers.includes(m[1])) continue;
    for (const x of m[2].matchAll(/'([^']+)'/g)) if (cityOf[x[1]]) cities.add(cityOf[x[1]]);
  }
  const todo = [...cities].sort((a, b) => a.localeCompare(b, 'de')).filter((c) => !seen.has(slug(c)));
  todo.forEach((c) => seen.add(slug(c)));
  if (!todo.length) continue;
  md += `### ${country.replace(/ \(.*/, '')}${cc === 'gdr' ? ' – DDR-Oberliga' : ''} (${todo.length})\n\n${todo.map((c) => `- ${c} → \`${slug(c)}.png\``).join('\n')}\n\n`;
  for (const c of todo) jobs.push({ file: `cities/${slug(c)}.png`, prompt: BASE(`the skyline of ${c}, ${country}`) });
}
const nCities = jobs.length;

// Regionen: je zehn Motive. Schlüssel = data/prematchImages.ts PHOTO_REGIONS.
const REGIONS = {
  'west-europe': 'a town in Germany, Austria, Switzerland, France or the Benelux: brick and half-timbered or stone facades, church spires, tidy streets',
  'british-isles': 'a town in England, Scotland, Wales or Ireland: red-brick terraced houses, chimney pots, slate roofs, grey stone churches',
  'north-europe': 'a town in Scandinavia or Finland: painted wooden houses, light timber, lakes or fjord water, pine forest',
  'south-europe': 'a town in Italy, Spain, Portugal or Greece: warm plastered facades, terracotta roofs, bell towers, Mediterranean light',
  'east-europe': 'a town in Central or Eastern Europe (Poland, Czechia, Hungary, the Balkans, the former Soviet Union): old town squares, onion or baroque domes, socialist-era apartment blocks at the edge',
  'middle-east': 'a city in the Middle East or the Arabian Peninsula: sand-coloured buildings, minarets and domes, palms, flat roofs, desert light',
  'central-south-asia': 'a city in Central or South Asia (Kazakhstan, Uzbekistan, India, Pakistan, Bangladesh, Sri Lanka, Nepal): dense colourful streets, domes and old caravan-city architecture, busy but calm',
  'east-asia': 'a city in Japan, Korea, China or Taiwan: dense modern towers next to traditional curved roofs, neon kept subtle, hills behind',
  'southeast-asia': 'a city in Southeast Asia (Thailand, Vietnam, Malaysia, Indonesia, the Philippines): tropical greenery, temple roofs, shophouses, humid evening air',
  'north-africa': 'a city in North Africa (Morocco, Algeria, Tunisia, Libya, Egypt): whitewashed and ochre medina walls, minarets, palms, Mediterranean or desert edge',
  'subsahara-africa': 'a city in sub-Saharan Africa: lively low-rise streets, red earth, jacaranda or acacia trees, colourful painted walls, a few modern towers',
  'north-america': 'a town in the United States or Canada: wide streets, wooden or brick houses, water tower, a small downtown skyline',
  'central-america-caribbean': 'a town in Mexico, Central America or the Caribbean: colourful colonial facades, church with twin towers, palm trees, sea nearby',
  'south-america': 'a city in South America: colonial plazas and cathedrals, colourful hillside houses, modern high-rises, mountains or sea behind',
  'oceania': 'a town in New Zealand, Australia or the Pacific islands: low wooden houses, green hills, harbour, lush palms on islands',
};
const MOTIFS = [
  'the old town square or main plaza',
  'a typical residential street with the glow of stadium floodlights in the distance',
  'a small local football ground with a modest stand at the edge of town',
  'the waterfront, river or harbour',
  'the main shopping street, shops closed, warm windows',
  'a view over the rooftops from a nearby hill',
  'the industrial outskirts with a railway line',
  'the main place of worship typical for the region (not a specific famous building)',
  'a park or promenade with trees',
  'the town centre at night with street lights',
];
let regionMd = '';
for (const [r, desc] of Object.entries(REGIONS)) {
  regionMd += `### ${r}\n\n${desc}\n\n`;
  MOTIFS.forEach((m, i) => {
    const file = `regions/${r}-${String(i + 1).padStart(2, '0')}.png`;
    regionMd += `- \`${file.slice(8)}\`: ${m}\n`;
    jobs.push({ file, prompt: BASE(`${m} in ${desc}`).replace('seen from a typical well-known viewpoint, ', '').replace('Recognisable local architecture and landmarks.', 'Generic and typical for the region, not one specific real town, no famous landmarks.') });
  });
  regionMd += '\n';
}

writeFileSync(join(out, 'city-photo-jobs.json'), JSON.stringify(jobs, null, 1));
writeFileSync(join(out, 'city-photo-prompts.md'), `# Stadtbilder für die Vorschau „Nächstes Spiel“

${nCities} Städte (alle Vereine, die je in der 1. oder 2. Liga von Deutschland, England, Italien, Spanien, Frankreich,
den Niederlanden, Portugal und Belgien gespielt haben, dazu die DDR-Oberliga) – ohne die ${have.size} Städte, die schon ein Bild haben.
Dazu je Region zehn allgemeine Bilder (${Object.keys(REGIONS).length} Regionen), die sich alle übrigen Städte teilen; jede Stadt bekommt
fest immer dasselbe davon.

Format immer **Querformat 1536 × 1024**, gleicher Look wie die bisherigen Stadtbilder (blaue Stunde, ruhig, leicht entsättigt).
Für Stapelläufe: \`city-photo-jobs.json\` enthält zu jeder Datei den fertigen Prompt.
Ergebnisse als PNG mit dem angegebenen Dateinamen hochladen (Ordner \`cities/\` und \`regions/\`); Umwandlung und Einbau übernehme ich.

## Prompt je Stadt

\`\`\`
${BASE('the skyline of [CITY], [COUNTRY]')}
\`\`\`

## Prompt je Regionsbild

\`\`\`
${BASE('[MOTIF] in [REGION]').replace('seen from a typical well-known viewpoint, ', '').replace('Recognisable local architecture and landmarks.', 'Generic and typical for the region, not one specific real town, no famous landmarks.')}
\`\`\`

## Städte

${md}## Regionen (je zehn Motive)

${regionMd}`);
console.log(`Städte ${nCities}, Regionsbilder ${jobs.length - nCities}`);
