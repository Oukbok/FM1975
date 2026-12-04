// =============================================================================
// ERSTE LIGEN – Länder mit Kontinentalvereinen (data/world/continents), die bisher nur im
// Kontinentalpokal auftauchten. Die Kontinentalvereine bleiben die Spitze, die übrigen
// Vereine entstehen aus der Städteliste (fill.ts). Ligagrößen grob nach der Geschichte der
// Ligen (gerade Zahlen; Quellen und Vereinfachungen docs/research/world-leagues.md).
// Brasilien, Argentinien, Mexiko, USA, Japan, China, Saudi-Arabien laufen weiter über die
// Liste `OVERSEAS` in game/overseasLeagues.ts.
// =============================================================================
import type { LeagueDef } from './types';

const n = (...xs: [number, number][]) => xs;
const x = (town: string, k: number) => Array<string>(k).fill(town);

export const CONTINENTAL_LEAGUES: LeagueDef[] = [
  // ---- Südamerika -----------------------------------------------------------
  { cc: 'uru', cal: [[1975, true], [2005, false], [2016, true]], key: 'Uruguay', origin: 'uru', conf: 'sa', size: n([1975, 12], [1995, 14], [2000, 18], [2005, 16]),
    towns: [...x('Montevideo', 8), 'Maldonado', 'Rivera', 'Colonia', 'Florida', 'Paysandú', 'Salto', 'Las Piedras', 'Rocha', 'Minas', 'Durazno', 'Melo'] },
  { cc: 'col', cal: [[1975, true]], key: 'Kolumbien', origin: 'col', conf: 'sa', size: n([1975, 14], [1990, 16], [2002, 18], [2015, 20]),
    towns: ['Bogotá', 'Medellín', 'Cali', 'Bucaramanga', 'Pereira', 'Ibagué', 'Pasto', 'Cúcuta', 'Tunja', 'Santa Marta', 'Barranquilla', 'Montería', 'Envigado', 'Rionegro', 'Neiva', 'Itagüí', 'Villavicencio', 'Cartagena', 'Sincelejo'] },
  { cc: 'chi', cal: [[1975, true], [2013, false], [2018, true]], key: 'Chile', origin: 'chi', conf: 'sa', size: n([1975, 18], [1997, 16], [2003, 20], [2010, 18], [2014, 16]),
    towns: ['Concepción', 'Valparaíso', 'Viña del Mar', 'Temuco', 'La Serena', 'Antofagasta', 'Talca', 'Rancagua', 'Santiago', 'Iquique', 'Puerto Montt', 'Coquimbo', 'Chillán', 'Osorno', 'Copiapó', 'Curicó', 'Santiago', 'Valdivia', 'Calama', 'Talcahuano'] },
  { cc: 'par', cal: [[1975, true]], key: 'Paraguay', origin: 'par', conf: 'sa', size: n([1975, 10], [2001, 12]),
    towns: [...x('Asunción', 4), 'Luque', 'Encarnación', 'Ciudad del Este', 'Itauguá', 'Villarrica', 'Pedro Juan Caballero', 'Capiatá', 'San Lorenzo'] },
  { cc: 'ecu', cal: [[1975, true]], key: 'Ecuador', origin: 'ecu', conf: 'sa', size: n([1975, 10], [2005, 12], [2019, 16]),
    towns: ['Quito', 'Quito', 'Guayaquil', 'Cuenca', 'Manta', 'Ambato', 'Ambato', 'Riobamba', 'Machala', 'Portoviejo', 'Loja', 'Ibarra', 'Latacunga', 'Esmeraldas', 'Milagro'] },
  { cc: 'per', cal: [[1975, true]], key: 'Peru', origin: 'per', conf: 'sa', size: n([1975, 18], [1990, 16], [2000, 12], [2009, 16], [2019, 18]),
    towns: ['Arequipa', 'Trujillo', 'Chiclayo', 'Huancayo', 'Lima', 'Lima', 'Callao', 'Piura', 'Iquitos', 'Cajamarca', 'Tacna', 'Ayacucho', 'Pucallpa', 'Chimbote', 'Juliaca', 'Huánuco', 'Sullana', 'Cerro de Pasco'] },
  // ---- Nord- und Mittelamerika ------------------------------------------------
  { cc: 'crc', key: 'Costa Rica', origin: 'crc', conf: 'na', size: n([1975, 12], [2000, 10], [2008, 12]),
    towns: ['San José', 'Puntarenas', 'Limón', 'Liberia', 'San Carlos', 'Pérez Zeledón', 'Guápiles', 'Grecia', 'Turrialba', 'Santa Ana', 'Heredia', 'Cartago'] },
  // ---- Afrika ---------------------------------------------------------------
  { cc: 'egy', key: 'Aegypten', origin: 'egy', conf: 'af', size: n([1975, 16], [1990, 14], [2005, 16], [2011, 20], [2019, 18]),
    towns: ['Alexandria', 'Alexandria', 'Kairo', 'Kairo', 'Kairo', 'Port Said', 'Suez', 'Mahalla', 'Assuan', 'Gizeh', 'Tanta', 'Mansura', 'Minia', 'Damanhur', 'Sohag', 'Fayum', 'Asyut', 'Zagazig', 'Ismailia', 'Beni Suef', 'Kafr asch-Schaich'] },
  { cc: 'mar', key: 'Marokko', origin: 'mar', conf: 'af', size: n([1975, 16]),
    towns: ['Fès', 'Fès', 'Marrakesch', 'Tanger', 'Agadir', 'Meknès', 'Oujda', 'Kenitra', 'Safi', 'El Jadida', 'Tétouan', 'Khouribga', 'Nador', 'Settat', 'Casablanca', 'Rabat'] },
  { cc: 'tun', key: 'Tunesien', origin: 'tun', conf: 'af', size: n([1975, 12], [1990, 14], [2010, 16], [2020, 14]),
    towns: ['Tunis', 'Bizerte', 'Monastir', 'Gabès', 'Béja', 'Kairouan', 'Ben Arous', 'Gafsa', 'Métlaoui', 'Hammam-Lif', 'Nabeul', 'Zarzis', 'Jendouba', 'Sfax', 'Sousse'] },
  { cc: 'alg', key: 'Algerien', origin: 'alg', conf: 'af', size: n([1975, 16]),
    towns: ['Algier', 'Algier', 'Algier', 'Constantine', 'Annaba', 'Blida', 'Chlef', 'Béjaïa', 'Tlemcen', 'Sidi Bel Abbès', 'Biskra', 'Médéa', 'El Eulma', 'Batna', 'Mostaganem', 'Saïda'] },
  { cc: 'nga', cal: [[1975, true]], key: 'Nigeria', origin: 'nga', conf: 'af', size: n([1975, 12], [1980, 16], [1990, 18], [2000, 20]),
    towns: ['Lagos', 'Lagos', 'Port Harcourt', 'Kaduna', 'Abeokuta', 'Ilorin', 'Jos', 'Benin City', 'Uyo', 'Warri', 'Makurdi', 'Akure', 'Bauchi', 'Calabar', 'Katsina', 'Lafia', 'Owerri', 'Ijebu-Ode', 'Ibadan', 'Enugu'] },
  { cc: 'gha', cal: [[1975, true], [2007, false]], key: 'Ghana', origin: 'gha', conf: 'af', size: n([1975, 16], [2019, 18]),
    towns: ['Accra', 'Accra', 'Sekondi', 'Cape Coast', 'Tema', 'Sunyani', 'Techiman', 'Berekum', 'Kumasi', 'Ho', 'Koforidua', 'Dormaa', 'Nsoatre', 'Bechem', 'Tarkwa', 'Takoradi', 'Obuasi', 'Tamale'] },
  { cc: 'cmr', cal: [[1975, true]], key: 'Kamerun', origin: 'cmr', conf: 'af', size: n([1975, 16], [2006, 18]),
    towns: ['Douala', 'Douala', 'Bafoussam', 'Bamenda', 'Ngaoundéré', 'Limbe', 'Buea', 'Maroua', 'Bertoua', 'Ebolowa', 'Dschang', 'Kumba', 'Yaoundé', 'Edéa', 'Mbouda', 'Kribi', 'Garoua', 'Yaoundé'] },
  { cc: 'rsa', cal: [[1975, true], [1996, false]], key: 'Südafrika', origin: 'rsa', conf: 'af', size: n([1975, 16], [1985, 18], [2002, 16]),
    towns: ['Durban', 'Durban', 'Kapstadt', 'Kapstadt', 'Johannesburg', 'Polokwane', 'Bloemfontein', 'Port Elizabeth', 'Rustenburg', 'Nelspruit', 'Pietermaritzburg', 'Thohoyandou', 'Witbank', 'Sekhukhune', 'Pretoria', 'East London', 'Soweto', 'Mthatha'] },
  { cc: 'cod', cal: [[1975, true], [2004, false]], key: 'DR Kongo', origin: 'cod', conf: 'af', size: n([1975, 12], [2004, 14], [2010, 16], [2018, 20]),
    towns: ['Kinshasa', 'Kinshasa', 'Kinshasa', 'Mbuji-Mayi', 'Kananga', 'Bukavu', 'Goma', 'Kisangani', 'Matadi', 'Likasi', 'Kolwezi', 'Mbandaka', 'Lubumbashi', 'Kindu', 'Uvira', 'Bandundu', 'Kikwit', 'Isiro', 'Butembo', 'Tshikapa'] },
  { cc: 'civ', cal: [[1975, true], [2010, false]], key: 'Elfenbeinkueste', origin: 'civ', conf: 'af', size: n([1975, 14], [2012, 16], [2020, 14]),
    towns: [...x('Abidjan', 4), 'Bouaké', 'Bouaké', 'San-Pédro', 'Yamoussoukro', 'Daloa', 'Korhogo', 'Gagnoa', 'Man', 'Bondoukou', 'Séguéla', 'Abengourou'] },
  // ---- Asien ----------------------------------------------------------------
  { cc: 'kor', cal: [[1975, true]], key: 'Suedkorea', origin: 'kor', conf: 'as', league: [[1983, 9999]], closed: true,
    size: n([1983, 6], [1995, 8], [1997, 10], [2003, 12], [2006, 14], [2012, 16], [2013, 14], [2014, 12]),
    towns: ['Seoul', 'Busan', 'Daegu', 'Incheon', 'Daejeon', 'Gwangju', 'Jeju', 'Chuncheon', 'Seoul', 'Gimcheon', 'Anyang', 'Changwon', 'Bucheon', 'Ansan'] },
  { cc: 'irn', key: 'Iran', origin: 'irn', conf: 'as', league: [[1975, 1978], [1989, 9999]], size: n([1975, 16], [1989, 12], [1993, 16], [2001, 14], [2005, 16]),
    towns: ['Teheran', 'Teheran', 'Teheran', 'Ahwaz', 'Ahwaz', 'Maschhad', 'Schiras', 'Kerman', 'Rascht', 'Sirdschan', 'Bandar Abbas', 'Ghom', 'Abadan', 'Arak', 'Karadsch', 'Kermanschah'] },
  { cc: 'qat', key: 'Katar', origin: 'qat', conf: 'as', size: n([1975, 8], [1995, 10], [2009, 12], [2015, 14], [2018, 12]),
    towns: [...x('Doha', 4), 'Al-Wakra', 'Al-Chor', 'Umm Salal', 'Ar-Rayyan', 'Ar-Rayyan', 'Asch-Schamal', 'As-Sailiya', 'Lusail', 'Dukhan'] },
  { cc: 'uae', key: 'VAE', origin: 'uae', conf: 'as', size: n([1975, 10], [1990, 12], [2013, 14]),
    towns: ['Schardscha', 'Schardscha', 'Abu Dhabi', 'Abu Dhabi', 'Dubai', 'Dubai', 'Adschman', 'Ras al-Chaima', 'Fudschaira', 'Chor Fakkan', 'Kalba', 'Dibba', 'Hatta'] },
  // ---- Ozeanien (Australien ab 2006 Asien) -----------------------------------------
  { cc: 'aus', cal: [[1975, true], [1989, false]], key: 'Australien', origin: 'aus', conf: 'oc', closed: true, size: n([1977, 14], [1997, 16], [2005, 8], [2011, 10], [2019, 12]),
    towns: ['Brisbane', 'Perth', 'Newcastle', 'Wollongong', 'Canberra', 'Gosford', 'Sydney', 'Sydney', 'Melbourne', 'Adelaide', 'Gold Coast', 'Townsville', 'Geelong', 'Hobart', 'Darwin'] },
  { cc: 'nzl', cal: [[1975, true], [2004, false]], key: 'Neuseeland', origin: 'nzl', conf: 'oc', size: n([1975, 10], [1981, 12], [1993, 10], [2004, 8], [2021, 10]),
    towns: ['Auckland', 'Auckland', 'Wellington', 'Dunedin', 'Hamilton', 'Napier', 'Nelson', 'Palmerston North', 'Tauranga', 'Invercargill', 'Christchurch', 'Whangarei', 'Rotorua'] },
];
