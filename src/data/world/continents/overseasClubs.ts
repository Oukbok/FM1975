// =============================================================================
// ÜBERSEE-LIGEN – zusätzliche Vereine (Wunsch Pascal 11/2026: große Ligen außerhalb
// Europas mit echten Kadern, game/overseasLeagues.ts). Die Kontinentaldaten tragen je Land
// nur die Spitzenvereine; für eine spielbare Liga mit Spieltagen braucht es 10–14 Vereine.
// Verfremdet nach Stadt/Farbe (Vorbilder nur in docs/research/overseas-leagues.md).
// Die Listen werden in index.ts HINTEN an die Vereine des Landes angehängt
// (Platzierungen sind als Index gespeichert – Reihenfolge nie ändern, nur hinten erweitern).
// Stärke 1975/1990/2005/2025 wie in den Kontinentaldaten (0 = noch nicht/nicht mehr im Spielbetrieb).
// =============================================================================
import { club } from './southAmerica';
import type { CtClub } from './types';

const R = '#c8202a', W = '#f2f2f2', K = '#16181c', B = '#1f4aa0', Y = '#f0c020', G = '#1f7a3e', LB = '#6aa8dc', V = '#5b2c83', O = '#e8791e';

export const OVERSEAS_EXTRA_CLUBS: Record<string, CtClub[]> = {
  bra: [
    club('cap', 'Curitiba Rot-Schwarz', 'CRS', 'Curitiba', R, K, [70, 69, 71, 72], { x: [[2022, 74]] }),
    club('bah', 'Salvador Blau-Rot', 'SBR', 'Salvador', B, R, [72, 72, 66, 69]),
    club('spt', 'Recife Rot-Schwarz', 'RRT', 'Recife', R, K, [69, 70, 67, 64]),
    club('for', 'Fortaleza Blau-Rot', 'FBR', 'Fortaleza', B, R, [64, 64, 64, 70]),
  ],
  arg: [
    club('nob', 'Rosario Rot-Schwarz', 'RRS', 'Rosario', R, K, [73, 76, 70, 67], { x: [[1992, 77]] }),
    club('cen', 'Rosario Blau-Gelb', 'RBG', 'Rosario', B, Y, [74, 73, 68, 68]),
    club('lan', 'Buenos Aires Granat', 'BAG', 'Buenos Aires', '#7a1f35', W, [67, 67, 69, 70], { x: [[2013, 72]] }),
    club('tal', 'Córdoba Blau', 'COB', 'Córdoba', B, W, [70, 67, 64, 68]),
  ],
  mex: [
    club('tol', 'Toluca Rot', 'TOR', 'Toluca', R, W, [70, 69, 72, 70]),
    club('pue', 'Puebla Blau-Weiß', 'PBL', 'Puebla', W, B, [67, 68, 64, 63]),
    club('sla', 'Torreón Grün-Weiß', 'TGW', 'Torreón', G, W, [0, 66, 71, 67], { y: [[1983, 9999]] }),
    club('atl', 'Guadalajara Rot-Schwarz', 'GRS', 'Guadalajara', R, K, [67, 66, 67, 66]),
  ],
  usa: [
    club('chi', 'Chicago Rot', 'CHR', 'Chicago', R, W, [64, 0, 66, 66], { y: [[1975, 1984], [1998, 9999]] }),
    club('ftl', 'Fort Lauderdale Orange', 'FLO', 'Fort Lauderdale', O, Y, [63, 0, 0, 0], { y: [[1977, 1983]] }),
    club('lax', 'Los Angeles Rot-Gelb', 'LAR', 'Los Angeles', R, Y, [63, 0, 0, 0], { y: [[1975, 1981]] }),
    club('sjo', 'San José Blau-Schwarz', 'SJB', 'San José', B, K, [61, 0, 66, 66], { y: [[1975, 1984], [1996, 2005], [2008, 9999]] }),
    club('min', 'Minneapolis Blau', 'MIB', 'Minneapolis', LB, B, [62, 0, 0, 64], { y: [[1976, 1981], [2017, 9999]] }),
    club('nyr', 'New York Rot', 'NYR', 'New York', R, W, [0, 0, 66, 66], { y: [[1996, 9999]] }),
    club('kcw', 'Kansas City Himmelblau', 'KCH', 'Kansas City', LB, K, [0, 0, 65, 66], { y: [[1996, 9999]] }),
    club('hou', 'Houston Orange', 'HOO', 'Houston', O, K, [0, 0, 66, 64], { y: [[2006, 9999]] }),
    club('por', 'Portland Grün-Gold', 'PGG', 'Portland', G, Y, [0, 0, 0, 67], { y: [[2011, 9999]] }),
    club('nyh', 'New York Himmelblau', 'NYH', 'New York', LB, B, [0, 0, 0, 68], { y: [[2015, 9999]] }),
    club('atu', 'Atlanta Rot-Schwarz', 'ATR', 'Atlanta', R, K, [0, 0, 0, 68], { y: [[2017, 9999]] }),
    club('lfc', 'Los Angeles Schwarz-Gold', 'LSG', 'Los Angeles', K, '#c5a253', [0, 0, 0, 70], { y: [[2018, 9999]] }),
  ],
  jpn: [
    club('ver', 'Tokio Grün', 'TOG', 'Tokio', G, W, [59, 63, 63, 63], { x: [[1993, 68], [1995, 66]] }),
    club('jub', 'Iwata Himmelblau', 'IWH', 'Iwata', LB, W, [55, 60, 69, 65], { x: [[2002, 71]] }),
    club('nag', 'Nagoya Rot', 'NAR', 'Nagoya', R, Y, [57, 60, 66, 67], { x: [[1995, 67]] }),
    club('shi', 'Shizuoka Orange', 'SHO', 'Shizuoka', O, B, [0, 60, 65, 64], { y: [[1991, 9999]] }),
    club('cer', 'Osaka Rosa', 'OSR', 'Osaka', '#e9a0bf', B, [57, 59, 64, 66]),
    club('san', 'Hiroshima Violett', 'HIV', 'Hiroshima', V, W, [58, 59, 64, 68], { x: [[2015, 69]] }),
    club('vis', 'Kobe Weinrot', 'KOW', 'Kobe', '#7a1f35', K, [0, 0, 63, 69], { y: [[1995, 9999]], x: [[2019, 69]] }),
    club('fct', 'Tokio Blau-Rot', 'TBR', 'Tokio', B, R, [0, 0, 64, 66], { y: [[1999, 9999]] }),
  ],
  chn: [
    club('jsu', 'Nanjing Blau', 'NAB', 'Nanjing', B, W, [56, 58, 60, 0], { y: [[1975, 2020]], x: [[2016, 67], [2020, 66]] }),
    club('heb', 'Langfang Rot', 'LAR', 'Langfang', R, W, [0, 0, 0, 0], { y: [[2016, 2023]], x: [[2016, 64], [2023, 56]] }),
    club('tjt', 'Tianjin Blau-Rot', 'TJB', 'Tianjin', B, R, [57, 59, 61, 58], { x: [[2017, 64]] }),
    club('dal', 'Dalian Blau-Weiß', 'DBW', 'Dalian', B, W, [59, 62, 66, 0], { y: [[1975, 2012]], x: [[1998, 67]] }),
    club('cqi', 'Chongqing Rot-Blau', 'CRB', 'Chongqing', R, B, [0, 0, 59, 0], { y: [[1995, 2021]] }),
    club('wuh', 'Wuhan Gelb', 'WUG', 'Wuhan', Y, R, [54, 56, 57, 57]),
    club('chd', 'Chengdu Rot-Gelb', 'CRG', 'Chengdu', R, Y, [0, 0, 0, 62], { y: [[2021, 9999]] }),
    club('shn', 'Shanghai Blau', 'SHB', 'Shanghai', B, W, [58, 60, 63, 62]),
  ],
  ksa: [
    club('shb', 'Riad Weiß', 'RIW', 'Riad', W, K, [63, 66, 69, 66]),
    club('ett', 'Dammam Grün', 'DAG', 'Dammam', G, R, [62, 66, 65, 66]),
    club('taa', 'Buraida Gelb', 'BUG', 'Buraida', Y, B, [57, 58, 61, 66]),
    club('qad', 'Chobar Rot-Gelb', 'CHR', 'Chobar', R, Y, [60, 63, 58, 66], { x: [[2023, 61]] }),
    club('fat', 'Hofuf Blau', 'HOB', 'Hofuf', B, W, [56, 58, 61, 63]),
    club('fai', 'Al-Madschmaa Grün', 'AMG', 'Al-Madschmaa', G, W, [54, 55, 58, 61]),
  ],
};

/** Lage der neuen Vereinsstädte (Vorschau-Karte). */
export const OVERSEAS_EXTRA_GEO: Record<string, Record<string, [number, number]>> = {
  bra: { Curitiba: [-25.43, -49.27], Salvador: [-12.97, -38.5], Recife: [-8.05, -34.88], Fortaleza: [-3.73, -38.52] },
  arg: { Rosario: [-32.95, -60.65], 'Córdoba': [-31.42, -64.18] },
  mex: { Toluca: [19.29, -99.66], Puebla: [19.04, -98.21], 'Torreón': [25.54, -103.41] },
  usa: { Chicago: [41.88, -87.63], 'Fort Lauderdale': [26.12, -80.14], 'San José': [37.34, -121.89], Minneapolis: [44.98, -93.27], 'Kansas City': [39.1, -94.58], Houston: [29.76, -95.37], Portland: [45.52, -122.68], Atlanta: [33.75, -84.39] },
  jpn: { Tokio: [35.68, 139.69], Iwata: [34.72, 137.85], Nagoya: [35.18, 136.91], Shizuoka: [34.98, 138.38], Hiroshima: [34.39, 132.46], Kobe: [34.69, 135.2] },
  chn: { Nanjing: [32.06, 118.8], Langfang: [39.52, 116.68], Tianjin: [39.13, 117.2], Dalian: [38.91, 121.6], Chongqing: [29.56, 106.55], Wuhan: [30.59, 114.31], Chengdu: [30.57, 104.07] },
  ksa: { Dammam: [26.43, 50.1], Buraida: [26.33, 43.97], Chobar: [26.28, 50.21], Hofuf: [25.38, 49.59], 'Al-Madschmaa': [25.9, 45.35] },
};
