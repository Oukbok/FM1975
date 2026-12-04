// =============================================================================
// ERSTE LIGEN – Ozeanien (ohne Australien/Neuseeland, die in continental.ts stehen).
// Kleine Ligen mit 8–10 Vereinen; Inselstaaten ab ihrer Aufnahme in den Weltverband.
// =============================================================================
import { land, since, times } from './helpers';
import type { LeagueDef } from './types';

const CAL = [[1975, true]] as [number, boolean][];

export const OCEANIA_LEAGUES: LeagueDef[] = [
  land('FIJ', 'Fidschi', 'oc', [[1975, 10]], 'Suva|Lautoka|Ba|Nadi|Labasa|Nausori|Navua|Tavua|Sigatoka|Savusavu|Rakiraki|Levuka', { cal: CAL }),
  land('TAH', 'Tahiti', 'oc', [[1975, 10], [2008, 8]], `${times('Papeete', 4)}|Faa'a|Pirae|Punaauia|Mahina|Arue|Paea|Taravao|Uturoa`),
  land('NCL', 'Neukaledonien', 'oc', [[2004, 10]], `${times('Nouméa', 5)}|Mont-Dore|Dumbéa|Païta|Koné|Lifou|Maré|Bourail|Poindimié`, { league: since(2004), cal: CAL }),
  land('PNG', 'Papua-Neuguinea', 'oc', [[2006, 8]], `${times('Port Moresby', 3)}|${times('Lae', 2)}|Mount Hagen|Madang|Goroka|Kokopo|Wewak|Kimbe`, { league: since(2006), cal: CAL }),
  land('SOL', 'Salomonen', 'oc', [[1988, 8]], `${times('Honiara', 6)}|Auki|Gizo|Tulagi|Kirakira`, { league: since(1988), cal: CAL }),
  land('VAN', 'Vanuatu', 'oc', [[1988, 8]], `${times('Port Vila', 6)}|Luganville|Isangel|Lakatoro|Sola`, { league: since(1988), cal: CAL }),
  land('SAM', 'Samoa', 'oc', [[1986, 8]], `${times('Apia', 6)}|Salelologa|Faleolo|Leulumoega|Lalomanu`, { league: since(1986), cal: CAL }),
  land('TGA', 'Tonga', 'oc', [[1994, 8]], `${times("Nuku'alofa", 6)}|Neiafu|Pangai|'Ohonua|Kolonga`, { league: since(1994), cal: CAL }),
  land('ASA', 'Amerikanisch-Samoa', 'oc', [[1998, 8]], `${times('Pago Pago', 4)}|Tafuna|Leone|Nuuuli|Fagatogo|Utulei|Aua`, { league: since(1998), cal: CAL }),
  land('COK', 'Cookinseln', 'oc', [[1994, 8]], `${times('Avarua', 4)}|Arorangi|Titikaveka|Ngatangiia|Matavera|Aitutaki|Tupapa`, { league: since(1994), cal: CAL }),
];
