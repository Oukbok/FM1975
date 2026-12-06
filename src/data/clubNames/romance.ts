// =============================================================================
// Vereinsnamen: Italienisch, Spanisch, Portugiesisch, Französisch, Katalanisch, Niederländisch.
// Farbwörter mit Geschlecht/Endung der Sprache, zwei Farben als landestypisches Kompositum
// („Rossonera“, „Rojiblanco“, „Rubro-Negro“, „Rouge et Noire“, „Rood-Wit“).
// =============================================================================
import { cap, deOf, fill, pick, pickV, type Colour, type Profile } from './core';
export { deOf };

type CW = Partial<Record<Colour, string>>;
const pairKey = (a: Colour, b: Colour) => [a, b].sort().join('+');

/** Gemeinsamer Bau für Sprachen mit Farbadjektiv hinter dem Ort. */
function adjProfile(o: {
  plain: string[]; colourPats: string[]; one: CW; pairs: Record<string, string>; stem: CW; second: CW; join?: (a: string, b: string) => string; /** Artikel nach „de“ (Portugiesisch). */ art?: (s: string) => string;
  dir: Profile['dir']; univ: string; town: string; reserve: string;
}): Profile {
  const colourWord = (spec: Colour[]): string => {
    if (spec.length === 1) return o.one[spec[0]] ?? spec[0];
    const [a, b] = spec;
    const p = o.pairs[pairKey(a, b)];
    if (p) return p;
    const s = o.stem[a] ?? o.one[a] ?? a, t = o.second[b] ?? (o.one[b] ?? b).toLowerCase();
    return cap(o.join ? o.join(s, t) : s + t);
  };
  return {
    plain: (c, h, v) => (o.art ?? ((x: string) => x))(fill(pickV(o.plain, h, v, 5), { C: c })),
    colour: (c, spec, h, v) => fill(v === 0 ? o.colourPats[0] : pick(o.colourPats, h + v), { C: c, X: colourWord(spec) }),
    dir: o.dir, univ: o.univ, town: o.town, reserve: o.reserve,
  };
}

// --- Italienisch ----------------------------------------------------------------------------
export const IT = adjProfile({
  plain: ['AC {C}', 'US {C}', 'AS {C}', 'SS {C}', '{C} Calcio', 'Calcio {C}', 'Polisportiva {C}', 'Virtus {C}', 'Unione Sportiva {C}', 'Pro {C}'],
  colourPats: ['{C} {X}', 'AC {C} {X}', 'US {C} {X}', 'Virtus {C} {X}'],
  one: { red: 'Rossa', blue: 'Blu', green: 'Verde', yellow: 'Gialla', white: 'Bianca', black: 'Nera', violet: 'Viola', lilac: 'Lilla',
    orange: 'Arancione', sky: 'Celeste', claret: 'Amaranto', garnet: 'Granata', crimson: 'Cremisi', gold: 'Oro', silver: 'Argento',
    grey: 'Grigia', brown: 'Marrone', pink: 'Rosa', cream: 'Crema', navy: 'Blu Notte', teal: 'Turchese' },
  pairs: { 'black+white': 'Bianconera', 'black+red': 'Rossonera', 'black+blue': 'Nerazzurra', 'red+yellow': 'Giallorossa',
    'sky+white': 'Biancoceleste', 'blue+red': 'Rossoblù', 'blue+yellow': 'Gialloblù', 'red+white': 'Biancorossa', 'green+white': 'Biancoverde',
    'blue+white': 'Biancazzurra', 'green+yellow': 'Gialloverde', 'black+green': 'Neroverde', 'green+red': 'Rossoverde', 'black+yellow': 'Giallonera',
    'claret+white': 'Biancoamaranto', 'claret+sky': 'Amarantoceleste' },
  stem: { red: 'rosso', blue: 'blu', green: 'verde', yellow: 'giallo', white: 'bianco', black: 'nero', sky: 'celeste', violet: 'viola',
    orange: 'arancio', claret: 'amaranto', garnet: 'granata', gold: 'oro' },
  second: { red: 'rossa', blue: 'blù', green: 'verde', yellow: 'gialla', white: 'bianca', black: 'nera', sky: 'celeste', violet: 'viola',
    orange: 'arancio', claret: 'amaranto', garnet: 'granata', gold: 'oro' },
  join: (a, b) => (/o$/.test(a) && /^a/.test(b) ? a.slice(0, -1) + b : a + b),
  dir: { n: 'Nord', s: 'Sud', e: 'Est', w: 'Ovest', c: 'Centro' }, univ: 'CUS {C}', town: '{C} Città', reserve: '{N} II',
});

// --- Spanisch (Spanien, Lateinamerika) -------------------------------------------------------
const ES_ONE: CW = { red: 'Rojo', blue: 'Azul', green: 'Verde', yellow: 'Amarillo', white: 'Blanco', black: 'Negro', violet: 'Morado',
  lilac: 'Lila', orange: 'Naranja', sky: 'Celeste', claret: 'Granate', garnet: 'Grana', crimson: 'Carmesí', gold: 'Dorado',
  silver: 'Plateado', grey: 'Gris', brown: 'Marrón', pink: 'Rosa', cream: 'Crema', navy: 'Azul Marino', teal: 'Turquesa' };
const ES_PAIRS = { 'red+white': 'Rojiblanco', 'blue+white': 'Blanquiazul', 'black+white': 'Blanquinegro', 'black+red': 'Rojinegro',
  'green+white': 'Verdiblanco', 'blue+red': 'Rojiazul', 'blue+claret': 'Azulgrana', 'blue+garnet': 'Azulgrana', 'black+yellow': 'Aurinegro',
  'blue+yellow': 'Auriazul', 'green+yellow': 'Auriverde', 'green+red': 'Rojiverde', 'sky+white': 'Albiceleste', 'red+yellow': 'Rojigualda',
  'black+green': 'Verdinegro', 'violet+white': 'Blanquimorado', 'black+blue': 'Azulinegro', 'claret+white': 'Blanquigranate' };
const ES_STEM: CW = { red: 'roji', white: 'blanqui', green: 'verdi', black: 'negri', blue: 'azuli', yellow: 'auri', sky: 'celesti',
  violet: 'morado', orange: 'naranja', claret: 'grana', gold: 'auri' };
const ES_DIR = { n: 'Norte', s: 'Sur', e: 'Este', w: 'Oeste', c: 'Centro' };
export const ES = adjProfile({
  plain: ['CD {C}', 'UD {C}', 'SD {C}', 'Club Deportivo {C}', '{C} CF', 'Deportivo {C}', 'Racing {C}', 'Unión Deportiva {C}', 'Sporting {C}',
    'Gimnástica {C}', 'Cultural {C}', 'Club Polideportivo {C}'],
  colourPats: ['{C} {X}', 'CD {C} {X}', 'UD {C} {X}', 'Club {C} {X}'],
  one: ES_ONE, pairs: ES_PAIRS, stem: ES_STEM, second: {}, dir: ES_DIR, univ: 'Universidad de {C}', town: 'Ciudad de {C}', reserve: '{N} B',
});
export const ES_AM = adjProfile({
  plain: ['Club {C}', 'Deportivo {C}', 'Sportivo {C}', 'Club Social y Deportivo {C}', 'Unión {C}', 'Juventud {C}', 'Club Sport {C}', 'CD {C}',
    'Defensores de {C}', 'Racing {C}', 'Club Deportivo {C}', 'Unión Deportiva {C}'],
  colourPats: ['{C} {X}', 'Club {C} {X}', 'Deportivo {C} {X}', 'Sportivo {C} {X}'],
  one: ES_ONE, pairs: ES_PAIRS, stem: ES_STEM, second: {}, dir: ES_DIR, univ: 'Universidad de {C}', town: 'Ciudad de {C}', reserve: '{N} B',
});

// --- Portugiesisch (Portugal, Brasilien, Afrika) ---------------------------------------------
const PT_ONE: CW = { red: 'Vermelho', blue: 'Azul', green: 'Verde', yellow: 'Amarelo', white: 'Branco', black: 'Negro', violet: 'Roxo',
  lilac: 'Lilás', orange: 'Laranja', sky: 'Celeste', claret: 'Grená', garnet: 'Bordô', crimson: 'Carmesim', gold: 'Dourado',
  silver: 'Prateado', grey: 'Cinzento', brown: 'Castanho', pink: 'Rosa', cream: 'Creme', navy: 'Azul-Marinho', teal: 'Turquesa' };
const PT_PAIRS = { 'black+red': 'Rubro-Negro', 'black+white': 'Alvinegro', 'green+white': 'Alviverde', 'red+white': 'Alvirrubro',
  'blue+white': 'Alvianil', 'green+yellow': 'Auriverde', 'sky+white': 'Alviceleste', 'blue+red': 'Rubro-Anil', 'black+yellow': 'Aurinegro',
  'green+red': 'Rubro-Verde', 'blue+yellow': 'Auriazul', 'claret+white': 'Alvigrená' };
const PT_STEM: CW = { red: 'Rubro-', white: 'Alvi', yellow: 'Auri', gold: 'Auri', green: 'Verde-', blue: 'Azul-', black: 'Negro-', sky: 'Celeste-',
  claret: 'Grená-', violet: 'Roxo-', orange: 'Laranja-' };
// Portugiesisch „de“ + Artikel: do Porto, da Amadora (Orte mit Artikel; sonst „de Braga“).
const PT_M = new Set(['Porto', 'Rio', 'Rio de Janeiro', 'Recife', 'Funchal', 'Barreiro', 'Montijo', 'Seixal', 'Estoril', 'Cartaxo', 'Entroncamento',
  'Fundão', 'Pico', 'Faial', 'Lobito', 'Huambo', 'Namibe', 'Dundo', 'Uíge', 'Cuito', 'Mindelo', 'Sal', 'Fogo', 'Maio', 'Crato', 'Gama', 'Seixo']);
const PT_F = new Set(['Amadora', 'Covilhã', 'Póvoa de Varzim', 'Figueira da Foz', 'Guarda', 'Maia', 'Lourinhã', 'Trofa', 'Praia', 'Beira', 'Horta',
  'Bahia', 'Ribeira Brava', 'Ribeira Grande', 'Madeira', 'Nazaré', 'Marinha Grande', 'Lousã', 'Mealhada', 'Batalha', 'Golegã', 'Chamusca',
  'Moita', 'Ericeira', 'Matola', 'Taipa', 'Boa Vista', 'Brava', 'Graciosa']);
const ptDe = (out: string) => out.replace(/\b(de|De) (.+)$/, (m, d: string, c: string) => {
  const k = [...PT_M, ...PT_F].find((x) => c === x || c.startsWith(x + ' '));
  return k ? `${d === 'De' ? 'D' : 'd'}${PT_M.has(k) ? 'o' : 'a'} ${c}` : m;
});
const ptJoin = (a: string, b: string) => (a.endsWith('-') ? a + cap(b) : a + b);
const PT_DIR = { n: 'Norte', s: 'Sul', e: 'Leste', w: 'Oeste', c: 'Centro' };
export const PT = adjProfile({
  plain: ['GD {C}', 'CD {C}', 'AD {C}', 'UD {C}', 'Clube {C}', 'Desportivo de {C}', 'União de {C}', 'Académico de {C}', 'Sport {C}',
    'Grupo Desportivo de {C}', 'Juventude de {C}', 'Lusitano de {C}'],
  colourPats: ['{C} {X}', 'Clube {C} {X}', 'Desportivo {C} {X}', 'GD {C} {X}'],
  one: PT_ONE, pairs: PT_PAIRS, stem: PT_STEM, second: {}, join: ptJoin, art: ptDe, dir: PT_DIR, univ: 'Académica de {C}', town: 'Cidade de {C}', reserve: '{N} B',
});
export const PT_BR = adjProfile({
  plain: ['Esporte Clube {C}', 'Sociedade Esportiva {C}', 'Associação {C}', 'Clube {C}', 'Esporte {C}', 'União {C}', 'Comercial de {C}',
    'Ferroviário de {C}', 'Operário de {C}', 'Associação Esportiva {C}'],
  colourPats: ['{C} {X}', 'Esporte Clube {C} {X}', 'Clube {C} {X}', 'Associação {C} {X}'],
  one: PT_ONE, pairs: PT_PAIRS, stem: PT_STEM, second: {}, join: ptJoin, art: ptDe, dir: PT_DIR, univ: 'Universitário de {C}', town: 'Cidade de {C}', reserve: '{N} B',
});

// --- Französisch (Frankreich, Wallonie, Schweiz, Luxemburg, Afrika, Karibik) ---------------------
const FR_M: CW = { red: 'Rouge', blue: 'Bleu', green: 'Vert', yellow: 'Jaune', white: 'Blanc', black: 'Noir', violet: 'Violet', lilac: 'Lilas',
  orange: 'Orange', sky: 'Bleu Ciel', claret: 'Grenat', garnet: 'Pourpre', crimson: 'Cramoisi', gold: 'Doré', silver: 'Argenté', grey: 'Gris',
  brown: 'Brun', pink: 'Rose', cream: 'Crème', navy: 'Marine', teal: 'Turquoise' };
const FR_F: CW = { ...FR_M, blue: 'Bleue', green: 'Verte', white: 'Blanche', black: 'Noire', violet: 'Violette', crimson: 'Cramoisie', gold: 'Dorée',
  silver: 'Argentée', grey: 'Grise', brown: 'Brune' };
const FR_NOUNS: [string, 'm' | 'f'][] = [['Étoile', 'f'], ['Union', 'f'], ['Entente', 'f'], ['Jeunesse', 'f'], ['Stade', 'm'], ['Cercle', 'm'],
  ['Avenir', 'm'], ['Espoir', 'm']];
function frProfile(plain: string[]): Profile {
  return {
    plain: (c, h, v) => fill(pickV(plain, h, v, 5), { C: c, D: deOf(c) }),
    colour: (c, spec, h, v) => {
      const [n, g] = pick(FR_NOUNS, h + spec.length + v);
      const t = g === 'f' ? FR_F : FR_M;
      const x = spec.map((s) => t[s] ?? s).join(' et ');
      return `${n} ${x} ${deOf(c)}`;
    },
    dir: { n: 'Nord', s: 'Sud', e: 'Est', w: 'Ouest', c: 'Centre' }, univ: 'Université {D}', town: '{C} Ville', reserve: '{N} B',
  };
}
const FR_PLAIN = ['AS {C}', 'US {C}', 'ES {C}', 'Stade {D}', 'Racing Club {D}', 'AC {C}', 'CS {C}', 'Étoile {D}', 'Union Sportive {D}',
  'AJ {C}', 'Club Sportif {D}', 'Avenir {D}'];
export const FR = frProfile(FR_PLAIN);
export const FR_BE = frProfile(['RCS {C}', 'RES {C}', 'RUS {C}', 'Royal Excelsior {C}', 'RAEC {C}', 'Sporting {D}', 'Royale Union {D}', 'Racing {D}',
  'Entente {C}', 'Olympic {D}']);
export const FR_AF = frProfile(['AS {C}', 'US {C}', 'Jeunesse {D}', 'Espoir {D}', 'Union {D}', 'Renaissance {D}', 'Étoile {D}', 'Stade {D}',
  'Racing Club {D}', 'Avenir {D}', 'Dragons {D}', 'Association Sportive {D}']);

// --- Katalanisch (Andorra) --------------------------------------------------------------------
export const CA = adjProfile({
  plain: ['UE {C}', 'CE {C}', 'Club Esportiu {C}', 'Unió Esportiva {C}', 'Penya {C}', 'Atlètic {C}', 'Inter {C}', 'Esportiu {C}'],
  colourPats: ['{C} {X}', 'UE {C} {X}', 'CE {C} {X}'],
  one: { red: 'Vermell', blue: 'Blau', green: 'Verd', yellow: 'Groc', white: 'Blanc', black: 'Negre', violet: 'Violeta', orange: 'Taronja',
    sky: 'Celeste', claret: 'Granat', gold: 'Daurat', pink: 'Rosa' },
  pairs: { 'blue+claret': 'Blaugrana', 'blue+garnet': 'Blaugrana' }, stem: {}, second: {}, join: (a, b) => `${a} i ${b}`,
  dir: { n: 'Nord', s: 'Sud', e: 'Est', w: 'Oest' }, univ: 'Universitat {C}', town: 'Ciutat {C}', reserve: '{N} B',
});

// --- Niederländisch (Niederlande, Flandern, Suriname, Antillen) ----------------------------------
const NL_BASE: CW = { red: 'Rood', blue: 'Blauw', green: 'Groen', yellow: 'Geel', white: 'Wit', black: 'Zwart', violet: 'Paars', lilac: 'Lila',
  orange: 'Oranje', sky: 'Hemelsblauw', claret: 'Wijnrood', garnet: 'Donkerrood', crimson: 'Karmijn', gold: 'Goud', silver: 'Zilver',
  grey: 'Grijs', brown: 'Bruin', pink: 'Roze', cream: 'Crème', navy: 'Marineblauw', teal: 'Turkoois' };
const NL_ADJ: CW = { red: 'Rode', blue: 'Blauwe', green: 'Groene', yellow: 'Gele', white: 'Witte', black: 'Zwarte', violet: 'Paarse', lilac: 'Lila',
  orange: 'Oranje', sky: 'Hemelsblauwe', claret: 'Wijnrode', garnet: 'Donkerrode', crimson: 'Karmijnrode', gold: 'Gouden', silver: 'Zilveren',
  grey: 'Grijze', brown: 'Bruine', pink: 'Roze', cream: 'Crèmekleurige', navy: 'Marineblauwe', teal: 'Turkooizen' };
const NL_NOUNS = ['Ster', 'Leeuwen', 'Vogels', 'Arend'];
function nlProfile(plain: string[], pre: string[]): Profile {
  return {
    plain: (c, h, v) => fill(pickV(plain, h, v, 5), { C: c }),
    colour: (c, spec, h, v) => {
      if (spec.length === 1) return `${NL_ADJ[spec[0]] ?? spec[0]} ${pick(NL_NOUNS, h + v)} ${c}`;
      const x = spec.map((s) => NL_BASE[s] ?? s).join('-');
      return v === 0 ? `${x} ${c}` : `${pick(pre, h + v)} ${x} ${c}`;
    },
    dir: { n: 'Noord', s: 'Zuid', e: 'Oost', w: 'West', c: 'Centrum' }, univ: 'Studenten {C}', town: '{C} Stad', reserve: '{N} II',
  };
}
export const NL = nlProfile(['VV {C}', 'RKVV {C}', 'Sportclub {C}', '{C} Boys', 'Quick {C}', 'Velocitas {C}', 'Hercules {C}', 'Concordia {C}',
  'VVV {C}', 'HVV {C}', 'Victoria {C}', 'Sportvereniging {C}'], ['VV', 'RKVV', 'HVV']);
export const NL_BE = nlProfile(['KV {C}', 'KSK {C}', 'KVC {C}', 'KRC {C}', 'KAA {C}', 'KVV {C}', 'KSV {C}', 'Sporting {C}', 'Racing {C}',
  'Verbroedering {C}', 'Eendracht {C}', 'Daring {C}'], ['KSK', 'KVV', 'KV']);
