// =============================================================================
// NATIONAL CUPS – outside Europe (keys = LEAGUE_DEFS / continent data). Many countries had no
// national cup for decades (South America); `held: false` periods follow the real history
// (docs/research/national-cups.md). Countries without an entry use the default of their region
// (index.ts `regionDefault`).
// =============================================================================
import type { CupEra } from './types';

export const WORLD_CUPS: Record<string, CupEra[]> = {
  Brasilien: [
    { from: 1975, held: false },
    { from: 1989, held: true, name: 'Copa Nacional', teams: 32, tiers: 2, amateurs: true, two: [9, 0], note: 'Alle Runden und das Finale mit Hin- und Rückspiel' },
    { from: 2001, teams: 64 },
    { from: 2013, teams: 86, seeds: [8, 3], note: 'Die Starter der Kontinentalpokale steigen im Achtelfinale ein; Hin- und Rückspiel' },
    { from: 2017, teams: 91 },
  ],
  Argentinien: [
    { from: 1975, held: false },
    { from: 2011, held: true, name: 'Copa Nacional', teams: 186, tiers: 3, amateurs: true, note: 'Ein Spiel je Runde, alle Spiele auf neutralem Platz' },
  ],
  Uruguay: [{ from: 1975, held: false }, { from: 2022, held: true, name: 'Copa Nacional', teams: 56, tiers: 2, amateurs: true }],
  Chile: [
    { from: 1975, name: 'Copa Nacional', teams: 30, tiers: 2, groups: true, note: 'Unregelmäßig ausgetragen, Vorrunde in Gruppen' },
    { from: 2001, held: false },
    { from: 2008, held: true, groups: false, teams: 48, amateurs: true, two: [9, 1] },
  ],
  Kolumbien: [{ from: 1975, held: false }, { from: 2008, held: true, name: 'Copa Nacional', teams: 36, tiers: 2, two: [9, 0] }],
  Paraguay: [{ from: 1975, held: false }, { from: 2018, held: true, name: 'Copa Nacional', teams: 70, tiers: 3, amateurs: true }],
  Ecuador: [{ from: 1975, held: false }, { from: 2018, held: true, name: 'Copa Nacional', teams: 48, tiers: 2, amateurs: true, two: [9, 1] }],
  Peru: [{ from: 1975, held: false }],
  Bolivien: [{ from: 1975, held: false }],
  Venezuela: [{ from: 1975, name: 'Copa Nacional', teams: 32, tiers: 2, two: [9, 0] }],
  Mexiko: [
    { from: 1975, name: 'Copa Nacional', teams: 20, tiers: 1, groups: true, note: 'Vorrunde in Gruppen, danach K.-o.-Runden' },
    { from: 1997, held: false },
    { from: 2012, held: true, teams: 28, tiers: 2, note: 'Je Halbjahr ein Turnier mit Gruppen und K.-o.-Runden' },
    { from: 2020, held: false },
  ],
  USA: [{ from: 1975, name: 'Union Cup', teams: 100, tiers: 3, amateurs: true, note: 'Offen für Profis und Amateure' }],
  Kanada: [{ from: 1975, held: false }, { from: 2008, held: true, name: 'National Cup', teams: 14, tiers: 2, two: [1, 0] }],
  'Costa Rica': [{ from: 1975, held: false }, { from: 2013, held: true, name: 'Copa Nacional', teams: 24, tiers: 2 }],
  Japan: [
    { from: 1975, name: 'Zenkoku Kappu', teams: 32, tiers: 2, amateurs: true, venue: 'Tokio', note: 'Finale am Neujahrstag in Tokio' },
    { from: 1996, teams: 80 },
    { from: 2003, teams: 88 },
  ],
  Suedkorea: [{ from: 1975, held: false }, { from: 1996, held: true, name: 'Jeonguk Keop', teams: 60, tiers: 3, amateurs: true }],
  China: [
    { from: 1975, held: false },
    { from: 1995, held: true, name: 'Quanguo Bei', teams: 32, tiers: 2, two: [9, 1] },
    { from: 2007, held: false },
    { from: 2011, held: true, teams: 64, tiers: 3, amateurs: true, two: null },
  ],
  Australien: [
    { from: 1975, held: false },
    { from: 1977, held: true, name: 'National Cup', teams: 16, tiers: 1 },
    { from: 1997, held: false },
    { from: 2014, held: true, teams: 700, tiers: 1, amateurs: true, seeds: [10, 4], note: 'Offen für Amateure; die Profis steigen in der Runde der letzten 32 ein' },
  ],
  Neuseeland: [{ from: 1975, name: 'Kiwi Cup', teams: 120, tiers: 1, amateurs: true, venue: 'Wellington' }],
  Iran: [
    { from: 1975, name: 'Jam-e Melli', teams: 32, tiers: 2 },
    { from: 1978, held: false },
    { from: 1987, held: true },
  ],
  'Saudi-Arabien': [{ from: 1975, name: 'Kas al-Watan', teams: 32, tiers: 2 }],
  Katar: [{ from: 1975, name: 'Kas al-Watan', teams: 16, tiers: 2 }],
  Aegypten: [{ from: 1975, name: 'Kas al-Watan', teams: 64, tiers: 3, amateurs: true, venue: 'Kairo' }],
  Marokko: [{ from: 1975, name: 'Coupe Nationale', teams: 64, tiers: 3, amateurs: true }],
  Suedafrika: [{ from: 1975, name: 'Knockout Cup', teams: 32, tiers: 2, amateurs: true }],
};

/** Local default names by language (countries without an own entry). */
export const LANG_CUP_NAMES: [string, string[]][] = [
  ['Copa Nacional', ['Bolivien', 'Honduras', 'El Salvador', 'Guatemala', 'Panama', 'Kuba', 'Nicaragua', 'Dominikanische Republik', 'Puerto Rico', 'Äquatorialguinea']],
  ['Taça Nacional', ['Angola', 'Mosambik', 'Kap Verde', 'Guinea-Bissau', 'São Tomé und Príncipe', 'Osttimor']],
  ['Coupe Nationale', ['Tunesien', 'Algerien', 'Senegal', 'Mali', 'Gabun', 'Togo', 'Guinea', 'Burkina Faso', 'Benin', 'Niger', 'Mauretanien', 'Kongo',
    'Zentralafrikanische Republik', 'Tschad', 'Madagaskar', 'Komoren', 'Dschibuti', 'Elfenbeinkueste', 'Kamerun', 'DR Kongo', 'Ruanda', 'Burundi', 'Haiti',
    'Tahiti', 'Neukaledonien', 'Monaco']],
  ['Kas al-Watan', ['Irak', 'Kuwait', 'Bahrain', 'Oman', 'Nordjemen', 'Südjemen', 'Jemen', 'Jordanien', 'Syrien', 'Libanon', 'Palästina', 'VAE', 'Libyen', 'Sudan']],
  ['Kubok Strany', ['Belarus', 'Moldau', 'Kasachstan', 'Usbekistan', 'Tadschikistan', 'Turkmenistan', 'Kirgistan', 'Armenien', 'Aserbaidschan', 'Georgien']],
  ['Narodni Kup', ['Slowenien', 'Bosnien-Herzegowina', 'Nordmazedonien', 'Montenegro']],
  ['Kupa Kombëtare', ['Kosovo']],
  ['Rahvuskarikas', ['Estland']],
  ['Nacionālais kauss', ['Lettland']],
  ['Nacionalinė taurė', ['Litauen']],
  ['Landsteypið', ['Faeroeer']],
  ['Coppa del Monte', ['San Marino']],
  ['Copa Nacional', ['Andorra']],
];
