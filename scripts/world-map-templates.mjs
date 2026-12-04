// Weltkarte der Jugendcamps (views/youth/camps/CampWorldMap.tsx) im Reliefstil der Länderkarten (Wunsch Pascal 12/2026):
// flächentreue Projektion Equal Earth statt Mercator, verschieb- und zoombar. Erzeugt die Vorlagen zum Umgestalten in ChatGPT:
//   world-template.png             Übersicht, ganze Welt (1536 × 1024, Weltfläche mittig, oben/unten Meer)
//   tile-r<Zeile>c<Spalte>-template.png  Kacheln für den Zoom (4 × 3, je 1536 × 1024 inkl. Überlappung)
//   prompts.md                     ein Prompt je Bild
// und schreibt src/data/worldMapFrame.ts (Rahmen + Kacheln, gelesen von data/equalEarth.ts).
// Aufruf: node scripts/world-map-templates.mjs <countries-50m.json> <ausgabeordner>
//   (countries-50m.json aus dem npm-Paket world-atlas@2.0.2, Natural Earth 1:50m, gemeinfrei: `npm pack world-atlas@2.0.2`)
// Rahmen: X = (x + XMAX) · S, Y = (YN − y) · S mit (x, y) = Equal Earth (Šavrič, Patterson, Jenny 2018) in Einheiten.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [src, out] = process.argv.slice(2);
if (!src || !out) { console.error('Aufruf: node scripts/world-map-templates.mjs <countries-50m.json> <ausgabeordner>'); process.exit(1); }
mkdirSync(out, { recursive: true });

// ---- Equal Earth -----------------------------------------------------------
const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2;
const ee = (lon, lat) => {
  const t = Math.asin(M * Math.sin((lat * Math.PI) / 180)), t2 = t * t, t6 = t2 * t2 * t2;
  return [((lon * Math.PI) / 180) * Math.cos(t) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))), t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))];
};
const XMAX = ee(180, 0)[0];

// ---- Rahmen & Kacheln --------------------------------------------------------
const TW = 1536, TH = 1024, O = 96;            // Kachelbild (ChatGPT-Querformat), Überlappung je Seite
const CW = TW - 2 * O, CH = TH - 2 * O;        // Kern einer Kachel
const COLS = 4, ROWS = 3;
const FW = COLS * CW, FH = ROWS * CH;          // Rahmen in Pixeln der Detailstufe
const S = FW / (2 * XMAX);
const LAT_N = 84, LAT_S = -58;                 // ohne Antarktis
const yN = ee(0, LAT_N)[1], yS = ee(0, LAT_S)[1];
const YN = (yN + yS) / 2 + FH / (2 * S);       // Weltfläche senkrecht mittig im Rahmen
const P = (lon, lat) => { const [x, y] = ee(lon, lat); return [(x + XMAX) * S, (YN - y) * S]; };
// Übersicht: ganzer Rahmen in 1536 Breite, senkrecht mittig
const F = TW / FW, OY = (TH - FH * F) / 2;

// ---- Natural Earth -------------------------------------------------------------
const topo = JSON.parse(readFileSync(src, 'utf8'));
const [sx, sy] = topo.transform.scale, [tx, ty] = topo.transform.translate;
const arcs = topo.arcs.map((a) => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; return [x * sx + tx, y * sy + ty]; }); });
const ring = (idx) => { const pts = []; for (const i of idx) { const a = i < 0 ? [...arcs[~i]].reverse() : arcs[i]; pts.push(...(pts.length ? a.slice(1) : a)); } return pts; };
// Datumsgrenze: Längen fortlaufend machen; was über ±180° hinausragt, als zweite Kopie auf der anderen Seite
// (beide werden am Weltumriss abgeschnitten, siehe OUTLINE)
const wrap = (r) => {
  const u = []; let prev = null;
  for (let [lo, la] of r) { if (prev !== null) { while (lo - prev > 180) lo -= 360; while (lo - prev < -180) lo += 360; } u.push([lo, la]); prev = lo; }
  const out = [u];
  if (u.some(([lo]) => lo > 180)) out.push(u.map(([lo, la]) => [lo - 360, la]));
  if (u.some(([lo]) => lo < -180)) out.push(u.map(([lo, la]) => [lo + 360, la]));
  return out;
};
const polysOf = (g) => (g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : []).map((p) => p.map(ring));
const rings = topo.objects.countries.geometries.filter((g) => Number(g.id) !== 10) // Antarktis
  .flatMap((g) => polysOf(g).flat()).flatMap(wrap).map((r) => r.map(([lo, la]) => P(lo, la)));

// Ländergrenzen: gemeinsame Bögen (in zwei Ländern benutzt) = Grenze, sonst Küste
const use = new Map();
for (const g of topo.objects.countries.geometries) for (const p of (g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : [])) for (const r of p) for (const i of r) { const k = i < 0 ? ~i : i; use.set(k, (use.get(k) ?? 0) + 1); }
const borders = [...use].filter(([, n]) => n > 1).flatMap(([k]) => wrap(arcs[k])).map((r) => r.map(([lo, la]) => P(lo, la)));

const pathOf = (list, fx, fy, bx, x0, y0, x1, y1, close, all = false) => {
  let d = '';
  for (const r of list) {
    if (!all && !r.some(([x, y]) => x > x0 - 40 && x < x1 + 40 && y > y0 - 40 && y < y1 + 40)) continue;
    d += 'M' + r.map(([x, y]) => `${((x - bx) * fx).toFixed(1)} ${((y - y0) * fy + (close === 'ov' ? OY : 0)).toFixed(1)}`).join('L') + (close ? 'Z' : '');
  }
  return d;
};
// Weltumriss (Meridiane ±180°) als Schnittmaske
const OUTLINE = [];
for (let la = -90; la <= 90; la += 1) OUTLINE.push(P(180, la));
for (let la = 90; la >= -90; la -= 1) OUTLINE.push(P(-180, la));
const svgOf = (land, bord, sw, clip) => `<svg xmlns="http://www.w3.org/2000/svg" width="${TW}" height="${TH}">
<rect width="${TW}" height="${TH}" fill="#c9d3d8"/>
<clipPath id="w"><path d="${clip}"/></clipPath><g clip-path="url(#w)">
<path d="${land}" fill="#a9bf8a" stroke="#2b3238" stroke-width="${sw}" stroke-linejoin="round" fill-rule="nonzero"/>
<path d="${bord}" fill="none" stroke="#6d777d" stroke-width="${sw * 0.7}" stroke-linejoin="round"/></g></svg>`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setViewportSize({ width: TW, height: TH });
const shot = async (svg, file) => { await page.setContent(`<body style="margin:0">${svg}</body>`); await page.screenshot({ path: join(out, file) }); };

// Übersicht (Grenzen mit demselben senkrechten Versatz wie die Landflächen)
{
  const bord = borders.map((r) => 'M' + r.map(([x, y]) => `${(x * F).toFixed(1)} ${(y * F + OY).toFixed(1)}`).join('L')).join('');
  await shot(svgOf(pathOf(rings, F, F, 0, 0, 0, FW, FH, 'ov'), bord, 0.8, pathOf([OUTLINE], F, F, 0, 0, 0, FW, FH, 'ov', true)), 'world-template.png');
}

// Kacheln (Land-Anteil im Kern, reine Meerkacheln entfallen)
const tiles = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  const x0 = c * CW - O, y0 = r * CH - O, x1 = x0 + TW, y1 = y0 + TH;
  const cx0 = c * CW, cy0 = r * CH;
  const pts = rings.flat().filter(([x, y]) => x >= cx0 && x < cx0 + CW && y >= cy0 && y < cy0 + CH).length;
  const land = pts > 500; // r2c0: nur winzige Pazifikinseln → Übersicht genügt
  const id = `r${r}c${c}`;
  if (land) await shot(svgOf(pathOf(rings, 1, 1, x0, x0, y0, x1, y1, true), pathOf(borders, 1, 1, x0, x0, y0, x1, y1, false), 1.4, pathOf([OUTLINE], 1, 1, x0, x0, y0, x1, y1, true, true)), `tile-${id}-template.png`);
  tiles.push({ id, r, c, land });
  console.log(id, land ? 'Land' : 'Meer', pts);
}
await browser.close();

// ---- Inhalt je Kachel (für den Prompt): Breiten-/Längen-Spanne des Kerns ----------------------------
const inv = (X, Y) => { // Rahmen → lon/lat (Newton auf y, dann x)
  const y = YN - Y / S, x = X / S - XMAX;
  let t = y / A1;
  for (let i = 0; i < 12; i++) { const t2 = t * t, t6 = t2 * t2 * t2; t -= (t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2)) - y) / (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)); }
  const t2 = t * t, t6 = t2 * t2 * t2;
  const lon = (x * M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)) / Math.cos(t)) * 180 / Math.PI;
  return [lon, Math.asin(Math.max(-1, Math.min(1, Math.sin(t) / M))) * 180 / Math.PI]; // über dem Pol: ±90°
};
const HINT = {
  r0c0: 'Alaska with the Alaska Range and the Brooks Range, the Aleutian islands, the Yukon, the Coast Mountains of British Columbia, the Rocky Mountains, the Cascades and the Sierra Nevada, the Great Basin desert, the Pacific coast of the United States',
  r0c1: 'most of Canada and the United States east of the Rockies: the Great Plains, the Canadian Shield with countless lakes, Hudson Bay, the Arctic islands, the Great Lakes, the Appalachians, Florida, Labrador, Newfoundland, Greenland with its white ice sheet and dark coastal mountains',
  r0c2: 'Europe, North Africa, the Middle East and Central Asia: the Alps, Pyrenees, Carpathians, Scandinavian Mountains, the British Isles, Iceland, the East European Plain, the Ural Mountains, the West Siberian Plain, the Caucasus, the Anatolian plateau, the Atlas Mountains and the northern Sahara, the Nile valley, the Iranian plateau, the Caspian Sea, the Kazakh steppe, the Pamir and the western Himalaya',
  r0c3: 'East Asia and eastern Siberia: the Central Siberian Plateau, the mountains of north-east Siberia, Kamchatka, Lake Baikal, Mongolia and the Gobi, the Tibetan Plateau and the eastern Himalaya, the North China Plain, Korea, Japan',
  r1c0: 'the eastern Pacific Ocean with the Hawaiian islands, the Pacific coast of Mexico and Baja California at the right edge',
  r1c1: 'Mexico and Central America with the Sierra Madre, the Gulf of Mexico, the Caribbean islands, northern South America with the Andes of Colombia, Ecuador and Peru, the Amazon rainforest basin, the Guiana Highlands, the Galápagos islands',
  r1c2: 'Africa from the Sahara to the Congo basin, the Arabian Peninsula and India: the Sahara and the Sahel, the Ethiopian Highlands, the East African Rift with Kilimanjaro and Lake Victoria, the Congo rainforest, the Gulf of Guinea coast, the Red Sea, the Arabian desert, the Deccan plateau, the Ganges plain, the southern slope of the Himalaya, Sri Lanka',
  r1c3: 'South-East Asia and the western Pacific: Indochina, the Malay Peninsula, Sumatra, Java, Borneo, Sulawesi, the Philippines, New Guinea with its central mountain ranges, the islands of Micronesia and Melanesia, the north of Australia',
  r2c1: 'southern South America: the Andes running down the whole west side to Tierra del Fuego, the Atacama desert, the Altiplano and Lake Titicaca, the Gran Chaco, the Pampas, Patagonia, the Brazilian Highlands, the Paraná river, the Falkland Islands',
  r2c2: 'southern Africa: the Kalahari and Namib deserts, the Drakensberg, the high veld, the Zambezi, Madagascar with its central highlands, Lake Malawi and Lake Tanganyika',
  r2c3: 'Australia (the Great Dividing Range in the east, the red-ochre deserts of the interior, Lake Eyre), Tasmania, New Zealand with the Southern Alps, the islands of Melanesia and Polynesia',
};

const prompt = (what, fmt, terrain, ref) => `${ref ? 'Attachment 1 is a map template, attachment 2 is a style example (a finished map of Germany), attachment 3 is the finished world map: use it only as the colour reference.' : 'Attachment 1 is a map template, attachment 2 is a style example (a finished map of Germany).'} Turn attachment 1 into a finished shaded-relief map of ${what} in the style of the green country in attachment 2. Output exactly ${fmt}, same framing as attachment 1. The map uses the Equal Earth projection; keep it exactly as in attachment 1.
GEOMETRY (most important): do not crop, zoom, rotate, shift, mirror or redraw anything. Every coastline, island, lake shore and border must stay at exactly the same pixel position as in attachment 1; trace them precisely. Do not copy any shapes from attachment 2, only its look.
STYLE:
- ALL land is painted like the highlighted country in attachment 2: realistic shaded relief (hillshade lit from the north-west) in natural colours. Lowlands soft green, hills olive and ochre, high mountains light brown with pale grey-white peaks; real deserts warm sand and light ochre, tundra and the Arctic pale grey-green, ice sheets and glaciers (Greenland, Arctic islands) soft white with light blue-grey shading.
- Country borders: thin dark grey lines exactly where they are in attachment 1. Coastlines: a fine darker line.
- Sea: calm blue-grey (same tone as attachment 1) with a very subtle lighter tone near the coasts and a very faint darker tone in the deep ocean.
- Large rivers and lakes: thin light-blue lines and areas at their real positions.${ref ? '\n- Colours, light direction and level of detail must match attachment 3 exactly, so that this image joins seamlessly with the neighbouring sections.' : ''}
REAL TERRAIN: the relief must match the real world at the correct positions – ${terrain}. Flat regions must look flat, mountains only where they really are.
NO text, no labels, no city dots, no roads, no graticule or grid lines, no compass, no legend, no scale bar, no frame, no flags, no watermark. Clean, like a premium printed atlas, so a game can place its own location pins on top.`;

const deg = (v, p, n) => `${Math.abs(Math.round(v))}° ${v >= 0 ? p : n}`;
let md = `# Weltkarte im Reliefstil (Jugendcamps im Ausland)

Die Karte nutzt die flächentreue Projektion **Equal Earth** (seit 2018, statt Mercator): Afrika und Südamerika in echter Größe, Europa und Grönland nicht mehr aufgebläht.
Damit man zoomen kann, gibt es zwei Stufen: eine **Übersicht** (ganze Welt in einem Bild) und **${tiles.filter((t) => t.land).length} Kacheln** für die Nahansicht. Reine Meerkacheln fallen weg.

So geht's:

1. **Zuerst die Übersicht**: neuen Chat in ChatGPT, zwei Bilder anhängen: \`world-template.png\`, dann \`style-example-germany.png\` (deine Deutschlandkarte). Prompt „Übersicht“ einfügen. Ergebnis als \`world.png\` speichern.
2. **Dann je Kachel** einen neuen Chat: drei Bilder anhängen: die Kachel-Vorlage, \`style-example-germany.png\` und deine fertige \`world.png\` (damit die Farben überall gleich werden). Prompt der Kachel einfügen. Ergebnis als \`tile-rXcY.png\` speichern.
3. Bilder hier hochladen; ich prüfe sie gegen die echten Küsten und baue sie ein. Die Kacheln überlappen sich am Rand um ${O} Pixel, das Spiel schneidet den Rand weg, damit die Nähte sauber sitzen.

Die Übersicht allein reicht schon fürs Spiel, die Kacheln machen die Karte beim Hineinzoomen scharf. Fehlt eine Kachel, zeigt das Spiel dort die Übersicht.

## Übersicht

Vorlage: \`world-template.png\` · Format **landscape 1536 × 1024** · speichern als \`world.png\`

\`\`\`
${prompt('the whole world (without Antarctica)', 'landscape 1536 × 1024', 'the Rocky Mountains and the Andes along the western edge of the Americas, the Amazon basin, the Sahara, the East African Rift, the Alps, the Himalaya and the Tibetan Plateau, the Siberian plains, the Australian deserts, the Greenland ice sheet', false)}
\`\`\`

## Kacheln (für den Zoom)

`;
for (const t of tiles.filter((x) => x.land)) {
  const [, la0] = inv(t.c * CW, t.r * CH), [, la1] = inv(t.c * CW + CW, t.r * CH + CH);
  const what = `a section of the world map (rows top to bottom ${t.r + 1}/${ROWS}, columns left to right ${t.c + 1}/${COLS}; roughly ${deg(la0, 'N', 'S')} to ${deg(la1, 'N', 'S')})`;
  md += `### Kachel ${t.id} – Zeile ${t.r + 1}, Spalte ${t.c + 1}\n\nVorlage: \`tile-${t.id}-template.png\` · Format **landscape 1536 × 1024** · speichern als \`tile-${t.id}.png\`\n\n\`\`\`\n${prompt(what, 'landscape 1536 × 1024', HINT[t.id], true)}\n\`\`\`\n\n`;
}
writeFileSync(join(out, 'prompts.md'), md);

const ts = `// =============================================================================
// ERZEUGT von scripts/world-map-templates.mjs – nicht von Hand ändern.
// Rahmen der Weltkarte (Jugendcamps) in Equal Earth: X = (x + xMax) · s, Y = (yN − y) · s (Pixel der Detailstufe).
// Übersicht world.webp: Pixel = Rahmen · ovScale + (0, ovOffsetY). Kachel rZcS: Kern [c·coreW, r·coreH, coreW, coreH],
// Bild = Kern + margin je Seite (tileW × tileH).
// =============================================================================
/* eslint-disable */
export const WORLD_FRAME = ${JSON.stringify({ width: FW, height: FH, s: +S.toFixed(4), xMax: +XMAX.toFixed(6), yN: +YN.toFixed(6), latN: LAT_N, latS: LAT_S, ovW: TW, ovH: TH, ovScale: +F.toFixed(6), ovOffsetY: +OY.toFixed(2), tileW: TW, tileH: TH, coreW: CW, coreH: CH, margin: O, cols: COLS, rows: ROWS })} as const;

/** Kacheln mit Land (reine Meerkacheln haben kein Bild). */
export const WORLD_TILES: string[] = ${JSON.stringify(tiles.filter((t) => t.land).map((t) => t.id))};
`;
writeFileSync(join(ROOT, 'src', 'data', 'worldMapFrame.ts'), ts);
console.log('Rahmen', FW, FH, 'S', S.toFixed(2), 'Übersicht', F.toFixed(4), OY.toFixed(1));
