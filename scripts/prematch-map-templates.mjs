// Kartenvorlagen für die Vorschau „Nächstes Spiel“ (Karte „Anreise“), je Land eine Vorlage zum
// Umgestalten in ChatGPT (Stil: Relief, Wunsch Pascal 12/2026) + Kalibrierung, damit die Pins sitzen.
// Aufruf: node scripts/prematch-map-templates.mjs <countries-10m.json> <ausgabeordner>
//   (countries-10m.json aus dem npm-Paket world-atlas@2.0.2, Natural Earth 1:10m, gemeinfrei: `npm pack world-atlas@2.0.2`)
// Erzeugt im Ausgabeordner: <cc>-template.png je Land, prompts.md (ein Prompt je Land) und schreibt
// src/data/prematchMapCalibration.ts (Projektion je Vorlage, gelesen von data/prematchImages.ts).
// Projektion wie PrematchMap.tsx: x = (lon − lon0) · pxPerDegLon, y = (lat1 − lat) · pxPerDegLat, pxPerDegLon = pxPerDegLat · cos(phi0).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [src, out] = process.argv.slice(2);
if (!src || !out) { console.error('Aufruf: node scripts/prematch-map-templates.mjs <countries-10m.json> <ausgabeordner>'); process.exit(1); }
mkdirSync(out, { recursive: true });

// Länder des Spiels (data/world/countries.ts): ISO-3166-Nummern der hervorgehobenen Fläche, Name, Relief-Hinweise.
// box = fester Ausschnitt [lon0, lon1, lat0, lat1] für sehr große Länder (sonst: Umriss + Rand).
const C = {
  ger: { iso: [276], name: 'Germany', fixed: { lon0: 4.7, lat1: 56.6074, k: 140.7272, c: 88.2759 / 140.7272, W: 1024, H: 1536, view: [60, 200, 900, 1150] }, // Vorlage 12/2026, Bild liegt schon vor
    hint: 'North German Plain in the north, the low mountain ranges in the middle (Harz, Thuringian Forest, Rhenish Slate Mountains, Ore Mountains), Black Forest in the south-west, Swabian and Franconian Jura, the Bavarian Alps along the southern border; rivers Rhine, Elbe, Danube, Main, Weser, Oder' },
  // Historische Staaten mit eigener Karte (Teilung aus scripts/prematch-map-historic.json, Berlin auf beiden Karten hervorgehoben)
  gdr: { iso: [9100, 9102], replace: [276], name: 'East Germany (the GDR, 1949–1990)', hint: 'the flat North German Plain with the many lakes of Mecklenburg and the Baltic coast with the islands Rügen and Usedom, the Harz on the western border, the Thuringian Forest, the Ore Mountains along the southern border, the Elbe Sandstone Mountains; rivers Elbe, Oder, Saale, Spree, Havel' },
  frg: { iso: [9101, 9102], replace: [276], name: 'West Germany (the FRG, 1949–1990; West Berlin as the small separate area in the east)', hint: 'North German Plain in the north, the Rhenish Slate Mountains, Harz foothills, Black Forest in the south-west, Swabian and Franconian Jura, the Bavarian Alps along the southern border; rivers Rhine, Main, Danube, Weser, Elbe' },
  yar: { conf: 'as', iso: [9110], replace: [887], name: 'North Yemen (1962–1990)', hint: 'the high Yemeni mountains and the Sanaa highlands down the west, the narrow hot Tihama coastal plain along the Red Sea, the desert edge of the Empty Quarter in the east' },
  ymd: { conf: 'as', iso: [9111], replace: [887], name: 'South Yemen (1967–1990)', hint: 'a narrow coastal plain along the Gulf of Aden, the rugged mountains and plateaus inland, the deep Wadi Hadramawt valley, the desert of the Empty Quarter in the north' },
  eng: { iso: [826], name: 'United Kingdom', hint: 'Scottish Highlands and Southern Uplands, the Pennines running north-south through northern England, the Lake District, Snowdonia and the Cambrian Mountains in Wales, Dartmoor in the south-west, the flat Fens and East Anglia; rivers Thames, Severn, Trent, Clyde' },
  sco: { iso: [826], name: 'United Kingdom', same: 'eng' },
  wal: { iso: [826], name: 'United Kingdom', same: 'eng' },
  nir: { iso: [826], name: 'United Kingdom', same: 'eng' },
  irl: { iso: [372], name: 'Ireland', hint: 'flat central lowlands, coastal mountains around the edge (Wicklow Mountains, MacGillycuddy\'s Reeks in Kerry, Connemara, Donegal highlands), River Shannon running north-south through the middle' },
  ita: { iso: [380], name: 'Italy', hint: 'the Alps arching along the whole northern border, the flat Po Valley below them, the Apennines running down the full length of the peninsula, Mount Etna on Sicily, mountainous Sardinia; rivers Po, Tiber, Arno' },
  esp: { iso: [724], name: 'Spain', hint: 'the high central plateau (Meseta) crossed by the Central System, the Pyrenees in the north-east, Cantabrian Mountains along the north coast, Sierra Nevada in the south, Ebro valley in the north-east; rivers Ebro, Tagus, Douro, Guadalquivir; Balearic Islands' },
  fra: { iso: [250], name: 'France', box: [-5.2, 9.6, 41.3, 51.1], hint: 'Paris Basin lowlands in the north, Massif Central in the south-centre, the Alps on the south-eastern border, the Pyrenees along the Spanish border, the Jura and the Vosges in the east, mountainous Corsica; rivers Seine, Loire, Rhône, Garonne, Rhine' },
  ned: { iso: [528], name: 'Netherlands', hint: 'almost completely flat low country, polders and dunes along the coast, the large IJsselmeer lake, the slightly hilly south-east corner of Limburg; rivers Rhine, Maas and Waal delta' },
  por: { iso: [620], name: 'Portugal', hint: 'mountainous north and centre (Serra da Estrela), flat rolling Alentejo plains in the south, the Algarve coast; rivers Douro and Tagus' },
  bel: { iso: [56], name: 'Belgium', hint: 'flat Flanders lowlands in the north-west, central plateau, the forested hills of the Ardennes in the south-east; rivers Scheldt and Meuse' },
  aut: { iso: [40], name: 'Austria', hint: 'the Alps covering most of the west and south (highest around the Grossglockner), the Danube valley and the flat Vienna Basin in the north-east, the Bohemian Massif hills north of the Danube' },
  sui: { iso: [756], name: 'Switzerland', hint: 'the high Alps across the south, the Jura range in the north-west, the hilly Swiss Plateau between them with large lakes (Lake Geneva, Lake Zurich, Lake Constance at the border)' },
  lux: { iso: [442], name: 'Luxembourg', hint: 'forested Ardennes hills (Oesling) in the north, gentler Gutland in the south, the Moselle valley on the eastern border' },
  swe: { iso: [752], name: 'Sweden', hint: 'the Scandinavian Mountains along the Norwegian border in the north-west, forested hills and countless lakes, the flat Skåne plain in the south, the big lakes Vänern and Vättern' },
  nor: { iso: [578], name: 'Norway', box: [4.5, 31.2, 57.9, 71.2], hint: 'mountainous almost everywhere, deep fjords along the west coast, the high plateaus Hardangervidda and Jotunheimen in the south, Lofoten islands in the north' },
  den: { iso: [208], name: 'Denmark', hint: 'very flat low country, the Jutland peninsula and the islands Zealand and Funen, gentle moraine hills, no mountains' },
  fin: { iso: [246], name: 'Finland', hint: 'low and flat, covered with thousands of lakes (Lakeland in the south-east), forests, low fells in Lapland in the far north' },
  isl: { iso: [352], name: 'Iceland', hint: 'volcanic highland interior, the large Vatnajökull ice cap in the south-east, glaciers and fjords, coastal lowlands in the south-west' },
  urs: { iso: [643, 804, 112, 233, 428, 440, 498, 268, 51, 31], name: 'the European part of the Soviet Union', box: [19, 60, 41, 63], hint: 'the vast flat East European Plain, the Ural Mountains on the far eastern edge, the Caucasus in the south between the Black Sea and the Caspian Sea, the Carpathians in the south-west; rivers Volga, Dnieper, Don' },
  rus: { iso: [643], name: 'European Russia', box: [26, 62, 42, 63], hint: 'the vast flat East European Plain, the Ural Mountains on the eastern edge, the Caucasus in the far south; rivers Volga, Don' },
  ukr: { iso: [804], name: 'Ukraine', hint: 'mostly flat steppe and plains, the Carpathian Mountains in the far west, the Crimean Mountains on the southern tip of Crimea; River Dnieper through the middle' },
  yug: { iso: [688, 191, 70, 705, 807, 499, 9001], name: 'Yugoslavia (all of its former republics together)', hint: 'the Dinaric Alps along the Adriatic coast, the flat Pannonian Plain in the north (Vojvodina, Slavonia), the Julian Alps in Slovenia, mountains in the south; rivers Danube, Sava, Drava' },
  srb: { iso: [688], name: 'Serbia', hint: 'flat Pannonian Plain (Vojvodina) in the north, hilly and mountainous centre and south, Carpathian and Balkan mountains in the east; rivers Danube, Sava, Morava' },
  cro: { iso: [191], name: 'Croatia', hint: 'the Dinaric Alps (Velebit) along the long Adriatic coast with many islands, flat Slavonian plain in the north-east; rivers Sava and Drava' },
  tch: { iso: [203, 703], name: 'Czechoslovakia (Czech Republic and Slovakia together)', hint: 'the Bohemian basin ringed by low mountains (Ore Mountains, Sudetes, Bohemian Forest) in the west, the high Tatras and the Carpathians in Slovakia, the Danube lowland in the south-west of Slovakia' },
  cze: { iso: [203], name: 'Czech Republic', hint: 'the Bohemian basin ringed by low mountains (Ore Mountains, Krkonoše/Sudetes, Bohemian Forest), Moravian lowlands in the east; rivers Vltava and Elbe' },
  svk: { iso: [703], name: 'Slovakia', hint: 'the Carpathians covering most of the country with the High Tatras in the north, the flat Danube lowland in the south-west' },
  pol: { iso: [616], name: 'Poland', hint: 'flat lowlands across most of the country, lake districts in the north (Masuria), the Sudetes and the Tatra/Carpathian mountains along the southern border; rivers Vistula and Oder' },
  hun: { iso: [348], name: 'Hungary', hint: 'mostly the flat Great Hungarian Plain, Lake Balaton, low hills in the north (Mátra); rivers Danube and Tisza' },
  rou: { iso: [642], name: 'Romania', hint: 'the Carpathian Mountains arching through the middle, the Transylvanian Plateau inside the arch, flat plains in the south and east, the Danube Delta on the Black Sea' },
  bul: { iso: [100], name: 'Bulgaria', hint: 'the Balkan Mountains across the middle, the Danube plain in the north, the Rila and Pirin mountains in the south-west, the Rhodopes in the south, the Thracian plain' },
  alb: { iso: [8], name: 'Albania', hint: 'mountainous north, east and south (Albanian Alps), narrow coastal plain along the Adriatic' },
  gre: { iso: [300], name: 'Greece', hint: 'mountainous mainland with the Pindus range down the middle, Mount Olympus, the Peloponnese, countless Aegean islands, Crete' },
  tur: { iso: [792], name: 'Turkey', hint: 'the high Anatolian plateau in the centre, the Pontic Mountains along the Black Sea coast, the Taurus Mountains along the Mediterranean, high mountains in the east (Mount Ararat), the Bosporus' },
  cyp: { iso: [196, 9002, 9003, 9004, 9005], name: 'Cyprus', hint: 'the Troodos Mountains in the south-west, the Kyrenia range along the north coast, the flat Mesaoria plain between them' },
  mlt: { iso: [470], name: 'Malta', hint: 'small low limestone islands Malta, Gozo and Comino, gentle hills and cliffs in the south-west' },
  isr: { iso: [376], name: 'Israel', hint: 'coastal plain along the Mediterranean, hills of Galilee and Judea, the Jordan valley and the Dead Sea depression in the east, the Negev desert in the south' },
};
for (const c of Object.values(C)) c.conf ??= 'eu';
// Alle übrigen Länder des Spiels (Erste Ligen data/world/leagues, Kontinente data/world/continents):
// scripts/prematch-map-countries.json – Code, Länderschlüssel, ISO-Nummer (Natural Earth), englischer Name, ggf. Ausschnitt.
const MORE = JSON.parse(readFileSync(join(ROOT, 'scripts', 'prematch-map-countries.json'), 'utf8'));
for (const m of MORE) if (!C[m.cc]) C[m.cc] = m;

const topo = JSON.parse(readFileSync(src, 'utf8'));
const [sx, sy] = topo.transform.scale, [tx, ty] = topo.transform.translate;
const arcs = topo.arcs.map((a) => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; const lon = x * sx + tx; return [lon < -168 ? lon + 360 : lon, y * sy + ty]; }); }); // Russland über die Datumsgrenze: Ostspitze nach +180° rücken
const ring = (idx) => { const pts = []; for (const i of idx) { const a = i < 0 ? [...arcs[~i]].reverse() : arcs[i]; pts.push(...(pts.length ? a.slice(1) : a)); } return pts; };
const polysOf = (g) => (g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : []).map((p) => p.map(ring));
// Gebiete ohne ISO-Nummer in Natural Earth: eigene Nummern (Kosovo zu Jugoslawien, Nordzypern & Co. zu Zypern)
const NO_ISO = { Kosovo: 9001, 'N. Cyprus': 9002, 'Cyprus U.N. Buffer Zone': 9003, Dhekelia: 9004, Akrotiri: 9005 };
const geoms = topo.objects.countries.geometries.map((g) => ({ id: Number(g.id) || NO_ISO[g.properties?.name] || -1, polys: polysOf(g) }));
// Historische Teilungen (Natural Earth Admin-1, scripts/prematch-map-historic.json): BRD 9101, DDR 9100, Berlin 9102,
// Nordjemen 9110, Südjemen 9111 – nur auf den Karten mit `replace` (dort ersetzen sie Deutschland/Jemen).
for (const h of JSON.parse(readFileSync(join(ROOT, 'scripts', 'prematch-map-historic.json'), 'utf8'))) geoms.push({ id: h.id, polys: h.polys, historic: true });

/** Umriss-Box der hervorgehobenen Länder (kleine ferne Inseln ignoriert: nur Ringe mit ≥ 2 % der größten Fläche). */
function bboxOf(isos) {
  const rings = geoms.filter((g) => isos.includes(g.id)).flatMap((g) => g.polys.map((p) => p[0]));
  const area = (r) => { let s = 0; for (let i = 0; i < r.length - 1; i++) s += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return Math.abs(s / 2); };
  const max = Math.max(...rings.map(area));
  const keep = rings.filter((r) => area(r) >= max * 0.02);
  const xs = keep.flat().map((p) => p[0]), ys = keep.flat().map((p) => p[1]);
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
}

const calib = {};
const browser = await chromium.launch();
const page = await browser.newPage();
const md = {};
for (const [cc, def] of Object.entries(C)) {
  if (def.same) continue;
  let [lo0, lo1, la0, la1] = def.box ?? bboxOf(def.iso);
  const phi0 = (la0 + la1) / 2; let c = Math.cos((phi0 * Math.PI) / 180);
  const bw = (lo1 - lo0) * c, bh = la1 - la0;
  // Format wie ChatGPT es liefert: Hochformat, Querformat oder quadratisch
  const ratio = bw / bh;
  const [W, H] = def.fixed ? [def.fixed.W, def.fixed.H] : ratio < 0.8 ? [1024, 1536] : ratio > 1.25 ? [1536, 1024] : [1024, 1024];
  const pad = 0.1;
  const k = def.fixed ? def.fixed.k : Math.min(W * (1 - 2 * pad) / bw, H * (1 - 2 * pad) / bh);
  const lonC = (lo0 + lo1) / 2, latC = (la0 + la1) / 2;
  let lon0 = lonC - W / (2 * c * k), lat1 = latC + H / (2 * k);
  if (def.fixed) { c = def.fixed.c; lon0 = def.fixed.lon0; lat1 = def.fixed.lat1; }
  const P = ([lon, lat]) => `${((lon - lon0) * c * k).toFixed(1)} ${((lat1 - lat) * k).toFixed(1)}`;
  const vis = (pts) => pts.some(([lo, la]) => lo > lon0 - 8 && lo < lon0 + W / (c * k) + 8 && la < lat1 + 6 && la > lat1 - H / k - 6);
  let other = '', main = '';
  const hist = {}; // Nachbarteile einer Teilung je Gebiet (eigene Fläche, damit Ländergrenzen innen nicht erscheinen)
  for (const g of geoms) {
    let d = '';
    for (const p of g.polys) for (const r of p) { if (!vis(r)) continue; d += 'M' + r.map(P).join('L') + 'Z'; }
    if (!d || (g.historic ? !def.replace : def.replace?.includes(g.id))) continue;
    if (def.iso.includes(g.id)) main += d; else if (g.historic) hist[g.id] = (hist[g.id] ?? '') + d; else other += d;
  }
  // Ausschnitt fürs Spiel: Umriss + 6 % Rand, Seitenverhältnis wie die Kartenfläche (≈ 418 × 430)
  const x0 = (lo0 - lon0) * c * k, x1 = (lo1 - lon0) * c * k, y0 = (lat1 - la1) * k, y1 = (lat1 - la0) * k;
  let vw = (x1 - x0) * 1.12, vh = (y1 - y0) * 1.12;
  const want = 418 / 430;
  if (vw / vh < want) vw = vh * want; else vh = vw / want;
  const vx = Math.max(0, Math.min(W - vw, (x0 + x1) / 2 - vw / 2)), vy = Math.max(0, Math.min(H - vh, (y0 + y1) / 2 - vh / 2));
  calib[cc] = { width: W, height: H, lon0: +lon0.toFixed(4), lat1: +lat1.toFixed(4), pxPerDegLon: +(c * k).toFixed(4), pxPerDegLat: +k.toFixed(4),
    view: def.fixed?.view ?? [Math.round(vx), Math.round(vy), Math.round(Math.min(vw, W)), Math.round(Math.min(vh, H))] };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<rect width="${W}" height="${H}" fill="#c9d3d8"/>
<path d="${other}" fill="#e9e6de" stroke="#7d868c" stroke-width="1.3" stroke-linejoin="round"/>
${Object.values(hist).map((h) => `<path d="${h}" fill="none" stroke="#7d868c" stroke-width="2.6" stroke-linejoin="round"/><path d="${h}" fill="#e9e6de"/>`).join("")}
${def.iso.length > 1 || def.replace
    // mehrere Gebiete als ein Land (UdSSR, Jugoslawien, Tschechoslowakei, Zypern): nur die Außengrenze schwarz
    ? `<path d="${main}" fill="none" stroke="#000" stroke-width="5.2" stroke-linejoin="round"/><path d="${main}" fill="#a9bf8a"/>`
    : `<path d="${main}" fill="#a9bf8a" stroke="#000" stroke-width="2.6" stroke-linejoin="round"/>`}</svg>`;
  await page.setViewportSize({ width: W, height: H });
  await page.setContent(`<body style="margin:0">${svg}</body>`);
  await page.screenshot({ path: join(out, `${cc}-template.png`) });
  const fmt = W > H ? 'landscape 1536 × 1024' : W < H ? 'portrait 1024 × 1536' : 'square 1024 × 1024';
  const used = Object.entries(C).filter(([, d]) => d.same === cc).map(([k]) => k);
  const done = cc === 'ger' ? ' · erledigt, dein Bild ist eingebaut' : '';
  md[def.conf] = (md[def.conf] ?? '') + `### ${cc}${used.length ? ` (auch für ${used.join(', ')})` : ''} – ${def.name.replace(/^the /, '')}${done}\n\nVorlage: \`${cc}-template.png\` · Format **${fmt}** · speichern als \`${cc}.png\`\n\n` +
    '```\n' + prompt(def.name, fmt, def.hint) + '\n```\n\n';
  console.log(cc, W, H);
}
await browser.close();

function prompt(name, fmt, hint) {
  const terrain = hint ?? `the real mountain ranges, highlands, plateaus, valleys, plains, deserts, lakes and rivers of ${name}, each at its true position and true relative height`;
  return `Attachment 1 is a map template, attachment 2 is a style example (a finished map of Germany). Turn attachment 1 into a finished shaded-relief map in exactly the style of attachment 2. Output exactly ${fmt}, same framing as attachment 1.
GEOMETRY (most important): do not crop, zoom, rotate, shift or redraw anything. Every coastline, island, lake shore and border must stay at exactly the same pixel position as in attachment 1; trace them precisely. Do not copy any shapes from attachment 2, only its look.
STYLE (as in attachment 2):
- The green country is ${name}. Paint it with a realistic shaded relief (hillshade lit from the north-west) in natural greens: lowlands soft green, hills olive and ochre, high mountains light brown with pale grey-white peaks; real deserts may turn a little toward sand-olive, but the country must stay the clearly highlighted green one. Give it a crisp black outline exactly on its border.
- All neighbouring countries: the same realistic relief, but desaturated and pale (light grey-beige), with thin dark grey borders.
- Sea and large lakes: calm blue-grey with a very subtle lighter tone near the coasts.
- Rivers: thin light-blue lines along their real courses, more visible inside ${name}, faint in the neighbours.
REAL TERRAIN: the relief must match the real world at the correct positions – ${terrain}. Flat regions must look flat, mountains only where they really are.
NO text, no labels, no city dots, no roads, no compass, no legend, no scale bar, no frame, no flags, no watermark. Clean, like a premium printed atlas, so a game can place its own location pins on top.`;
}

const CONF = { eu: 'Europa', af: 'Afrika', as: 'Asien', na: 'Nord- und Mittelamerika, Karibik', sa: 'Südamerika', oc: 'Ozeanien' };
const n = Object.values(C).filter((d) => !d.same).length;
writeFileSync(join(out, 'prompts.md'), `# Länderkarten im Reliefstil (Vorschau „Nächstes Spiel“)

${n} Karten für alle Länder im Spiel. So geht's je Land:

1. Neuen Chat in ChatGPT öffnen (jedes Land in einem eigenen Chat, sonst vermischen sich die Karten).
2. Zwei Bilder anhängen: zuerst die Vorlage \`<code>-template.png\`, dann \`style-example-germany.png\` (deine Deutschlandkarte als Stilvorbild).
3. Den Prompt des Landes einfügen.
4. Das Ergebnis als \`<code>.png\` speichern und hochladen; ich prüfe es gegen die echten Grenzen und baue es ein.

Die DDR nutzt die Deutschlandkarte, Schottland/Wales/Nordirland die Karte von Großbritannien, Nord- und Südjemen die Karte des Jemen.
UdSSR, Jugoslawien und Tschechoslowakei haben nur ihre Außengrenze.

${Object.entries(CONF).filter(([k]) => md[k]).map(([k, t]) => `## ${t}\n\n${md[k]}`).join('')}`);
const ts = `// =============================================================================
// ERZEUGT von scripts/prematch-map-templates.mjs – nicht von Hand ändern.
// Projektion je Kartenvorlage der Vorschau „Nächstes Spiel“ (data/prematchImages.ts, PrematchMap.tsx):
// x = (lon − lon0) · pxPerDegLon, y = (lat1 − lat) · pxPerDegLat; view = gezeigter Ausschnitt [x, y, b, h].
// =============================================================================
/* eslint-disable */
export const MAP_CALIBRATION_DATA: Record<string, { width: number; height: number; lon0: number; lat1: number; pxPerDegLon: number; pxPerDegLat: number; view: [number, number, number, number] }> = {
${Object.entries(calib).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n')}
};

/** Länder ohne eigene Vorlage nutzen die Karte eines anderen (DDR → Deutschland, Großbritannien gemeinsam). */
export const MAP_ALIAS: Record<string, string> = ${JSON.stringify(Object.fromEntries(Object.entries(C).filter(([, d]) => d.same).map(([k, d]) => [k, d.same])))};

/** Länderschlüssel (data/countryFlags.ts) → Kartencode für Länder außerhalb von data/world/countries.ts. */
export const MAP_KEY: Record<string, string> = ${JSON.stringify(Object.fromEntries(MORE.map((m) => [m.key, m.cc])))};

/** Kontinent je Kartencode außerhalb Europas (Regionen der Stadtbilder, data/prematchImages.ts). */
export const MAP_CONF: Record<string, string> = ${JSON.stringify(Object.fromEntries(Object.entries(C).filter(([, d]) => d.conf !== "eu").map(([k, d]) => [k, d.conf])))};
`;
writeFileSync(join(ROOT, 'src', 'data', 'prematchMapCalibration.ts'), ts);
