// =============================================================================
// Vereinsnamen: Englisch (Britische Inseln, Malta, übrige englischsprachige Welt),
// Skandinavien, Finnland, Island/Färöer, Polen.
// =============================================================================
import { cap, fill, pick, pickV, specOrd, wordProfile, type Colour, type Profile } from './core';

const EN_DIR = { n: 'North', s: 'South', e: 'East', w: 'West', ne: 'North East', nw: 'North West', se: 'South East', sw: 'South West', c: 'Central' };

/** England, Schottland, Wales, Irland, Nordirland, Singapur: Ort + klassische Endung. */
const UK_PLAIN = ['{C} Town', '{C} City', '{C} United', '{C} Athletic', '{C} County', '{C} Borough'];
const UK_COLOUR = ['{C} Rovers', '{C} Wanderers', '{C} Albion', '{C} Harriers', '{C} Swifts', '{C} Victoria', '{C} Alexandra', '{C} Olympic',
  '{C} Thistle', '{C} Corinthian', '{C} Saints', '{C} Academicals', '{C} Amateurs', '{C} Pilgrims', '{C} Excelsior', '{C} Argyle'];
export const EN_UK: Profile = {
  plain: (c, h, v) => fill(v < UK_PLAIN.length ? pick(UK_PLAIN, h + v) : pick(UK_COLOUR, h + v), { C: c }),
  colour: (c, spec, h, v) => fill(pick(UK_COLOUR, specOrd(spec) + (h % 3) + v), { C: c }),
  dir: EN_DIR, dirBefore: true, univ: '{C} University', town: '{C} Town', reserve: '{N} Reserves',
};

/** Malta: Ort + Beiname (Wanderers, Hotspurs …). */
export const EN_MT = wordProfile(['Wanderers', 'Hotspurs', 'Swallows', 'Spartans', 'Stars', 'Lions', 'Youths', 'Athletic', 'United', 'Saints',
  'Tigers', 'Wolves', 'Eagles', 'Rainbows', 'Tornadoes', 'Pirates', 'Blue Stars', 'Red Stars'], { pat: '{C} {W}', extra: { dir: EN_DIR, dirBefore: true, reserve: '{N} II' } });

const EN_COL: Partial<Record<Colour, string>> = { red: 'Red', blue: 'Blue', green: 'Green', yellow: 'Yellow', white: 'White', black: 'Black',
  violet: 'Purple', lilac: 'Lilac', orange: 'Orange', sky: 'Sky Blue', claret: 'Maroon', garnet: 'Garnet', crimson: 'Crimson', gold: 'Golden',
  silver: 'Silver', grey: 'Grey', brown: 'Brown', pink: 'Pink', cream: 'Cream', navy: 'Navy', teal: 'Teal' };
const WORLD_NOUNS = ['Stars', 'Eagles', 'Arrows', 'Lions', 'Hawks', 'Bulls', 'Buffaloes', 'Leopards', 'Sharks', 'Rockets', 'Jets', 'Wings',
  'Bees', 'Waves', 'Falcons', 'Tigers', 'Panthers', 'Dragons'];
const WORLD_PLAIN = ['{C} United', '{C} City', '{C} Stars', '{C} Strikers', '{C} Lions', '{C} Eagles', '{C} Warriors', '{C} Rovers',
  '{C} Wanderers', '{C} Athletic', '{C} Hurricanes', '{C} Comets', '{C} Pioneers', '{C} Sharks', '{C} Leopards', '{C} Panthers', '{C} Falcons', '{C} Thunder'];
/** Übrige englischsprachige Welt (USA, Australien, Afrika, Karibik, Asien): Ort + Farbe + Beiname. */
export const EN_WORLD: Profile = {
  plain: (c, h, v) => fill(pickV(WORLD_PLAIN, h, v, 5), { C: c }),
  colour: (c, spec, h, v) => `${c} ${EN_COL[spec[0]] ?? cap(spec[0])} ${pickV(WORLD_NOUNS, h + specOrd(spec), v, 5)}`,
  dir: EN_DIR, dirBefore: true, univ: '{C} University', town: '{C} City', reserve: '{N} II',
};

// --- Skandinavien ---------------------------------------------------------------------------
const genS = (c: string) => (/[sxz]$/.test(c) ? c : c + 's');
const SV = ['{G} IF', '{C} IF', 'IK {C}', '{G} BK', '{C} FF', '{G} IS', '{C} AIF', '{C} BoIS', 'GIF {C}', '{G} SK', '{C} IK', '{G} FK'];
export const SV_P: Profile = {
  plain: (c, h, v) => fill(pickV(SV, h, v, 5), { C: c, G: genS(c) }),
  colour: (c, spec, h, v) => fill(pickV(SV, h + 1 + specOrd(spec), v, 5), { C: c, G: genS(c) }),
  dir: { n: 'Norra', s: 'Södra', e: 'Östra', w: 'Västra' }, dirBefore: true, univ: '{C} Studenters IF', town: '{C} Stad', reserve: '{N} II',
};
export const NO_P = wordProfile(['{C} FK', '{C} IL', '{C} IF', 'SK {C}', '{C} BK', '{C} FF', 'IL {C}', '{C} Ballklubb', '{C} Fotballklubb', '{C} SK', 'FK {C}'],
  { extra: { dir: { n: 'Nordre', s: 'Søndre', e: 'Østre', w: 'Vestre' }, dirBefore: true, reserve: '{N} 2' } });
export const DA_P = wordProfile(['{C} BK', '{C} IF', '{C} fB', '{C} GF', 'Boldklubben {C}', '{C} Boldklub', 'B {C}', '{C} Freja', '{C} KFUM', 'IF {C}', '{C} Sportsklub'],
  { extra: { dir: { n: 'Nord', s: 'Syd', e: 'Øst', w: 'Vest' }, reserve: '{N} II' } });
export const IS_P = wordProfile(['UMF {C}', 'ÍF {C}', 'KF {C}', 'ÍB {C}', 'Knattspyrnufélag {C}', 'Íþróttafélag {C}', '{C} ÍF', 'Ungmennafélag {C}'],
  { extra: { reserve: '{N} 2' } });
export const FO_P = wordProfile(['ÍF {C}', 'KÍ {C}', '{C} ÍF', 'Ítróttarfelag {C}', 'Bóltfelag {C}', 'FF {C}', 'B {C}'], { extra: { reserve: '{N} 2' } });

// --- Finnisch: Genitiv + Farbe im Plural („Helsingin Punaiset“) --------------------------------
const FI_GEN: Record<string, string> = { Helsinki: 'Helsingin', Lahti: 'Lahden', Turku: 'Turun', Tampere: 'Tampereen', 'Seinäjoki': 'Seinäjoen',
  Valkeakoski: 'Valkeakosken', Rovaniemi: 'Rovaniemen', Mariehamn: 'Maarianhaminan', Jakobstad: 'Pietarsaaren', 'Oulunkylä': 'Oulunkylän' };
const fiGen = (c: string): string => {
  const m = c.match(/^(.+-)([^-]+)$/); // „Itä-Helsinki“ → „Itä-Helsingin“
  if (m) return m[1] + fiGen(m[2]);
  return FI_GEN[c] ?? (/[aeiouyäö]$/.test(c) ? c + 'n' : c + 'in');
};
const FI_COL: Partial<Record<Colour, string>> = { red: 'Punaiset', blue: 'Siniset', green: 'Vihreät', yellow: 'Keltaiset', white: 'Valkoiset',
  black: 'Mustat', violet: 'Violetit', lilac: 'Liilat', orange: 'Oranssit', sky: 'Taivaansiniset', claret: 'Viininpunaiset', garnet: 'Granaatit',
  crimson: 'Purppurat', gold: 'Kultaiset', silver: 'Hopeiset', grey: 'Harmaat', brown: 'Ruskeat', pink: 'Roosat', cream: 'Kermaiset',
  navy: 'Tummansiniset', teal: 'Turkoosit' };
const FI_STEM: Partial<Record<Colour, string>> = { red: 'Puna', blue: 'Sini', green: 'Viher', yellow: 'Kelta', white: 'Valko', black: 'Musta',
  sky: 'Taivaansini', claret: 'Viini', violet: 'Violetti', orange: 'Oranssi', gold: 'Kulta' };
const FI_PLAIN = ['{G} Pallo', '{G} Palloilijat', '{G} Kisa', '{G} Urheilijat', '{G} Pallo-Pojat', '{G} Veikot', '{G} Kiri', '{G} Ponnistus'];
export const FI_P: Profile = {
  plain: (c, h, v) => fill(pickV(FI_PLAIN, h, v, 3), { G: fiGen(c) }),
  colour: (c, spec, h, v) => {
    const x = spec.length === 1 ? FI_COL[spec[0]] ?? spec[0] : `${FI_STEM[spec[0]] ?? spec[0]}-${FI_COL[spec[1]] ?? spec[1]}`;
    return v === 0 ? `${fiGen(c)} ${x}` : fill(pickV(FI_PLAIN, h + 1, v - 1, 3), { G: fiGen(c) });
  },
  dir: { n: 'Pohjois-', s: 'Etelä-', e: 'Itä-', w: 'Länsi-' }, dirBefore: true, reserve: '{N} II',
};

// --- Polnisch: Farbe im Plural vor dem Ort („Czarni Słupsk“, „Biało-Czerwoni …“) ---------------
const PL_COL: Partial<Record<Colour, string>> = { red: 'Czerwoni', blue: 'Niebiescy', green: 'Zieloni', yellow: 'Żółci', white: 'Biali',
  black: 'Czarni', violet: 'Fioletowi', lilac: 'Liliowi', orange: 'Pomarańczowi', sky: 'Błękitni', claret: 'Bordowi', garnet: 'Wiśniowi',
  crimson: 'Karmazynowi', gold: 'Złoci', silver: 'Srebrni', grey: 'Szarzy', brown: 'Brązowi', pink: 'Różowi', cream: 'Kremowi', navy: 'Granatowi', teal: 'Turkusowi' };
const PL_STEM: Partial<Record<Colour, string>> = { red: 'Czerwono', blue: 'Niebiesko', green: 'Zielono', yellow: 'Żółto', white: 'Biało',
  black: 'Czarno', sky: 'Błękitno', claret: 'Bordowo', violet: 'Fioletowo', orange: 'Pomarańczowo', gold: 'Złoto' };
const PL_PLAIN = ['Polonia {C}', 'Stal {C}', 'Unia {C}', 'Hutnik {C}', 'Olimpia {C}', 'Orzeł {C}', 'Start {C}', 'Victoria {C}', 'Znicz {C}',
  'Gwardia {C}', 'Włókniarz {C}', 'Górnik {C}', 'KS {C}', 'Garbarnia {C}', 'Motor {C}', 'Sokół {C}', 'Błyskawica {C}', 'Kolejarz {C}'];
export const PL_P: Profile = {
  plain: (c, h, v) => fill(pickV(PL_PLAIN, h, v, 5), { C: c }),
  colour: (c, spec, h, v) => {
    const x = spec.length === 1 ? PL_COL[spec[0]] ?? spec[0] : `${PL_STEM[spec[0]] ?? spec[0]}-${PL_COL[spec[1]] ?? spec[1]}`;
    return v === 0 ? `${x} ${c}` : `${pick(['KS', 'MKS', 'RKS', 'GKS'], h + v)} ${x} ${c}`;
  },
  dir: { n: 'Północ', s: 'Południe', e: 'Wschód', w: 'Zachód' }, reserve: '{N} II',
};
