// =============================================================================
// ERSTE LIGEN – Südamerika (Rest), Nord- und Mittelamerika, Karibik. Kanada nur mit
// Profiliga (1987–1992, ab 2019; ohne Abstieg). Niederländische Antillen bis 2010, danach
// Curaçao. Apertura/Clausura vereinfacht als eine Saison. Quellen: docs/research/world-leagues.md.
// =============================================================================
import { land, since, times } from './helpers';
import type { LeagueDef } from './types';

const CAL = [[1975, true]] as [number, boolean][];

export const AMERICAS_LEAGUES: LeagueDef[] = [
  land('BOL', 'Bolivien', 'sa', [[1975, 14], [1991, 12], [2018, 14], [2020, 16]],
    `${times('La Paz', 4)}|${times('Cochabamba', 2)}|${times('Santa Cruz', 3)}|Sucre|Oruro|Potosí|Tarija|Trinidad|Montero|Quillacollo|Cobija|Yacuiba|El Alto`, { cal: CAL, adj: 2 }),
  land('VEN', 'Venezuela', 'sa', [[1975, 10], [1985, 14], [1990, 16], [2007, 18], [2017, 20], [2022, 14]],
    `${times('Caracas', 3)}|Valencia|Maracaibo|Barquisimeto|Mérida|Puerto La Cruz|San Cristóbal|Maturín|Barinas|Acarigua|Ciudad Guayana|Cumaná|Maracay|Valera|El Vigía|Guanare|Puerto Cabello|Los Teques|Barcelona|Coro|San Felipe|Guanare|Carúpano|Puerto Ayacucho|Tucupita|San Carlos|Porlamar`,
    { cal: [[1975, true], [1985, false], [2016, true]], adj: 3 }),
  land('CAN', 'Kanada', 'na', [[1987, 10], [2019, 8]], 'Hamilton|Calgary|Edmonton|Winnipeg|Ottawa|Halifax|Langford|Vancouver|Toronto|Montréal|Victoria|Kitchener|Saskatoon',
    { league: [[1987, 1992], [2019, 9999]], closed: true, cal: CAL, adj: -2 }),
  land('JAM', 'Jamaika', 'na', [[1975, 12]], `${times('Kingston', 4)}|Spanish Town|Montego Bay|Portmore|May Pen|Mandeville|Ocho Rios|Port Antonio|Falmouth|Savanna-la-Mar|Linstead|Old Harbour|Morant Bay|Black River|Lucea|Port Maria`, { adj: -2 }),
  land('HON', 'Honduras', 'na', [[1975, 10]], `${times('Tegucigalpa', 2)}|${times('San Pedro Sula', 2)}|${times('La Ceiba', 2)}|Choluteca|Comayagua|Siguatepeque|Puerto Cortés|Danlí|El Progreso|Tela|Juticalpa`, { adj: 2 }),
  land('SLV', 'El Salvador', 'na', [[1975, 10], [2011, 12]], `${times('San Salvador', 3)}|Santa Ana|San Miguel|Santa Tecla|Sonsonate|Usulután|Zacatecoluca|Soyapango|Chalatenango|Ahuachapán|La Unión|Cojutepeque|Apopa`, { adj: 1 }),
  land('GUA', 'Guatemala', 'na', [[1975, 12]], `${times('Guatemala-Stadt', 3)}|Quetzaltenango|Cobán|Escuintla|Mazatenango|Malacatán|Zacapa|Jalapa|Antigua|Huehuetenango|Chiquimula|Retalhuleu|Puerto Barrios|Mixco`, { adj: 3 }),
  land('PAN', 'Panama', 'na', [[1975, 8], [1988, 10], [2023, 12]], `${times('Panama-Stadt', 4)}|${times('Colón', 2)}|La Chorrera|David|Santiago|Chitré|Arraiján|San Miguelito|Las Tablas|Penonomé|Aguadulce`, { adj: -2 }),
  land('HAI', 'Haiti', 'na', [[1975, 12], [1990, 16]], `${times('Port-au-Prince', 4)}|Cap-Haïtien|Gonaïves|Saint-Marc|Les Cayes|Jacmel|Pétion-Ville|Port-de-Paix|Hinche|Jérémie|Mirebalais|Léogâne|Carrefour|Delmas|Fort-Liberté|Ouanaminthe|Petit-Goâve`, { cal: CAL, adj: -2 }),
  land('TRI', 'Trinidad und Tobago', 'na', [[1975, 12], [1999, 10]], `${times('Port of Spain', 3)}|${times('San Fernando', 2)}|Arima|Chaguanas|Point Fortin|Couva|Scarborough|Tunapuna|Sangre Grande|Marabella|Diego Martin|Princes Town`, { adj: -2 }),
  land('CUB', 'Kuba', 'na', [[1975, 14], [2000, 16], [2013, 12]], `${times('Havanna', 2)}|Santiago de Cuba|Camagüey|Holguín|Santa Clara|Cienfuegos|Pinar del Río|Matanzas|Las Tunas|Bayamo|Guantánamo|Sancti Spíritus|Ciego de Ávila|Nueva Gerona|Artemisa|San José de las Lajas|Trinidad|Manzanillo`, { cal: CAL }),
  land('NCA', 'Nicaragua', 'na', [[1975, 8], [2000, 10]], `${times('Managua', 3)}|León|Diriamba|Estelí|Matagalpa|Juigalpa|Jinotega|Chinandega|Masaya|Granada|Ocotal|Bluefields`),
  land('SUR', 'Suriname', 'na', [[1975, 10], [2022, 16]], `${times('Paramaribo', 8)}|Nieuw Nickerie|Moengo|Lelydorp|Albina|Wageningen|Brokopondo|Groningen|Onverwacht|Paranam|Totness|Meerzorg|Domburg`),
  land('GUY', 'Guyana', 'na', [[1975, 8], [2015, 10]], `${times('Georgetown', 4)}|Linden|New Amsterdam|Bartica|Anna Regina|Rose Hall|Corriverton|Lethem|Mahaicony|Parika`),
  land('BLZ', 'Belize', 'na', [[1986, 8]], `${times('Belize City', 3)}|Belmopan|San Ignacio|Orange Walk|Dangriga|Corozal|Punta Gorda|Benque Viejo|San Pedro`, { league: since(1986) }),
  land('ANT', 'Niederländische Antillen', 'na', [[1975, 8]], `${times('Willemstad', 5)}|Kralendijk|Philipsburg|Barber|Sint Willibrordus|Soto|Westpunt`, { league: [[1975, 2010]] }),
  land('CUW', 'Curaçao', 'na', [[2011, 10]], `${times('Willemstad', 7)}|Barber|Sint Willibrordus|Soto|Westpunt|Tera Kora|Santa Rosa`, { league: since(2011) }),
  land('ARU', 'Aruba', 'na', [[1988, 10]], `${times('Oranjestad', 3)}|Noord|Santa Cruz|${times('San Nicolaas', 2)}|Savaneta|Paradera|Pos Chiquito|Tanki Leendert|Sabana Basora|Dakota`, { league: since(1988) }),
  land('BER', 'Bermuda', 'na', [[1975, 10]], `${times('Hamilton', 3)}|St. George's|Somerset|Devonshire|Paget|Pembroke|Warwick|Southampton|Smith's|Sandys|Flatts`),
  land('BAH', 'Bahamas', 'na', [[1975, 8]], `${times('Nassau', 5)}|${times('Freeport', 2)}|Marsh Harbour|Andros Town|George Town|Spanish Wells`),
  land('BRB', 'Barbados', 'na', [[1975, 10]], `${times('Bridgetown', 4)}|Speightstown|Oistins|Holetown|Bathsheba|Six Cross Roads|Black Rock|Hastings|Wildey|Crab Hill`, { cal: CAL }),
  land('ATG', 'Antigua und Barbuda', 'na', [[1975, 10]], `${times("St. John's", 4)}|All Saints|Liberta|Bolans|Parham|Codrington|English Harbour|Willikies|Potters|Old Road`),
  land('DMA', 'Dominica', 'na', [[1975, 10]], `${times('Roseau', 4)}|Portsmouth|Marigot|Grand Bay|Saint Joseph|Castle Bruce|La Plaine|Mahaut|Wesley|Pointe Michel`),
  land('GRN', 'Grenada', 'na', [[1975, 10]], `${times("St. George's", 3)}|Gouyave|Grenville|Sauteurs|Victoria|Hillsborough|St. David's|Grand Anse|Woburn|Birch Grove|La Sagesse`),
  land('LCA', 'St. Lucia', 'na', [[1975, 10]], `${times('Castries', 3)}|Vieux Fort|Soufrière|Gros Islet|Micoud|Dennery|Laborie|Anse La Raye|Choiseul|Canaries|Babonneau`),
  land('VIN', 'St. Vincent und die Grenadinen', 'na', [[1975, 10]], `${times('Kingstown', 3)}|Georgetown|Barrouallie|Layou|Calliaqua|Chateaubelair|Bequia|Mesopotamia|Union Island|Biabou|Questelles`),
  land('SKN', 'St. Kitts und Nevis', 'na', [[1992, 10]], `${times('Basseterre', 4)}|Charlestown|Sandy Point|Cayon|Old Road|Tabernacle|Dieppe Bay|Gingerland|St. Paul's|Newcastle`, { league: since(1992) }),
  land('DOM', 'Dominikanische Republik', 'na', [[1975, 8], [2015, 10]], `${times('Santo Domingo', 3)}|${times('Santiago de los Caballeros', 2)}|La Romana|San Pedro de Macorís|La Vega|San Cristóbal|Puerto Plata|Moca|Higüey|Bonao|San Francisco de Macorís|Baní`, { cal: CAL }),
  land('PUR', 'Puerto Rico', 'na', [[1975, 8], [2008, 10]], `${times('San Juan', 2)}|Bayamón|Ponce|Carolina|Caguas|Mayagüez|Arecibo|Guaynabo|Humacao|Aguadilla|Fajardo|Dorado`, { cal: CAL }),
  land('CAY', 'Kaimaninseln', 'na', [[1992, 8]], `${times('George Town', 4)}|West Bay|Bodden Town|East End|North Side|Savannah|Cayman Brac|Prospect`, { league: since(1992) }),
  land('TCA', 'Turks- und Caicosinseln', 'na', [[1998, 8]], `${times('Providenciales', 4)}|Cockburn Town|Grace Bay|Five Cays|Blue Hills|Kew|Chalk Sound`, { league: since(1998) }),
  land('VGB', 'Britische Jungferninseln', 'na', [[1996, 8]], `${times('Road Town', 4)}|Spanish Town|East End|Carrot Bay|Cane Garden Bay|Sea Cows Bay|Long Look`, { league: since(1996) }),
  land('VIR', 'Amerikanische Jungferninseln', 'na', [[1998, 8]], `${times('Charlotte Amalie', 3)}|${times('Christiansted', 2)}|Frederiksted|Cruz Bay|Tutu|Bovoni|Smith Bay|Coral Bay`, { league: since(1998) }),
  land('AIA', 'Anguilla', 'na', [[1996, 8]], `${times('The Valley', 4)}|Blowing Point|Sandy Ground|Island Harbour|West End|East End|Stoney Ground`, { league: since(1996) }),
  land('MSR', 'Montserrat', 'na', [[1996, 8]], `${times('Brades', 2)}|Salem|St. John's|Look Out|Davy Hill|Cudjoe Head|Little Bay|Olveston|Woodlands`, { league: since(1996) }),
];
