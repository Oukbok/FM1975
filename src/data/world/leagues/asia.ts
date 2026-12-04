// =============================================================================
// ERSTE LIGEN – Asien und Naher Osten (Länder ohne Kontinentalvereine). Nord- und Südjemen
// bis 1989, danach Jemen (Liga ruht während des Kriegs 2015–2020); Libanon ruht im
// Bürgerkrieg; Indien, Thailand, die Philippinen und Afghanistan erst mit landesweiter Liga.
// Reiche Golfligen mit Zuschlag. Quellen: docs/research/world-leagues.md.
// =============================================================================
import { land, since, times } from './helpers';
import type { LeagueDef } from './types';

const CAL = [[1975, true]] as [number, boolean][];

export const ASIA_LEAGUES: LeagueDef[] = [
  land('IRQ', 'Irak', 'as', [[1975, 12], [1990, 16], [2000, 20]], `${times('Bagdad', 6)}|${times('Basra', 2)}|${times('Erbil', 2)}|Mossul|Kirkuk|Nadschaf|Kerbela|Sulaimaniyya|Duhok|Nasiriyya|Diwaniyya|Amara|Samarra|Kut|Hilla|Ramadi|Fallujah|Baquba|Samawa|Zakho`),
  land('KUW', 'Kuwait', 'as', [[1975, 10], [1995, 14], [2005, 10]], `${times('Kuwait-Stadt', 4)}|Salmiya|Hawalli|Jahra|Fahaheel|Al-Ahmadi|Sulaibikhat|Farwaniya|Khaitan|Fintas|Jleeb|Mubarak|Sabah as-Salim|Mangaf|Abu Halifa|Rumaithiya|Qurain`, { adj: 4 }),
  land('BHR', 'Bahrain', 'as', [[1975, 10]], `${times('Manama', 4)}|${times('Muharraq', 2)}|${times('Riffa', 2)}|Isa Town|Sitra|Hamad Town|Budaiya|Hidd|Jidhafs`, { adj: 3 }),
  land('OMA', 'Oman', 'as', [[1975, 10], [2000, 12], [2013, 14]], `${times('Maskat', 4)}|Sohar|Salala|Nizwa|Sur|Ibri|Seeb|Rustaq|Buraimi|Ibra|Barka|Khasab|Bahla|Saham`, { adj: 3 }),
  land('YAR', 'Nordjemen', 'as', [[1975, 8]], `${times('Sanaa', 4)}|Taizz|Hudaida|Ibb|Dhamar|Saada|Hadscha`, { league: [[1975, 1989]] }),
  land('YMD', 'Südjemen', 'as', [[1975, 8]], `${times('Aden', 4)}|Mukalla|Lahidsch|Seiyun|Zindschibar|Ataq|Tarim`, { league: [[1975, 1989]] }),
  land('YEM', 'Jemen', 'as', [[1990, 14]], `${times('Sanaa', 4)}|${times('Aden', 3)}|Taizz|Hudaida|Ibb|Mukalla|Dhamar|Saada|Lahidsch|Seiyun|Hadscha|Zindschibar`, { league: [[1990, 2014], [2021, 9999]] }),
  land('JOR', 'Jordanien', 'as', [[1975, 10], [2010, 12]], `${times('Amman', 5)}|${times('Zarqa', 2)}|${times('Irbid', 2)}|Aqaba|Salt|Madaba|Mafraq|Karak|Ramtha|Jerash`),
  land('SYR', 'Syrien', 'as', [[1975, 12], [1990, 14]], `${times('Damaskus', 4)}|${times('Aleppo', 3)}|${times('Homs', 2)}|${times('Latakia', 2)}|Hama|Tartus|Deir ez-Zor|Hasaka|Idlib|Daraa|Qamischli|Raqqa`),
  land('LIB', 'Libanon', 'as', [[1975, 12]], `${times('Beirut', 6)}|${times('Tripoli', 2)}|Sidon|Tyros|Zahle|Byblos|Baalbek|Nabatieh|Jounieh|Aley`, { league: [[1975, 1975], [1990, 9999]] }),
  land('PLE', 'Palästina', 'as', [[2008, 12]], `Ramallah|${times('Hebron', 2)}|Nablus|Bethlehem|Jenin|Al-Bireh|Qalqilya|Tulkarm|Jericho|Al-Ram|Balata|Dura|Beit Sahour|Khan Yunis|Gaza|Rafah|Beit Hanoun`, { league: since(2008) }),
  land('IND', 'Indien', 'as', [[1996, 12], [2007, 10], [2014, 12]], `${times('Kolkata', 4)}|Margao|Vasco da Gama|Panaji|${times('Mumbai', 2)}|Bengaluru|Kochi|Chennai|Hyderabad|Shillong|Imphal|Aizawl|Delhi|Pune|Jamshedpur|Bhubaneswar|Guwahati|Kozhikode|Ludhiana`, { league: since(1996), adj: 6 }),
  land('PAK', 'Pakistan', 'as', [[1975, 12], [2007, 16]], `${times('Karachi', 4)}|${times('Lahore', 2)}|Islamabad|Quetta|Peschawar|Faisalabad|Rawalpindi|Multan|Hyderabad|Sialkot|Gujranwala|Chaman|Sukkur|Abbottabad|Bahawalpur`, { cal: CAL }),
  land('BAN', 'Bangladesch', 'as', [[1975, 10], [2007, 12]], `${times('Dhaka', 6)}|${times('Chittagong', 2)}|Narayanganj|Sylhet|Khulna|Rajshahi|Barisal|Rangpur|Comilla|Mymensingh`, { adj: 3 }),
  land('SRI', 'Sri Lanka', 'as', [[1975, 10]], `${times('Colombo', 5)}|Kandy|Galle|Jaffna|Negombo|Kurunegala|Matara|Batticaloa|Trincomalee`, { cal: CAL }),
  land('NEP', 'Nepal', 'as', [[1975, 10], [2011, 14]], `${times('Kathmandu', 6)}|Lalitpur|Bhaktapur|Pokhara|Biratnagar|Birgunj|Dharan|Butwal|Dhangadhi|Hetauda|Janakpur|Nepalgunj`, { cal: CAL }),
  land('BHU', 'Bhutan', 'as', [[2012, 8]], `${times('Thimphu', 4)}|Paro|Phuntsholing|Gelephu|Samdrup Jongkhar|Wangdue|Punakha`, { league: since(2012), cal: CAL }),
  land('MDV', 'Malediven', 'as', [[1986, 8]], `${times('Malé', 6)}|Addu|Fuvahmulah|Kulhudhuffushi|Thinadhoo`, { league: since(1986), cal: CAL }),
  land('AFG', 'Afghanistan', 'as', [[2012, 8]], `${times('Kabul', 3)}|Herat|Kandahar|Masar-e Scharif|Dschalalabad|Kundus|Ghazni|Bamiyan`, { league: since(2012), cal: CAL }),
  land('PRK', 'Nordkorea', 'as', [[1975, 12]], `${times('Pjöngjang', 5)}|Hamhŭng|Chŏngjin|Kaesŏng|Wŏnsan|Sinŭiju|Namp'o|Sariwŏn|Haeju|Kimch'aek|Kanggye`, { cal: CAL }),
  land('HKG', 'Hongkong', 'as', [[1975, 10]], `${times('Hongkong', 6)}|${times('Kowloon', 2)}|Sha Tin|Tsuen Wan|Tai Po|Yuen Long|Tuen Mun|Sham Shui Po`, { adj: 3 }),
  land('MAC', 'Macau', 'as', [[1975, 8], [2000, 10]], `${times('Macau', 7)}|Taipa|Coloane|Cotai|São Lourenço|Sé|Santo António|Nossa Senhora`, { cal: CAL }),
  land('TPE', 'Chinesisch Taipeh', 'as', [[1975, 8]], `${times('Taipeh', 3)}|Kaohsiung|Taichung|Tainan|Taoyuan|Hsinchu|Keelung|Chiayi|Pingtung`, { cal: CAL }),
  land('MNG', 'Mongolei', 'as', [[1975, 8], [2015, 10]], `${times('Ulaanbaatar', 6)}|Erdenet|Darchan|Tschoibalsan|Mörön|Chowd|Ölgii`, { cal: CAL }),
  land('THA', 'Thailand', 'as', [[1996, 12], [2007, 16], [2009, 18], [2019, 16]], `${times('Bangkok', 6)}|Buriram|Chonburi|Nonthaburi|Chiang Mai|Chiang Rai|Nakhon Ratchasima|Khon Kaen|Pattaya|Ratchaburi|Suphanburi|Udon Thani|Sukhothai|Rayong|Lamphun|Nakhon Pathom|Samut Prakan|Pathum Thani|Trat`, { league: since(1996), cal: [[1975, true], [2020, false]], adj: 3 }),
  land('MAS', 'Malaysia', 'as', [[1975, 10], [2004, 14], [2012, 12]], `${times('Kuala Lumpur', 2)}|Johor Bahru|Shah Alam|Kota Bharu|Kuala Terengganu|Ipoh|Alor Setar|Seremban|Melaka|George Town|Kuching|Kota Kinabalu|Kangar|Petaling Jaya|Kuantan|Sandakan|Miri|Sibu|Klang`, { cal: CAL, adj: 3 }),
  land('SIN', 'Singapur', 'as', [[1975, 10], [2007, 12], [2018, 8]], `${times('Singapur', 10)}|Jurong|Tampines|Woodlands|Hougang|Geylang`, { cal: CAL, adj: 1 }),
  land('IDN', 'Indonesien', 'as', [[1975, 14], [2008, 18]], `${times('Jakarta', 2)}|Bandung|Surabaya|Malang|Medan|Makassar|Semarang|Palembang|Yogyakarta|Denpasar|Padang|Pekanbaru|Samarinda|Balikpapan|Jayapura|Solo|Sleman|Bangkalan|Kediri|Tangerang|Bekasi`, { cal: [[1975, true], [2021, false]], adj: 4 }),
  land('PHI', 'Philippinen', 'as', [[2009, 10], [2017, 8]], `${times('Manila', 3)}|Cebu|Davao|Iloilo|Bacolod|Makati|Quezon City|Imus|Dumaguete|Zamboanga`, { league: since(2009), cal: CAL }),
  land('VIE', 'Vietnam', 'as', [[1980, 12], [2010, 14]], `${times('Hanoi', 3)}|${times('Ho-Chi-Minh-Stadt', 2)}|Hải Phòng|Đà Nẵng|Thanh Hóa|Nam Định|Quy Nhơn|Pleiku|Huế|Vinh|Thủ Dầu Một|Biên Hòa|Nha Trang|Cần Thơ|Hải Dương|Tân An`, { league: since(1980), cal: [[1975, true], [2023, false]], adj: 3 }),
  land('LAO', 'Laos', 'as', [[1990, 10]], `${times('Vientiane', 7)}|Luang Prabang|Savannakhet|Pakse|Thakhek|Xam Neua`, { league: since(1990), cal: CAL }),
  land('CAM', 'Kambodscha', 'as', [[1982, 10], [2010, 12]], `${times('Phnom Penh', 6)}|Siem Reap|Battambang|Sihanoukville|Kampong Cham|Takeo|Kampot|Svay Rieng|Prey Veng|Pursat`, { league: since(1982), cal: CAL }),
  land('MYA', 'Myanmar', 'as', [[1975, 12]], `${times('Yangon', 6)}|${times('Mandalay', 2)}|Naypyidaw|Mawlamyaing|Bago|Pathein|Taunggyi|Sittwe|Monywa|Myitkyina|Hpa-An`, { cal: CAL }),
  land('BRU', 'Brunei', 'as', [[1975, 8]], `${times('Bandar Seri Begawan', 6)}|Kuala Belait|Seria|Tutong|Bangar`),
  land('TLS', 'Osttimor', 'as', [[2015, 8]], `${times('Dili', 6)}|Baucau|Maliana|Suai|Lospalos|Liquiçá`, { league: since(2015), cal: CAL }),
  land('GUM', 'Guam', 'as', [[1996, 8]], `${times('Hagåtña', 2)}|Dededo|Tamuning|Yigo|Mangilao|Barrigada|Agana Heights|Sinajana|Santa Rita`, { league: since(1996) }),
  land('UZB', 'Usbekistan', 'as', [[1992, 18], [2000, 16], [2013, 14]], `${times('Taschkent', 4)}|Samarkand|Namangan|Andijon|Fargʻona|Buxoro|Qarshi|Nukus|Termiz|Jizzax|Navoiy|Olmaliq|Guliston|Urganch|Qoʻqon|Margʻilon|Bekobod|Shahrisabz|Chirchiq|Angren|Denov|Kattaqoʻrgʻon`, { league: since(1992), cal: CAL, adj: 1, prev: 'Sowjetunion' }),
  land('TJK', 'Tadschikistan', 'as', [[1992, 12], [2000, 10]], `${times('Duschanbe', 3)}|${times('Chudschand', 2)}|Kulob|Qurghonteppa|Istaravschan|Isfara|Tursunzoda|Panjakent|Hisor|Vahdat|Konibodom|Kofarnihon|Nurek|Rasht|Danghara`, { league: since(1992), cal: CAL, prev: 'Sowjetunion' }),
  land('TKM', 'Turkmenistan', 'as', [[1992, 10], [2000, 8]], `${times('Aşgabat', 4)}|Türkmenabat|Daşoguz|Mary|Balkanabat|Türkmenbaşy|Tejen|Serdar|Bayramaly|Gazojak|Magdanly|Baharly`, { league: since(1992), cal: CAL, prev: 'Sowjetunion' }),
  land('KGZ', 'Kirgistan', 'as', [[1992, 10], [2000, 8]], `${times('Bischkek', 4)}|${times('Osch', 2)}|Dschalalabat|Karakol|Tokmok|Naryn|Talas|Kant|Kara-Balta`, { league: since(1992), cal: CAL, prev: 'Sowjetunion' }),
];
