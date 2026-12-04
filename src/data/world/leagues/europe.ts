// =============================================================================
// ERSTE LIGEN – Europa: Länder ohne europäische Weltdaten (Nachfolgestaaten der UdSSR und
// Jugoslawiens, Kleinstaaten). Vorerst wie Übersee: nur 1. Liga, nicht im Europapokal.
// Liechtenstein hat keine eigene Liga (Vereine spielen in der Schweiz) und fehlt deshalb.
// Größen/Formate: docs/research/world-leagues.md.
// =============================================================================
import { land, since, times } from './helpers';
import type { LeagueDef } from './types';

const CAL = [[1975, true]] as [number, boolean][];

export const EUROPE_LEAGUES: LeagueDef[] = [
  land('SVN', 'Slowenien', 'eu', [[1992, 20], [1994, 16], [1996, 10], [2000, 12], [2005, 10]],
    `${times('Ljubljana', 3)}|Maribor|Celje|Koper|Nova Gorica|Domžale|Murska Sobota|Kranj|Velenje|Novo Mesto|Kidričevo|Izola|Ptuj|Krško|Lendava|Šentjur|Ajdovščina|Trbovlje|Jesenice|Kamnik|Slovenj Gradec|Beltinci`, { league: since(1992), prev: 'Jugoslawien', euro: 1993 }),
  land('BIH', 'Bosnien-Herzegowina', 'eu', [[1995, 16], [2000, 20], [2016, 12]],
    `${times('Sarajevo', 2)}|${times('Mostar', 2)}|Zenica|Tuzla|Banja Luka|Široki Brijeg|Bijeljina|Trebinje|Prijedor|Doboj|Gradačac|Travnik|Bihać|Posušje|Orašje|Vitez|Goražde|Konjic|Zvornik|Brčko|Grude|Čapljina|Bugojno`, { league: since(1995), prev: 'Jugoslawien', euro: 1998 }),
  land('MKD', 'Nordmazedonien', 'eu', [[1992, 18], [1995, 14], [2000, 12], [2010, 10]],
    `${times('Skopje', 4)}|Bitola|Tetovo|Štip|Kumanovo|Strumica|Ohrid|Prilep|Kavadarci|Veles|Gostivar|Struga|Kičevo|Kočani|Gevgelija|Radoviš|Negotino|Debar|Kičevo|Gevgelija|Debar|Kriva Palanka|Negotino`, { league: since(1992), prev: 'Jugoslawien', euro: 1994 }),
  land('MNE', 'Montenegro', 'eu', [[2006, 12], [2017, 10]],
    `${times('Podgorica', 3)}|Nikšić|Bar|Budva|Pljevlja|Berane|Cetinje|Kotor|Herceg Novi|Mojkovac|Ulcinj|Bijelo Polje|Tivat`, { league: since(2006), prev: 'Jugoslawien', euro: 2007 }),
  land('KOS', 'Kosovo', 'eu', [[2016, 12], [2017, 10]],
    `${times('Pristina', 2)}|Prizren|Peja|Gjilan|Mitrovica|Ferizaj|Gjakova|Drenas|Podujeva|Vushtrri|Suhareka|Malisheva|Fushë Kosova|Vushtrria|Lipjan|Kamenica|Rahovec|Skënderaj`, { league: since(2016), prev: 'Jugoslawien', euro: 2017 }),
  land('BLR', 'Belarus', 'eu', [[1992, 16], [2008, 12], [2015, 16]],
    `${times('Minsk', 4)}|Baryssau|Homel|Hrodna|Brest|Wizebsk|Mahiljou|Salihorsk|Babrujsk|Masyr|Schodsina|Sluzk|Lida|Orscha|Rahatschou|Pinsk|Maladsetschna`, { league: since(1992), cal: CAL, adj: 2, prev: 'Sowjetunion', euro: 1993 }),
  land('MDA', 'Moldau', 'eu', [[1992, 16], [1996, 12], [2003, 8], [2006, 12], [2017, 8]],
    `${times('Chișinău', 3)}|${times('Tiraspol', 2)}|Bălți|Orhei|Tighina|Cahul|Ungheni|Soroca|Hîncești|Edineț|Comrat|Ceadîr-Lunga|Rîbnița|Ialoveni|Strășeni|Florești`, { league: since(1992), adj: 2, prev: 'Sowjetunion', euro: 1993 }),
  land('EST', 'Estland', 'eu', [[1992, 12], [1995, 8], [1999, 10]],
    `${times('Tallinn', 5)}|Tartu|Narva|Pärnu|Sillamäe|Viljandi|Kuressaare|Paide|Rakvere|Jõhvi|Haapsalu`, { league: since(1992), cal: CAL, prev: 'Sowjetunion', euro: 1992 }),
  land('LVA', 'Lettland', 'eu', [[1992, 12], [1995, 10], [2000, 8], [2010, 10]],
    `${times('Riga', 4)}|Liepāja|Ventspils|Daugavpils|Jelgava|Jūrmala|Valmiera|Rēzekne|Ogre|Jēkabpils|Tukums|Saldus|Cēsis`, { league: since(1992), cal: CAL, prev: 'Sowjetunion', euro: 1992 }),
  land('LTU', 'Litauen', 'eu', [[1992, 16], [1996, 12], [2000, 8], [2010, 10]],
    `${times('Vilnius', 3)}|${times('Kaunas', 2)}|Klaipėda|Šiauliai|Panevėžys|Marijampolė|Alytus|Utena|Mažeikiai|Jonava|Gargždai|Telšiai|Tauragė|Kėdainiai|Druskininkai|Kretinga|Visaginas`, { league: since(1992), cal: CAL, prev: 'Sowjetunion', euro: 1992 }),
  land('GEO', 'Georgien', 'eu', [[1992, 16], [2006, 14], [2010, 10]],
    `${times('Tiflis', 4)}|${times('Kutaissi', 2)}|Batumi|Rustawi|Sugdidi|Poti|Gori|Telawi|Samtredia|Sestaponi|Chaschuri|Ozurgeti|Tschiatura|Kobuleti|Senaki|Achalziche|Lantschchuti`, { league: since(1992), cal: [[1992, false], [2017, true]], prev: 'Sowjetunion', euro: 1993 }),
  land('ARM', 'Armenien', 'eu', [[1992, 20], [1995, 12], [2000, 8], [2021, 10]],
    `${times('Jerewan', 6)}|Gjumri|Wanadsor|Abowjan|Etschmiadsin|Ararat|Kapan|Hrasdan|Gawar|Masis|Artaschat|Sewan|Aschtarak|Dilidschan|Goris|Stepanawan|Alaverdi|Sisian|Masis|Jerewan|Sewan|Goris|Dilidschan|Martuni`, { league: since(1992), cal: [[1992, true], [2012, false]], prev: 'Sowjetunion', euro: 1993 }),
  land('AZE', 'Aserbaidschan', 'eu', [[1992, 20], [1995, 14], [2006, 14], [2012, 10]],
    `${times('Baku', 4)}|Gəncə|Sumqayıt|Ağdam|Lənkəran|Qəbələ|Xaçmaz|Şəmkir|Mingəçevir|Naxçıvan|Şəki|Quba|Şirvan|Göygöl|Masallı|Sabirabad|Zaqatala|Bərdə|Yevlax|Salyan|Şamaxı|Qazax|Ağdam|Lerik|Qəbələ|Ağsu`, { league: since(1992), adj: 3, prev: 'Sowjetunion', euro: 1993 }),
  land('KAZ', 'Kasachstan', 'eu', [[1992, 24], [1996, 16], [2008, 14], [2013, 12], [2021, 14]],
    `${times('Almaty', 2)}|${times('Astana', 2)}|Qaraghandy|Pawlodar|Schymkent|Aqtöbe|Öskemen|Taras|Qostanai|Aqtau|Qysylorda|Atyrau|Semei|Oral|Petropawl|Ekibastus|Taldyqorghan|Temirtau|Kökschetau|Schesqasghan|Türkistan|Baikonur|Ridder|Balqasch|Rudny|Ekibastus|Rudny|Balchasch|Schesqasghan|Kökschetau|Stepnogorsk`, { league: since(1992), cal: CAL, adj: 2, prev: 'Sowjetunion', euro: 2002 }),
  land('FRO', 'Faeroeer', 'eu', [[1975, 8], [1988, 10]],
    `${times('Tórshavn', 3)}|Klaksvík|Runavík|Tvøroyri|Fuglafjørður|Sørvágur|Vágur|Gøta|Toftir|Sandur|Miðvágur`, { cal: CAL, adj: 3, euro: 1992 }),
  land('SMR', 'San Marino', 'eu', [[1985, 14]],
    'Serravalle|Domagnano|Borgo Maggiore|Faetano|Murata|Fiorentino|Montegiardino|Acquaviva|Chiesanuova|Dogana|San Marino|Cailungo|Ventoso|Gualdicciolo|Falciano|Cà Ragni|Cerbaiola', { league: since(1985), adj: 8, euro: 2000 }),
  land('AND', 'Andorra', 'eu', [[1995, 10], [2000, 8]],
    `${times('Andorra la Vella', 2)}|Escaldes-Engordany|Sant Julià de Lòria|Encamp|Canillo|La Massana|Ordino|Santa Coloma|Pas de la Casa|Arinsal|Soldeu|Sispony`, { league: since(1995), adj: 6, euro: 1998 }),
  land('GIB', 'Gibraltar', 'eu', [[1975, 8], [2013, 10]], `${times('Gibraltar', 11)}|Europa Point|Catalan Bay`, { adj: 6, euro: 2014 }),
];
