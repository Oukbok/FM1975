// =============================================================================
// AMATEUR-POOL: Städte für den Nachschub (game/clubPool.ts `refillPool`)
// -----------------------------------------------------------------------------
// Reformen holen viele Pool-Vereine in die Pyramide. Fällt der Pool unter
// POOL_MIN, rücken Amateurvereine aus diesen Städten nach (Name = Stadt), sofern
// die Stadt noch keinen Verein im Spiel hat. Region = Staffel bzw. DDR (nordost).
// Datensatz-Feld `amateurPools.ger` (Editor „Amateur-Pool“, früher `poolTowns`) ersetzt die Liste samt Zusatzstädten.
// =============================================================================
export type PoolRegion = 'nord' | 'west' | 'sued' | 'nordost';
export interface PoolTown { town: string; group: PoolRegion }

export const POOL_REGIONS: { value: PoolRegion; label: string }[] = [
  { value: 'nord', label: 'Nord' }, { value: 'west', label: 'West' }, { value: 'sued', label: 'Süd' }, { value: 'nordost', label: 'Nordost (DDR)' },
];

export const POOL_TOWNS: PoolTown[] = [
  { town: 'Cuxhaven', group: 'nord' },
  { town: 'Celle', group: 'nord' },
  { town: 'Lüneburg', group: 'nord' },
  { town: 'Stade', group: 'nord' },
  { town: 'Emden', group: 'nord' },
  { town: 'Wilhelmshaven', group: 'nord' },
  { town: 'Husum', group: 'nord' },
  { town: 'Rendsburg', group: 'nord' },
  { town: 'Neumünster', group: 'nord' },
  { town: 'Delmenhorst', group: 'nord' },
  { town: 'Nienburg', group: 'nord' },
  { town: 'Verden', group: 'nord' },
  { town: 'Siegen', group: 'west' },
  { town: 'Hagen', group: 'west' },
  { town: 'Iserlohn', group: 'west' },
  { town: 'Lünen', group: 'west' },
  { town: 'Marl', group: 'west' },
  { town: 'Moers', group: 'west' },
  { town: 'Düren', group: 'west' },
  { town: 'Hamm', group: 'west' },
  { town: 'Gütersloh', group: 'west' },
  { town: 'Lippstadt', group: 'west' },
  { town: 'Bergheim', group: 'west' },
  { town: 'Arnsberg', group: 'west' },
  { town: 'Ulm', group: 'sued' },
  { town: 'Aalen', group: 'sued' },
  { town: 'Pforzheim', group: 'sued' },
  { town: 'Kempten', group: 'sued' },
  { town: 'Rosenheim', group: 'sued' },
  { town: 'Passau', group: 'sued' },
  { town: 'Landshut', group: 'sued' },
  { town: 'Bamberg', group: 'sued' },
  { town: 'Ansbach', group: 'sued' },
  { town: 'Konstanz', group: 'sued' },
  { town: 'Ravensburg', group: 'sued' },
  { town: 'Memmingen', group: 'sued' },
  { town: 'Wismar', group: 'nordost' },
  { town: 'Stendal', group: 'nordost' },
  { town: 'Torgau', group: 'nordost' },
  { town: 'Plauen', group: 'nordost' },
  { town: 'Gera', group: 'nordost' },
  { town: 'Suhl', group: 'nordost' },
  { town: 'Görlitz', group: 'nordost' },
  { town: 'Eberswalde', group: 'nordost' },
  { town: 'Neubrandenburg', group: 'nordost' },
  { town: 'Greifswald', group: 'nordost' },
  { town: 'Halberstadt', group: 'nordost' },
  { town: 'Wittenberg', group: 'nordost' },
  // Nachschub für die Regionalliga-Staffeln ab 2012 (Bayern, Südwest, West; Region über data/regionGeo.ts)
  { town: 'Erlangen', group: 'sued' },
  { town: 'Coburg', group: 'sued' },
  { town: 'Straubing', group: 'sued' },
  { town: 'Deggendorf', group: 'sued' },
  { town: 'Kaufbeuren', group: 'sued' },
  { town: 'Weiden', group: 'sued' },
  { town: 'Amberg', group: 'sued' },
  { town: 'Neu-Ulm', group: 'sued' },
  { town: 'Freising', group: 'sued' },
  { town: 'Dachau', group: 'sued' },
  { town: 'Schwabach', group: 'sued' },
  { town: 'Forchheim', group: 'sued' },
  { town: 'Kitzingen', group: 'sued' },
  { town: 'Neumarkt', group: 'sued' },
  { town: 'Neuwied', group: 'west' },
  { town: 'Andernach', group: 'west' },
  { town: 'Mayen', group: 'west' },
  { town: 'Idar-Oberstein', group: 'west' },
  { town: 'Speyer', group: 'west' },
  { town: 'Frankenthal', group: 'west' },
  { town: 'Landau', group: 'west' },
  { town: 'Zweibrücken', group: 'west' },
  { town: 'Saarlouis', group: 'west' },
  { town: 'Merzig', group: 'west' },
  { town: 'St. Ingbert', group: 'west' },
  { town: 'Gießen', group: 'sued' },
  { town: 'Marburg', group: 'sued' },
  { town: 'Fulda', group: 'sued' },
  { town: 'Wetzlar', group: 'sued' },
  { town: 'Rüsselsheim', group: 'sued' },
  { town: 'Göppingen', group: 'sued' },
  { town: 'Esslingen', group: 'sued' },
  { town: 'Ludwigsburg', group: 'sued' },
  { town: 'Tübingen', group: 'sued' },
  { town: 'Bruchsal', group: 'sued' },
  { town: 'Offenburg', group: 'sued' },
  { town: 'Lörrach', group: 'sued' },
  { town: 'Singen', group: 'sued' },
  { town: 'Neuss', group: 'west' },
  { town: 'Viersen', group: 'west' },
  { town: 'Velbert', group: 'west' },
  { town: 'Recklinghausen', group: 'west' },
  { town: 'Castrop-Rauxel', group: 'west' },
  { town: 'Detmold', group: 'west' },
  { town: 'Minden', group: 'west' },
  { town: 'Unna', group: 'west' },
];

// -----------------------------------------------------------------------------
// Zusätzliche Städte für die Amateurligen/Oberligen 1975–1994 (Wunsch Pascal 6.12.2026: dritte Ebene
// spielbar, acht Staffeln à 18). Orte mit Oberliga-Vereinen der Zeit (de.wikipedia „Oberliga Nord/
// Berlin/Westfalen/Nordrhein/Südwest/Hessen/Baden-Württemberg/Bayern“), Name = Ort (keine Vereinsnamen).
// Berlin: Bezirke als eigene Orte. `lv` = Landesverband (Staffel, data/regionGeo.ts).
// Im Datensatz stehen sie mit in `amateurPools.ger` (poolTownList); dort gelöschte bleiben weg.
// -----------------------------------------------------------------------------
export interface OberligaTown { town: string; lv: 'SH' | 'HH' | 'HB' | 'NI' | 'BE' | 'WF' | 'NR' | 'MR' | 'RL' | 'SW' | 'SL' | 'HE' | 'BA' | 'SB' | 'WU' | 'BY' }
const T = (lv: OberligaTown['lv'], towns: string): OberligaTown[] => towns.split(',').map((x) => ({ town: x.trim(), lv }));
export const OBERLIGA_TOWNS: OberligaTown[] = [
  ...T('NI', 'Cloppenburg, Vechta, Lingen, Nordhorn, Leer, Peine, Salzgitter, Hildesheim, Goslar, Wolfenbüttel, Uelzen, Hameln, Langenhagen, Buxtehude, Gifhorn, Northeim, Einbeck'),
  ...T('SH', 'Itzehoe, Heide, Eutin, Norderstedt, Elmshorn, Pinneberg, Geesthacht, Flensburg, Schleswig, Bad Oldesloe'),
  ...T('HH', 'Hamburg-Altona, Hamburg-Barmbek, Hamburg-Harburg, Hamburg-Bergedorf'),
  ...T('HB', 'Bremen-Vegesack'),
  ...T('BE', 'Berlin-Spandau, Berlin-Zehlendorf, Berlin-Reinickendorf, Berlin-Tempelhof, Berlin-Wedding, Berlin-Kreuzberg, Berlin-Schöneberg, Berlin-Steglitz, Berlin-Wilmersdorf, Berlin-Lichterfelde, Berlin-Hermsdorf, Berlin-Lichtenrade, Berlin-Mariendorf, Berlin-Friedenau, Berlin-Tegel, Berlin-Wittenau, Berlin-Moabit, Berlin-Frohnau, Berlin-Rudow, Berlin-Britz'),
  ...T('WF', 'Paderborn, Herford, Bünde, Datteln, Dorsten, Gladbeck, Bottrop, Witten, Werne, Beckum, Rheine, Greven, Coesfeld, Soest, Meschede, Lüdenscheid, Plettenberg, Hattingen, Sprockhövel, Erkenschwick, Bielefeld-Brackwede, Gelsenkirchen-Buer'),
  ...T('NR', 'Kleve, Wesel, Dinslaken, Hilden, Ratingen, Langenfeld, Mönchengladbach-Rheydt, Goch, Emmerich, Kevelaer, Haan, Mettmann, Heiligenhaus, Monheim'),
  ...T('MR', 'Siegburg, Troisdorf, Brühl, Frechen, Hürth, Euskirchen, Stolberg, Eschweiler, Jülich, Pulheim, Bergisch Gladbach, Köln-Porz, Bornheim, Wesseling'),
  ...T('RL', 'Koblenz, Wittlich, Bitburg, Bingen, Alzey, Bad Neuenahr, Montabaur, Lahnstein, Konz'),
  ...T('SW', 'Ludwigshafen, Haßloch, Hauenstein, Rodalben, Neustadt an der Weinstraße, Germersheim, Bad Dürkheim'),
  ...T('SL', 'Dudweiler, Sulzbach, Neunkirchen-Wellesweiler, Dillingen, Lebach, Bexbach, Blieskastel'),
  ...T('HE', 'Wiesbaden, Bad Homburg, Viernheim, Bensheim, Dietzenbach, Langen, Neu-Isenburg, Kelsterbach, Baunatal, Hünfeld, Eschwege, Bad Vilbel, Friedberg, Limburg, Herborn, Korbach, Rodgau, Dreieich, Walldorf, Bad Hersfeld'),
  ...T('BA', 'Kehl, Rastatt, Baden-Baden, Weinheim, Wiesloch, Bretten, Ettlingen, Hockenheim'),
  ...T('SB', 'Waldkirch, Emmendingen, Rottweil, Tuttlingen, Donaueschingen, Rheinfelden'),
  ...T('WU', 'Heilbronn, Schwäbisch Hall, Böblingen, Sindelfingen, Nagold, Backnang, Kirchheim, Crailsheim, Bietigheim, Friedrichshafen, Biberach, Schwäbisch Gmünd, Geislingen'),
  ...T('BY', 'Starnberg, Vilshofen, Schwandorf, Weißenburg, Gersthofen, Garmisch-Partenkirchen, Traunstein, Altötting, Selb, Kulmbach, Marktredwitz, Lichtenfels, Bad Kissingen, Neustadt bei Coburg, Pfarrkirchen, Unterhaching'),
];
export const LV_POOL: Record<OberligaTown['lv'], PoolRegion> = {
  SH: 'nord', HH: 'nord', HB: 'nord', NI: 'nord', BE: 'nordost', WF: 'west', NR: 'west', MR: 'west',
  RL: 'west', SW: 'west', SL: 'west', HE: 'sued', BA: 'sued', SB: 'sued', WU: 'sued', BY: 'sued',
};
/** Landesverband der Zusatzstädte (für data/regionGeo.ts). */
export const OBERLIGA_TOWN_LV: Record<string, OberligaTown['lv']> = Object.fromEntries(OBERLIGA_TOWNS.map((t) => [t.town, t.lv]));

/** Eingebaute Liste oben (vor einem Datensatz), für den Rückfall in data/dataset/apply.ts. */
export const POOL_TOWNS_DEFAULT: PoolTown[] = POOL_TOWNS.map((t) => ({ ...t }));
let withExtras = true;
/** Datensatz mit eigener deutscher Liste (`amateurPools.ger`): sie enthält die Zusatzstädte schon (gelöschte bleiben weg). */
export function setPoolTownExtras(on: boolean): void { withExtras = on; }

/** Alle Nachschub-Städte: Liste oben (Datensatz) + Zusatzstädte der Oberliga-Zeit. */
export function poolTownList(): PoolTown[] {
  if (!withExtras) return [...POOL_TOWNS];
  const known = new Set(POOL_TOWNS.map((t) => t.town));
  return [...POOL_TOWNS, ...OBERLIGA_TOWNS.filter((t) => !known.has(t.town)).map((t) => ({ town: t.town, group: LV_POOL[t.lv] }))];
}
/** Ist der Ort schon vergeben (Stadt eines Vereins oder Vereinsname wie „Berlin Reinickendorf“)? */
export function townTaken(town: string, cities: Set<string>, nameKeys: Set<string>): boolean {
  return cities.has(town) || nameKeys.has(townKey(town));
}
/** Vergleichsschlüssel eines Orts-/Vereinsnamens (ohne Leer-/Bindestriche). */
export const townKey = (s: string | undefined) => (s ?? '').toLowerCase().replace(/[^a-zäöüß]/g, '');
/** Kennung eines Nachschub-Vereins aus seiner Stadt. */
export const poolTownId = (town: string) => `pool-${town.toLowerCase().replace(/[^a-zäöüß]/g, '')}`;
