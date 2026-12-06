// =============================================================================
// Vereinsnamen: Mittel-/Osteuropa, Balkan, frühere Sowjetunion, Griechenland, Türkei, Israel.
// Hier heißen Vereine nach Sportgesellschaften („Torpedo“, „Baník“, „Radnički“, „Hapoel“):
// Farben werden zu verschiedenen Vereinswörtern, damit Vereine einer Stadt unterscheidbar bleiben.
// =============================================================================
import { fill, pick, pickV, wordProfile, type Colour, type Profile } from './core';

const II = { reserve: '{N} II' };
export const CS_P = wordProfile(['SK', 'FK', 'TJ', 'Baník', 'Slovan', 'Viktoria', 'Sokol', 'Jiskra', 'Tatran', 'Lokomotiva', 'Zbrojovka', 'Sigma',
  'Bohemians', 'Union', 'Slavoj', 'Meteor', 'Hvězda', 'Admira', 'Spoje', 'Moravia', 'Rapid', 'Čechie'], { extra: { ...II, dir: { n: 'Sever', s: 'Jih', e: 'Východ', w: 'Západ' } } });
export const SK_P = wordProfile(['ŠK', 'FK', 'MFK', 'Slovan', 'Tatran', 'Inter', 'Jednota', 'Lokomotíva', 'Baník', 'Družstevník', 'Iskra', 'Slavoj',
  'Sokol', 'Zemplín', 'Považan', 'Chemlon', 'Strojár', 'Spartak Mesto'].filter((w) => !/^Spartak/.test(w)), { extra: II });
export const SR_P = wordProfile(['FK', 'Radnički', 'Jedinstvo', 'Mladost', 'Sloboda', 'Napredak', 'Proleter', 'Borac', 'Sloga', 'Metalac', 'Železničar',
  'Budućnost', 'Rudar', 'Radnik', 'OFK', 'Graničar', 'Javor', 'Omladinac', 'Trudbenik', 'Polet', 'Hajdučica'], { extra: II });
export const HR_P = wordProfile(['NK', 'HNK', 'Slaven', 'Mladost', 'Croatia', 'Uskok', 'Jadran', 'Primorac', 'Lokomotiva', 'Inter', 'Zagorec',
  'Graničar', 'Omladinac', 'Sloga', 'Hrvatski Sokol', 'Posavina', 'Dinara', 'Mosor'], { extra: II });
export const BS_P = wordProfile(['FK', 'NK', 'Sloboda', 'Borac', 'Jedinstvo', 'Rudar', 'Mladost', 'Radnik', 'Igman', 'Krajina', 'Bratstvo',
  'Budućnost', 'Kozara', 'Podrinje', 'Romanija', 'Jedinstvo Gradina'], { extra: II });
export const SL_P = wordProfile(['NK', 'ND', 'Rudar', 'Triglav', 'Svoboda', 'Železničar', 'Jadran', 'Drava', 'Krka', 'Savinja', 'Kovinar', 'Ilirija',
  'Tabor', 'Bela Krajina'], { extra: II });
export const MK_P = wordProfile(['FK', 'Rabotnički', 'Pobeda', 'Sloga', 'Belasica', 'Makedonija', 'Sileks', 'Bregalnica', 'Napredok', 'Metalurg',
  'Ljuboten', 'Osogovo', 'Babuna', 'Karaorman', 'Vlazrimi'], { extra: II });
export const BG_P = wordProfile(['PFK', 'FK', 'Botev', 'Lokomotiv', 'Chernomorets', 'Dunav', 'Etar', 'Minyor', 'Akademik', 'Septemvri', 'Hebar',
  'Vihren', 'Svetkavitsa', 'Yantra', 'Maritsa', 'Arda', 'Benkovski', 'Levski', 'Rozova Dolina', 'Shumen', 'Spartak Topolite'].filter((w) => !/^Spartak/.test(w)), { extra: II });

const RU_W = ['Torpedo', 'Lokomotiv', 'Metallurg', 'Shakhtyor', 'Khimik', 'Neftyanik', 'Energetik', 'Traktor', 'Avangard', 'Fakel', 'Iskra',
  'Zvezda', 'Start', 'Burevestnik', 'Trud', 'Tekstilshchik', 'Stroitel', 'Sokol', 'Luch', 'Zarya', 'Volna', 'Signal', 'Progress', 'Vympel',
  'Salyut', 'Kristall', 'Druzhba', 'Gornyak', 'Okean', 'Elektron', 'Sibir', 'FK'];
const RU_DIR = { n: 'Sever', s: 'Yug', e: 'Vostok', w: 'Zapad' };
export const RU_P = wordProfile(RU_W, { extra: { ...II, dir: RU_DIR } });
export const UK_P = wordProfile(['Metalist', 'Metalurh', 'Karpaty', 'Chornomorets', 'Vorskla', 'Zorya', 'Naftovyk', 'Obolon', 'Kryvbas', 'Tavriya',
  'Volyn', 'Veres', 'Desna', 'Nyva', 'Polissya', 'Hirnyk', 'Zirka', 'Avanhard', 'Prykarpattya', 'Kolos', 'Inhulets', 'Rukh', 'Olimpik', 'Stal',
  'Enerhetyk', 'Lokomotyv', 'Sokil', 'Iskra', 'Budivelnyk', 'Khimik', 'Krystal', 'Podillya', 'Bukovyna', 'FK'], { extra: { ...II, dir: { n: 'Pivnich', s: 'Pivden', e: 'Skhid', w: 'Zakhid' } } });
export const BE_P = wordProfile(['Neman', 'Belshina', 'Naftan', 'Dnyapro', 'Shakhtsyor', 'Tarpeda', 'Lakamatyu', 'Slutsk', 'Vertykal', 'Energetyk',
  'Smalyavichy', 'Krumkachy', 'Isloch', 'Granit', 'Khimik', 'Lida', 'FK'], { extra: II });
export const KK_P = wordProfile(['Ordabasy', 'Tobol', 'Irtysh', 'Zhetysu', 'Kaisar', 'Okzhetpes', 'Vostok', 'Shakhter', 'Yesil', 'Akzhaiyk', 'Bolat',
  'Zhenis', 'Altai', 'Kyzylzhar', 'Turan', 'Ulytau', 'Aksu', 'Kaspiy', 'Sunkar', 'FK'], { extra: II });
export const KY_P = wordProfile(['Alga', 'Dordoi', 'Abdysh-Ata', 'Alai', 'Neftchi', 'Ala-Too', 'Ilbirs', 'Muras', 'Zhashtyk', 'Kyrgyzaltyn', 'Kant', 'FK'], { extra: II });
export const TG_P = wordProfile(['Istiqlol', 'Regar', 'Barkchi', 'Khosilot', 'Vakhsh', 'Ravshan', 'Parvoz', 'Energetik', 'Khatlon', 'Pamir', 'Hulbuk', 'Fayzkand'], { extra: II });
export const TK_P = wordProfile(['Altyn Asyr', 'Ahal', 'Köpetdag', 'Nebitçi', 'Merw', 'Şagadam', 'Energetik', 'Talyp Sporty', 'Hazyna', 'Garagum', 'Balkan', 'Lebap'], { extra: II });
export const UZ_P = wordProfile(['Paxtakor', 'Navbahor', 'Neftchi', 'Lokomotiv', 'Bunyodkor', 'Nasaf', 'Qizilqum', 'Metallurg', 'Mashʼal', 'Soʻgʻdiyona',
  'Xorazm', 'Sementchi', 'Surxon', 'Shoʻrtan', 'Zarafshon', 'Turon', 'Olimpik', 'Yangiyer'], { extra: II });
export const MN_P = wordProfile(['Erchim', 'Khangarid', 'Selenge', 'Khoromkhon', 'Deren', 'Khaan Khuns', 'Arvis', 'Bayangol', 'Ulaan Od', 'Tuv Buganuud'], { extra: II });
export const KA_P = wordProfile(['Merani', 'Sioni', 'Iberia', 'Kolkheti', 'Imereti', 'Egrisi', 'Mertskhali', 'Shukura', 'Aragvi', 'Algeti', 'Lokomotivi',
  'Metalurgi', 'Gagra', 'Liakhvi', 'Mtskheta', 'Kakheti'], { extra: II });
export const HY_P = wordProfile(['Pyunik', 'Shirak', 'Banants', 'Mika', 'Kotayk', 'Lori', 'Gandzasar', 'Alashkert', 'Urartu', 'Van', 'Zvartnots',
  'Kilikia', 'Masis', 'Aragats', 'Tsement', 'Sevan', 'Erebuni', 'Hayq'], { extra: II });
export const AZ_P = wordProfile(['Neftçi', 'Xəzər', 'Turan', 'Simurq', 'İnter', 'Kəpəz', 'Zirə', 'Səbail', 'Energetik', 'Kür', 'Araz', 'Göyəzən',
  'Şahdağ', 'Bakılı', 'Neftçala', 'Qaradağ'], { extra: II });

export const RO_P = wordProfile(['Sportul', 'Progresul', 'Politehnica', 'Gloria', 'Victoria', 'Chimia', 'Metalul', 'Minerul', 'Olimpia', 'Unirea',
  'Flacăra', 'Viitorul', 'Știința', 'Electrica', 'Constructorul', 'Avântul', 'Dacia', 'Tractorul', 'Cetatea', 'CS', 'ACS', 'Voința'], { extra: { ...II, dir: { n: 'Nord', s: 'Sud', e: 'Est', w: 'Vest' } } });
export const MO_P = wordProfile(['Zimbru', 'Nistru', 'Dacia', 'Olimpia', 'Tiligul', 'Speranța', 'Codru', 'Victoria', 'Milsami', 'Spicul', 'Academia', 'FC Codru'].filter((w) => !/^FC/.test(w)), { extra: II });

// Ungarisch: Ortsadjektiv + Vereinswort („Győri Vasas“).
const HU_ADJ: Record<string, string> = { Eger: 'Egri', 'Nyíregyháza': 'Nyíregyházi' };
const huAdj = (c: string) => HU_ADJ[c] ?? (/i$/.test(c) ? c : c + 'i');
export const HU_P = wordProfile(['SE', 'TE', 'AC', 'VSC', 'MTE', 'Vasas', 'Haladás', 'Lombard', 'Bányász', 'Dózsa', 'Volán', 'Spartacus', 'Kinizsi',
  'Előre', 'Építők', 'Postás', 'Kohász', 'Vasutas', 'Törekvés', 'Petőfi', 'Rákóczi', 'Olimpia'], { pat: '{C} {W}', form: huAdj, extra: II });

export const EL_P = wordProfile(['Asteras', 'Aris', 'Apollon', 'Atromitos', 'Doxa', 'Ethnikos', 'Proodeftiki', 'Iraklis', 'Thyella', 'Anagennisi',
  'Niki', 'Achilleas', 'Kentavros', 'Fostiras', 'Keravnos', 'Omonia', 'Enosis', 'Digenis', 'Alki', 'Akratitos', 'Olympos', 'Orfeas', 'Pelopas',
  'AE', 'AO', 'PAS', 'GS'], { extra: II });

// Türkisch: Ort + Vereinswort + „spor“, Farben als landestypisches Farbpaar („Bordo-Mavi“).
const TR_COL: Partial<Record<Colour, string>> = { red: 'Kırmızı', blue: 'Mavi', green: 'Yeşil', yellow: 'Sarı', white: 'Beyaz', black: 'Siyah',
  violet: 'Mor', lilac: 'Leylak', orange: 'Turuncu', sky: 'Gökmavi', claret: 'Bordo', garnet: 'Vişne', crimson: 'Al', gold: 'Altın',
  silver: 'Gümüş', grey: 'Gri', brown: 'Kahverengi', pink: 'Pembe', cream: 'Krem', navy: 'Lacivert', teal: 'Turkuaz' };
const TR_PLAIN = ['{C} Demirspor', '{C} Belediyespor', '{C} Gençlikspor', '{C} Yıldızspor', '{C} Gücü', '{C} İdman Yurdu', '{C} Şimşekspor',
  '{C} Kartalspor', '{C} Doğanspor', '{C} Petrolspor', '{C} Şekerspor', '{C} Anadoluspor', '{C} Sanayispor', '{C} Hilalspor', '{C} Gençlerbirliği'];
export const TR_P: Profile = {
  plain: (c, h, v) => fill(pickV(TR_PLAIN, h, v, 5), { C: c }),
  colour: (c, spec, h, v) => {
    const x = spec.map((s) => TR_COL[s] ?? s).join('-');
    return v === 0 ? `${c} ${x}spor` : `${c} ${x} ${pick(['Gençlik', 'İdman Yurdu', 'Spor Kulübü', 'Yıldız'], h + v)}`;
  },
  dir: { n: 'Kuzey', s: 'Güney', e: 'Doğu', w: 'Batı' }, reserve: '{N} II',
};

export const SQ_P = wordProfile(['KF', 'KS', 'Shqiponja', 'Ylli', 'Rinia', 'Bashkimi', 'Përparimi', 'Liria', 'Drita', 'Besëlidhja', 'Iliria', 'Arbëria',
  'Fitorja', 'Shkëndija', 'Vëllazërimi', 'Ballkani', 'Dardania', 'Kastrioti'], { extra: II });
export const LT_P = wordProfile(['Ekranas', 'Sūduva', 'Atlantas', 'Kruoja', 'Banga', 'Tauras', 'Dainava', 'Vėtra', 'Inkaras', 'Nevėžis', 'Kareda',
  'Granitas', 'Statyba', 'Sirijus', 'Lietava', 'Utenis', 'Babrungas', 'Džiugas', 'Minija', 'Spyris', 'FK'], { extra: II });
const LV_GEN: Record<string, string> = { 'Rīga': 'Rīgas', Riga: 'Rīgas' };
const lvGen = (c: string) => LV_GEN[c] ?? (/pils$/.test(c) ? c : /a$/.test(c) ? c + 's' : /e$/.test(c) ? c + 's' : /s$/.test(c) ? c.slice(0, -1) + 'a' : c);
export const LV_P = wordProfile(['Metalurgs', 'Daugava', 'Gauja', 'Venta', 'Zvaigzne', 'Spars', 'Auda', 'Olimps', 'Celtnieks', 'Progress', 'Varonis',
  'Universitāte', 'Lokomotīve', 'Sporta Klubs', 'Futbola Klubs'], { form: lvGen, pat: '{C} {W}', extra: II });
const etGen = (c: string) => (c === 'Tallinn' ? 'Tallinna' : c);
export const ET_P = wordProfile(['Kalev', 'Vaprus', 'Tulevik', 'Lootus', 'Linnameeskond', 'Jalgpalliklubi', 'Välk', 'Volta', 'Estel', 'Tervis',
  'Merkuur', 'Sport', 'Kalju-Nõmme'].filter((w) => w !== 'Kalju-Nõmme'), { form: etGen, pat: '{C} {W}', extra: II });

export const HE_P = wordProfile(['Hapoel', 'Maccabi', 'Beitar', 'Bnei', 'Ironi', 'Hakoah', 'Shimshon', 'Elitzur', 'Sektzia', 'Agudat Sport', 'Tzafririm',
  'Hapoel Ironi', 'Maccabi Ironi', 'Beitar Ironi'], { extra: { reserve: '{N} II', dir: { n: 'Tzafon', s: 'Darom', e: 'Mizrah', w: 'Ma’arav' } } });
