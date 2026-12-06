// =============================================================================
// Ortsnamen in Landesform (Wunsch Pascal 12/2026: Vereine heißen wie in ihrer Heimat).
// -----------------------------------------------------------------------------
// Die Stammdaten führen Städte in deutscher Form („Mailand“, „Moskau“, „Dschidda“). Im
// Vereinsnamen steht die Form des Landes, bei nichtlateinischen Schriften die übliche
// lateinische Umschrift. Das Feld `city` der Vereine bleibt deutsch (Anzeige im Spiel).
// EXO gilt überall, EXO_CC je Land davor (UdSSR russisch, Ukraine ukrainisch …).
// =============================================================================

export const EXO: Record<string, string> = {
  // Italien, San Marino, Schweiz
  Mailand: 'Milano', Rom: 'Roma', Turin: 'Torino', Neapel: 'Napoli', Florenz: 'Firenze', Genua: 'Genova', Venedig: 'Venezia',
  Bozen: 'Bolzano', Triest: 'Trieste', Padua: 'Padova', Mantua: 'Mantova', Agrigent: 'Agrigento', Benevent: 'Benevento',
  Trient: 'Trento', Südtirol: 'Alto Adige', Syrakus: 'Siracusa', Genf: 'Genève', Neuenburg: 'Neuchâtel', Sitten: 'Sion',
  // Spanien, Portugal, Lateinamerika
  Saragossa: 'Zaragoza', Teneriffa: 'Tenerife', Lissabon: 'Lisboa', Havanna: 'La Habana', 'Mexiko-Stadt': 'Ciudad de México',
  'Guatemala-Stadt': 'Ciudad de Guatemala', 'Panama-Stadt': 'Ciudad de Panamá',
  // Frankreich, Belgien, Niederlande, Luxemburg
  Nizza: 'Nice', 'Straßburg': 'Strasbourg', 'Mülhausen': 'Mulhouse', 'Dünkirchen': 'Dunkerque', 'Brüssel': 'Bruxelles',
  'Lüttich': 'Liège', 'Brügge': 'Brugge', 'Löwen': 'Leuven', Ostende: 'Oostende', Ypern: 'Ieper', Arnheim: 'Arnhem',
  Nimwegen: 'Nijmegen', Luxemburg: 'Luxembourg', 'Düdelingen': 'Dudelange', Differdingen: 'Differdange', Bettemburg: 'Bettembourg',
  'Ettelbrück': 'Ettelbruck', Hesperingen: 'Hesperange', Petingen: 'Pétange', Rodingen: 'Rodange', 'Rümelingen': 'Rumelange',
  Bonneweg: 'Bonnevoie',
  // Nord- und Mitteleuropa
  Kopenhagen: 'København', Prag: 'Praha', 'Brünn': 'Brno', 'Olmütz': 'Olomouc', Pilsen: 'Plzeň', Breslau: 'Wrocław',
  Danzig: 'Gdańsk', Kattowitz: 'Katowice', Krakau: 'Kraków', Oppeln: 'Opole', Posen: 'Poznań', Stettin: 'Szczecin',
  Warschau: 'Warszawa', Bukarest: 'București', Belgrad: 'Beograd', 'Neu-Belgrad': 'Novi Beograd', Kischinjow: 'Chișinău',
  // Griechenland, Zypern, Türkei
  Athen: 'Athina', Saloniki: 'Thessaloniki', 'Piräus': 'Pireas', Korfu: 'Kerkyra', Korinth: 'Korinthos', Rhodos: 'Rodos',
  Patras: 'Patra', Nikosia: 'Lefkosia', Famagusta: 'Ammochostos', Limassol: 'Lemesos', Paphos: 'Pafos', Istanbul: 'İstanbul',
  Izmir: 'İzmir', Izmit: 'İzmit',
  // Bulgarien
  Blagoewgrad: 'Blagoevgrad', Chaskowo: 'Haskovo', Dobritsch: 'Dobrich', Dupniza: 'Dupnitsa', Gabrowo: 'Gabrovo',
  'Gorna Orjachowiza': 'Gorna Oryahovitsa', Kardschali: 'Kardzhali', Kawarna: 'Kavarna', Lowetsch: 'Lovech', Mesdra: 'Mezdra',
  Pasardschik: 'Pazardzhik', Petritsch: 'Petrich', Plowdiw: 'Plovdiv', Rasgrad: 'Razgrad', Russe: 'Ruse', Sewliewo: 'Sevlievo',
  Sliwen: 'Sliven', Smoljan: 'Smolyan', 'Stara Sagora': 'Stara Zagora', Warna: 'Varna', 'Weliko Tarnowo': 'Veliko Tarnovo',
  Wraza: 'Vratsa', Bistriza: 'Bistritsa',
  // Russland (englische Umschrift)
  Moskau: 'Moskva', 'Sankt Petersburg': 'Sankt-Peterburg', Archangelsk: 'Arkhangelsk', Astrachan: 'Astrakhan', Brjansk: 'Bryansk',
  Chabarowsk: 'Khabarovsk', Chimki: 'Khimki', Grosny: 'Grozny', Ischewsk: 'Izhevsk', Iwanowo: 'Ivanovo', Jaroslawl: 'Yaroslavl',
  Jekaterinburg: 'Yekaterinburg', Kamyschin: 'Kamyshin', Kasan: 'Kazan', Kirow: 'Kirov', Krasnojarsk: 'Krasnoyarsk', Lipezk: 'Lipetsk',
  Machatschkala: 'Makhachkala', 'Nabereschnyje Tschelny': 'Naberezhnye Chelny', Naltschik: 'Nalchik', 'Nischni Nowgorod': 'Nizhny Novgorod',
  Nowgorod: 'Veliky Novgorod', Noworossijsk: 'Novorossiysk', Nowosibirsk: 'Novosibirsk', Orjol: 'Oryol', Pensa: 'Penza',
  Petrosawodsk: 'Petrozavodsk', Pskow: 'Pskov', Ramenskoje: 'Ramenskoye', Rjasan: 'Ryazan', Rostow: 'Rostov', Saratow: 'Saratov',
  Sotschi: 'Sochi', Stawropol: 'Stavropol', Tambow: 'Tambov', Tscheboksary: 'Cheboksary', Tscheljabinsk: 'Chelyabinsk', Twer: 'Tver',
  Uljanowsk: 'Ulyanovsk', Wladikawkas: 'Vladikavkaz', Wladimir: 'Vladimir', Wladiwostok: 'Vladivostok', Wolgograd: 'Volgograd',
  Wologda: 'Vologda', Woronesch: 'Voronezh', Kuibyschew: 'Kuybyshev', Swerdlowsk: 'Sverdlovsk', Ordschonikidse: 'Ordzhonikidze',
  Woroschilowgrad: 'Voroshilovgrad', Saporoschje: 'Zaporozhye', Frunse: 'Frunze', Buchara: 'Bukhara', Duschanbe: 'Dushanbe',
  Gandscha: 'Ganja', Jerewan: 'Yerevan', Tiflis: 'Tbilisi', Kutaissi: 'Kutaisi', Wilna: 'Vilnius', Witebsk: 'Vitebsk',
  Cherson: 'Kherson', Donezk: 'Donetsk', Sewastopol: 'Sevastopol', Poltawa: 'Poltava',
  // Ukraine (ukrainische Umschrift)
  Altschewsk: 'Alchevsk', Charkiw: 'Kharkiv', Dnipropetrowsk: 'Dnipropetrovsk', 'Iwano-Frankiwsk': 'Ivano-Frankivsk',
  'Kamjanez-Podilskyj': 'Kamianets-Podilskyi', Kamjanske: 'Kamianske', Kowaliwka: 'Kovalivka', Krementschuk: 'Kremenchuk',
  Kropywnyzkyj: 'Kropyvnytskyi', 'Krywyj Rih': 'Kryvyi Rih', Kudriwka: 'Kudrivka', Luzk: 'Lutsk', Lwiw: 'Lviv', Ochtyrka: 'Okhtyrka',
  Oleksandrija: 'Oleksandriia', Petrowe: 'Petrove', Riwne: 'Rivne', Saporischschja: 'Zaporizhzhia', Schytomyr: 'Zhytomyr',
  Tscherkassy: 'Cherkasy', Tschernihiw: 'Chernihiv', Tscherniwzi: 'Chernivtsi', Uschhorod: 'Uzhhorod', Winnyzja: 'Vinnytsia',
  Kiew: 'Kyiv', Odessa: 'Odesa', Mykolajiw: 'Mykolaiv',
  // Belarus, Baltikum, Kaukasus, Zentralasien, Mongolei
  Babrujsk: 'Babruysk', Baryssau: 'Barysaw', Homel: 'Homyel', Mahiljou: 'Mahilyow', Maladsetschna: 'Maladzyechna', Masyr: 'Mazyr',
  Orscha: 'Orsha', Schodsina: 'Zhodzina', Sluzk: 'Slutsk', Wizebsk: 'Vitsyebsk', Riga: 'Rīga',
  Chaschuri: 'Khashuri', Lantschchuti: 'Lanchkhuti', Rustawi: 'Rustavi', Sestaponi: 'Zestaponi', Sugdidi: 'Zugdidi', Telawi: 'Telavi',
  Tschiatura: 'Chiatura', Abowjan: 'Abovyan', Etschmiadsin: 'Etchmiadzin', Gawar: 'Gavar', Gjumri: 'Gyumri', Wanadsor: 'Vanadzor',
  Baku: 'Bakı', Balchasch: 'Balkhash', Balqasch: 'Balqash', Ekibastus: 'Ekibastuz', Pawlodar: 'Pavlodar', Petropawl: 'Petropavl',
  Qysylorda: 'Qyzylorda', Schesqasghan: 'Zhezqazghan', Schymkent: 'Shymkent', Taras: 'Taraz', 'Türkistan': 'Turkistan',
  Bischkek: 'Bishkek', Dschalalabat: 'Jalal-Abad', Osch: 'Osh', Chudschand: 'Khujand', Istaravschan: 'Istaravshan',
  Taschkent: 'Toshkent', Samarkand: 'Samarqand', Chowd: 'Khovd', Darchan: 'Darkhan', Tschoibalsan: 'Choibalsan',
  // Naher Osten, Nordafrika
  Dschalalabad: 'Jalalabad', Kundus: 'Kunduz', 'Masar-e Scharif': 'Mazar-i-Sharif', Ahwaz: 'Ahvaz', Ghom: 'Qom', Karadsch: 'Karaj',
  Maschhad: 'Mashhad', Rascht: 'Rasht', Schiras: 'Shiraz', Sirdschan: 'Sirjan', Teheran: 'Tehran', Bagdad: 'Baghdad', Kerbela: 'Karbala',
  Mossul: 'Mosul', Nadschaf: 'Najaf', 'Al-Madschmaa': 'Al-Majmaah', Chobar: 'Al-Khobar', Dschidda: 'Jeddah', Riad: 'Riyadh',
  Adschman: 'Ajman', 'Chor Fakkan': 'Khor Fakkan', Fudschaira: 'Fujairah', 'Ras al-Chaima': 'Ras Al Khaimah', Schardscha: 'Sharjah',
  'Al-Chor': 'Al-Khor', 'Asch-Schamal': 'Al-Shamal', 'Kuwait-Stadt': 'Kuwait City', Maskat: 'Muscat', Salala: 'Salalah',
  Adschdabiya: 'Ajdabiya', Bengasi: 'Benghazi', Tripolis: 'Tarabulus', 'al-Chums': 'Al-Khums', 'al-Baida': 'Al-Bayda',
  Assuan: 'Aswan', Gizeh: 'Giza', Kairo: 'Cairo', Fayum: 'Faiyum', Damaskus: 'Damascus', Qamischli: 'Qamishli', Tyros: 'Tyre',
  Hadscha: 'Hajjah', Hudaida: 'Hodeidah', Lahidsch: 'Lahij', Zindschibar: 'Zinjibar', Khartum: 'Khartoum', Mogadischu: 'Mogadishu',
  Dschibuti: 'Djibouti', Algier: 'Alger', Marrakesch: 'Marrakech', Aschkelon: 'Ashkelon', 'Kiryat Schmona': 'Kiryat Shmona',
  'Rischon LeZion': 'Rishon LeZion', Herzlia: 'Herzliya', 'Petach Tikva': 'Petah Tikva', Jaffa: 'Yafo',
  // Asien, Afrika, Rest
  Peking: 'Beijing', Tokio: 'Tokyo', Taipeh: 'Taipei', 'Pjöngjang': 'Pyongyang', Hanoi: 'Hà Nội', 'Ho-Chi-Minh-Stadt': 'Sài Gòn',
  Singapur: 'Singapore', Hongkong: 'Hong Kong', Daressalam: 'Dar es Salaam', Sansibar: 'Zanzibar', Kapstadt: 'Cape Town',
  'Addis Abeba': 'Addis Ababa', Peschawar: 'Peshawar',
};

/** Länderweise Abweichungen (Vorrang vor EXO). */
export const EXO_CC: Record<string, Record<string, string>> = {
  // Italien: „Napoli“ ist zugleich der Rufname des echten Vereins (Sperrliste) – alter Stadtname Partenope.
  ita: { Neapel: 'Partenope' },
  // UdSSR: russische Formen der Zeit
  urs: {
    Kiew: 'Kiev', Charkiw: 'Kharkov', Lwiw: 'Lvov', Odessa: 'Odessa', Dnipropetrowsk: 'Dnepropetrovsk', Luhansk: 'Lugansk',
    Schytomyr: 'Zhitomir', Tscherkassy: 'Cherkassy', Winnyzja: 'Vinnitsa', 'Krywyj Rih': 'Krivoy Rog', Mykolajiw: 'Nikolaev',
    Kischinjow: 'Kishinyov', Aschgabat: 'Ashkhabad', Taschkent: 'Tashkent', Samarkand: 'Samarkand', Baku: 'Baku', Riga: 'Riga',
    Nowgorod: 'Novgorod', Kaunas: 'Kaunas',
  },
  ukr: { Simferopol: 'Simferopol' },
  bel: { Bergen: 'Mons' },
  fra: { Monaco: 'Monaco' },
  srb: { 'Priština': 'Priština' },
  kos: { 'Priština': 'Prishtina', Pristina: 'Prishtina' },
  lby: { Tripolis: 'Tarabulus' },
  lib: { Tripoli: 'Trablous' },
  blr: { Brest: 'Brest' },
  rus: { Nalchik: 'Nalchik' },
};

export function localCity(cc: string, city: string): string {
  const own = EXO_CC[cc]?.[city];
  if (own) return own;
  if (EXO[city]) return EXO[city];
  // Zusammengesetzt („Lüttich-Nord“ ist schon zerlegt; hier „Neu-Belgrad“ u. ä. über EXO).
  return city;
}
