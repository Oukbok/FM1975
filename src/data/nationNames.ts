// =============================================================================
// NAMEN DER ERZEUGTEN NATIONALSPIELER (Wunsch Pascal 12/2026: Länder ohne genug
// Spieler in der Spielwelt bekommen eigene Nationalspieler, game/national/fill.ts).
// Kleine, allgemein übliche Namenslisten je Sprachraum – keine Personen. Länder, für
// die es schon eine Herkunft gibt (data/origins.ts), nutzen deren Namen; die
// Zuordnung je Nation steht in data/worldNations.ts `NATION_NAMES`.
// =============================================================================
import { ORIGINS } from './origins';

export interface NameList { first: string[]; last: string[] }
const L = (first: string, last: string): NameList => ({ first: first.split(' '), last: last.split(' ') });

export const NAME_LISTS: Record<string, NameList> = {
  lux: L('Jeff Laurent Marc Gilles Luc Tom Ben Pol Claude Romain Yves Daniel Mathias Kevin', 'Schmit Muller Weber Wagner Hoffmann Thill Kieffer Reuter Hansen Schiltz Kremer Becker Majerus Feller Klein Steffen Theis Bernard'),
  mlt: L('Joseph Carmel Mario Kurt Ryan Jean Paul Clayton Andrei Luke Steve Roderick Zach Jurgen', 'Borg Camilleri Vella Farrugia Zammit Galea Micallef Grech Attard Spiteri Azzopardi Cassar Mifsud Agius Pace Debono Bonnici Muscat'),
  fro: L('Jákup Rógvi Sámal Heðin Gunnar Hallur Jóannes Brandur Pætur Súni Gilli Rasmus Bárður Teitur', 'Hansen Joensen Jacobsen Olsen Petersen Poulsen Nielsen Rasmussen Johannesen Davidsen Lamhauge Mortensen Danielsen Simonsen Thomsen Højgaard'),
  alb: L('Arben Besnik Ilir Agron Fatos Lorik Valon Edon Arlind Kreshnik Albion Leotrim Florent Dren', 'Hoxha Krasniqi Berisha Gashi Shala Morina Kelmendi Rexhepi Bytyqi Hasani Mustafa Kastrati Zeqiri Dervishi Leka Gjoka Rama Musliu'),
  rou: L('Ion Florin Marius Adrian Mihai Cristian Dorin Ionuț Bogdan Andrei Răzvan Ovidiu Lucian Vasile', 'Popescu Ionescu Stan Dumitru Munteanu Moldovan Stoica Lungu Rusu Ciobanu Ursu Cojocaru Grosu Bălan Rotaru Tănase Matei Neagu'),
  est: L('Andres Mart Tarmo Raio Indrek Kristen Ragnar Sergei Konstantin Martin Rauno Karl Mattias Joonas', 'Tamm Saar Sepp Mägi Kask Kukk Rebane Ilves Pärn Oja Lepik Kuusk Teder Vaher Lepp Põder Rand Mets'),
  lva: L('Māris Vitālijs Aleksandrs Andrejs Kaspars Juris Artūrs Valērijs Igors Deniss Roberts Jānis Edgars Raivis', 'Bērziņš Kalniņš Ozoliņš Liepiņš Krūmiņš Zariņš Ziemelis Vītols Rudzītis Celmiņš Jansons Pētersons Kārkliņš Eglītis Lācis Siliņš Grīnbergs Vilks'),
  ltu: L('Tomas Darius Andrius Mindaugas Deividas Edgaras Vytautas Arūnas Saulius Giedrius Valdas Marius Linas Paulius', 'Kazlauskas Petrauskas Vaitkus Žukauskas Butkus Paulauskas Urbonas Kavaliauskas Jonaitis Rimkus Balčiūnas Mockus Juškevičius Sabaliauskas Lukoševičius Adomaitis Vasiliauskas Baranauskas'),
  geo: L('Giorgi Levan Zurab Otar Kakhaber Shota Vladimer Jaba Lasha Davit Nika Valeri Revaz Tornike', 'Beridze Kapanadze Gelashvili Lomidze Nozadze Javakhishvili Abashidze Gogoladze Kiknadze Japaridze Chkheidze Gabunia Kharaishvili Maisuradze Mikeladze Bakradze Gogua Tsiklauri'),
  arm: L('Aram Artur Hovhannes Gevorg Edgar Levon Vardan Karen Tigran Hrayr Armen Narek Varazdat Sargis', 'Petrosyan Hovhannisyan Sargsyan Harutyunyan Grigoryan Ghazaryan Mkrtchyan Arzumanyan Voskanyan Hambardzumyan Avetisyan Barseghyan Ghukasyan Karapetyan Melkonyan Ayvazyan Davtyan Simonyan'),
  aze: L('Rashad Elvin Vugar Ramil Tural Emin Mahir Javid Rauf Anar Rufat Elnur Namik Orkhan', 'Mammadov Aliyev Hasanov Huseynov Guliyev Ismayilov Abdullayev Ibrahimov Gurbanov Sadigov Nazarov Jafarov Karimov Babayev Rzayev Mirzayev Valiyev Aghayev'),
  kaz: L('Nurlan Yerlan Askhat Bauyrzhan Daniyar Abzal Samat Yerkebulan Ruslan Dmitri Sergei Maksat Timur Arman', 'Akhmetov Nurlanov Zhumabayev Omarov Bekmukhanov Sultanbekov Abenov Dzhaksybekov Kenzhebayev Sarsenov Tulegenov Yerzhanov Iskakov Mukanov Baimukhamedov Kuanyshev Zhaksylykov Rakhimov'),
  sahel: L('Moussa Mamadou Adama Boubacar Oumar Ibrahim Abdoulaye Bakary Souleymane Amadou Lassana Issa Yacouba Drissa', 'Traoré Keita Coulibaly Diarra Konaté Touré Sissoko Diallo Camara Sanogo Ouattara Kanté Dembélé Sangaré Doumbia Bamba Sylla Sow'),
  sen: L('Moussa Cheikh Mamadou Ibrahima Pape Lamine Babacar Saliou Youssouf Ousmane Abdou Alioune Modou Serigne', 'Ndiaye Diop Sarr Gueye Fall Faye Mbaye Diouf Ba Seck Cissé Sow Kouyaté Mendy Ndoye Diatta Diallo Thiam'),
  luso_af: L('João Manuel António Carlos José Mário Paulo Nuno Hélder Edson Gilson Jorge Bruno Vítor', 'Silva Santos Mendes Gomes Fernandes Tavares Lopes Monteiro Correia Pereira Rodrigues Semedo Cabral Fortes Barros Mabiala Sumbo Massamba'),
  east_af: L('Joseph David Dennis Emmanuel Patrick Michael Victor Samuel Godfrey Francis Brian Eric Kelvin Allan', 'Otieno Odhiambo Mwangi Kimani Ochieng Okello Mugisha Ssekandi Mbwana Kitenge Hakizimana Nshimiyimana Mutebi Onyango Juma Wekesa Barasa Nkurunziza'),
  eth: L('Saladin Gatoch Amanuel Abubeker Dawit Biniam Asrat Henok Mesfin Yonatan Tesfaye Abel Mulugeta Yared', 'Kebede Tesfaye Bekele Girma Haile Abebe Tadesse Alemu Mekonnen Wolde Gebre Tekle Desta Assefa Negash Hailu Yohannes Berhane'),
  sud: L('Mohamed Ahmed Muawia Ali Omer Ramadan Bakri Faisal Musab Amir Alaa Salah Hamza Tarig', 'Elkhidir Mustafa Abdelrahman Babiker Elmahdi Osman Hassan Ibrahim Yousif Saleh Abdalla Eltayeb Mohamed Bashir Hamid Gibreel Kamal Nour'),
  ssd: L('James Peter Deng Garang John Daniel Matur Atak Manyang Thomas Majok Akol Wani David', 'Deng Garang Mayen Malual Akol Majok Ajak Lual Kuol Bol Chol Makuei Atem Dut Lado Wani Jok Ayuel'),
  som: L('Abdi Ahmed Mohamed Ali Hassan Yusuf Omar Abdirahman Mahad Ilyas Daud Hussein Bashir Farah', 'Abdi Ali Hassan Mohamed Farah Warsame Jama Ahmed Osman Aden Nur Ismail Abdullahi Guled Hirsi Dahir Samatar Yusuf'),
  south_af: L('Collins Kennedy Gift Moses Chris Lazarus Fashion Teko Emmanuel Brian Lucky Blessing Tinashe Tafadzwa', 'Banda Phiri Mwale Chama Daka Mbewe Moyo Ncube Dube Sibanda Nkomo Mhango Mutale Zulu Tembo Nyirenda Chirwa Mumba'),
  ind_ocean: L('Rado Andry Jean Christophe Kévin Lalaina Tiana Ibrahim Faïz Youssouf Kader Ali Hery Mamy', 'Rakotondrabe Randrianarisoa Rasoanaivo Rakotomalala Razafindrakoto Ravelomanana Andriamanjato Mohamed Soilihi Ahamada Abdallah Laval Louis Hoareau Esparon Bibi Rabemananjara Ramaroson'),
  levant: L('Ahmad Omar Mahmoud Hamza Yazan Mousa Ali Hassan Samer Khaled Firas Rami Hussein Ibrahim', 'Al-Shaikh Haddad Khoury Nasser Saleh Hamdan Abdel-Rahman Darwish Barakat Mansour Khalil Haidar Hajj Kassem Assaf Najjar Saad Jaber'),
  south_asia: L('Rahul Pritam Anwar Mahesh Ajay Vikram Rohit Arjun Kiran Sanjay Deepak Amit Ravi Manoj', 'Singh Kumar Das Thapa Shrestha Rai Gurung Patil Ahmed Hossain Rahman Fernando Perera Mohammed Sharma Nair Ghosh Pillai'),
  pak: L('Muhammad Hassan Saddam Faisal Mansoor Nabil Farshad Omid Bilal Usman Adnan Tariq Asif Zubair', 'Khan Ahmed Ali Hussain Shah Raza Iqbal Hayat Khalil Amiri Hamidi Rahimi Nazari Haidari Mohammadi Siddiqui Butt Qureshi'),
  mng: L('Batbayar Ganbold Naranbold Tsedenbal Murun Oyunbaatar Galt Davaajav Tuguldur Temuujin Erdenebat Baljinnyam Nyam Altangerel', 'Bat-Erdene Ganbaatar Batbold Enkhbayar Tsogtbayar Purevdorj Munkhbat Dorjsuren Gankhuyag Sukhbaatar Erdene Otgonbayar Tumurbaatar Byambaa Odbayar Narmandakh Sanjaa Lkhagva'),
  tha: L('Somchai Prasit Anan Wichai Narong Sompong Chaiwat Kittisak Nattapong Surachai Thanawat Pongsak Apichart Weerasak', 'Srisuk Saetang Wongsakul Chaiyaphum Boonsri Phromma Kaewkla Sukprasert Thongdee Chantarasri Inthasorn Pattanakul Rattanaphon Sirikul Somboon Kongkaew Jaiyen Panya'),
  malay: L('Mohd Ahmad Faizal Hafiz Azlan Rizal Syafiq Aiman Hakim Irfan Fadli Budi Agus Rudi', 'Rahman Ismail Hamid Yusof Ishak Ramli Zainal Abdullah Salleh Hassan Kamarudin Putra Saputra Santoso Wijaya Hidayat Setiawan Hartono'),
  phi: L('Mark Kevin Patrick Carlo Javier Angel Martin Jose Paolo Miguel Rafael Joshua Christian Daniel', 'Reyes Santos Cruz Bautista Ramos Mendoza Villanueva Garcia Aquino Fernandez Gonzales Lopez Navarro Torres Castillo Rivera Domingo Pascual'),
  vie: L('Minh Tuấn Đức Hùng Thắng Long Dũng Khánh Phúc Nam Sơn Thịnh Bảo Lâm', 'Nguyễn Trần Lê Phạm Hoàng Đỗ Vũ Bùi Đặng Huỳnh Phan Ngô Lương Đoàn Hồ Trịnh Mai Dương'),
  indochina: L('Somphone Bounmy Khamla Sengphet Aung Zaw Min Htun Sophal Dara Rithy Vannak Thiha Kaung', 'Phommasack Sisavath Keomany Inthavong Myint Htet Oo Thein Naing Soe Lwin Chea Sok Keo Chhay Pich Saysana Sengdala'),
  central_asia: L('Bakhtiyor Alisher Jamshid Sardor Dilshod Farrukh Rustam Sanjar Bekzod Shavkat Nodir Ulugbek Azamat Ermek', 'Tursunov Nazarov Ergashev Saidov Valiev Rakhimov Yusupov Sharipov Mirzaev Kholmatov Usmonov Abdullaev Rasulov Juraev Akhmedov Sultanov Bekmurodov Toshev'),
  pacific: L('Tim Raymond Benjamin Nicholas Henry Alvin Michael Brian Jason Ross Sione Pita Joseph Samuela', 'Naidu Rokotakala Fiamenese Taufahema Aisake Semaia Tuitupou Lea Wale Tolo Tamarua Leota Vaka Kauhalu Waqa Ratu Kumar Lal'),
  pacific_fr: L('Teheivarii Jean-Philippe Bertrand Georges Steevy Cesar Joël Michel Raimana Lorenzo Pierre Kévin Heimano Tamatoa', 'Faatauira Teriitau Ounei Poatinda Hnawia Wadriako Bourebare Tuhiti Kahaia Labaste Tchatchet Temarii Tetuanui Manutahi Hnaia Wamytan Kecine Tiaou'),
};

/** Namen aus einer Liste bzw. einer vorhandenen Herkunft (Rückfall: englische Herkunft). */
export function nameListFor(id: string | undefined): NameList {
  const alias: Record<string, string> = { carib_en: 'eng_car', hai: 'fra_car', carib_nl: 'ned_sur' };
  const key = id ? alias[id] ?? id : 'eng';
  if (NAME_LISTS[key]) return NAME_LISTS[key];
  const o = ORIGINS[key] ?? ORIGINS.eng;
  return { first: o.first, last: o.last };
}
