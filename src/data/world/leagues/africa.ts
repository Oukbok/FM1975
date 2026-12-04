// =============================================================================
// ERSTE LIGEN – Afrika (Länder ohne Kontinentalvereine). Exportländer mit schwächerer Liga
// als Nationalmannschaft (Senegal, Mali, Burkina Faso, Kap Verde) mit Abschlag, starke
// Vereinsländer (Sudan, Angola, Tansania, Libyen) mit Zuschlag. Quellen: docs/research/world-leagues.md.
// =============================================================================
import { land, since, times } from './helpers';
import type { LeagueDef } from './types';

const CAL = [[1975, true]] as [number, boolean][];

export const AFRICA_LEAGUES: LeagueDef[] = [
  land('SEN', 'Senegal', 'af', [[1975, 14]], `${times('Dakar', 5)}|Thiès|Saint-Louis|Rufisque|Kaolack|Ziguinchor|Touba|Mbour|Diourbel|Louga|Tambacounda|Kolda|Pikine|Guédiawaye`, { adj: -4 }),
  land('MLI', 'Mali', 'af', [[1975, 14], [2010, 16]], `${times('Bamako', 5)}|Ségou|Sikasso|Mopti|Kayes|Koutiala|Gao|Kati|Tombouctou|Kidal|San|Bougouni|Koulikoro|Nioro|Kita`, { cal: CAL, adj: -3 }),
  land('GAB', 'Gabun', 'af', [[1975, 14]], `${times('Libreville', 4)}|${times('Port-Gentil', 2)}|Franceville|Oyem|Moanda|Mouila|Lambaréné|Tchibanga|Koulamoutou|Makokou|Bitam|Lastoursville|Ntoum`, { adj: -2 }),
  land('TOG', 'Togo', 'af', [[1975, 14]], `${times('Lomé', 4)}|Sokodé|Kara|Kpalimé|Atakpamé|Dapaong|Tsévié|Aného|Bassar|Mango|Notsé|Tabligbo|Vogan|Badou`, { adj: -1 }),
  land('ZAM', 'Sambia', 'af', [[1975, 16], [2016, 18]], `${times('Lusaka', 3)}|${times('Ndola', 2)}|${times('Kitwe', 2)}|Kabwe|Chingola|Mufulira|Luanshya|Chililabombwe|Livingstone|Kasama|Chipata|Solwezi|Mansa|Kalulushi|Mazabuka|Kafue|Nchelenge|Mansa|Solwezi|Chipata|Mongu|Choma`, { cal: [[1975, true], [2018, false]], adj: 1 }),
  land('LBR', 'Liberia', 'af', [[1975, 10], [2000, 14]], `${times('Monrovia', 6)}|Gbarnga|Buchanan|Kakata|Harper|Zwedru|Voinjama|Ganta|Robertsport|Tubmanburg|Greenville|Sanniquellie|Bopolu|Cestos City|Fish Town`),
  land('GUI', 'Guinea', 'af', [[1975, 14]], `${times('Conakry', 5)}|Kankan|Kindia|Labé|Nzérékoré|Boké|Kamsar|Mamou|Siguiri|Faranah|Guéckédou|Kissidougou|Dubréka|Fria`, { adj: -2 }),
  land('BFA', 'Burkina Faso', 'af', [[1975, 14], [2005, 16]], `${times('Ouagadougou', 5)}|${times('Bobo-Dioulasso', 3)}|Koudougou|Banfora|Ouahigouya|Kaya|Tenkodogo|Fada N'Gourma|Dédougou|Dori|Gaoua|Réo|Gaoua|Koupéla|Pô|Djibo`, { adj: -4 }),
  land('BEN', 'Benin', 'af', [[1975, 14]], `${times('Cotonou', 3)}|${times('Porto-Novo', 2)}|Parakou|Abomey-Calavi|Djougou|Bohicon|Natitingou|Lokossa|Ouidah|Abomey|Kandi|Savalou|Malanville|Pobè`),
  land('NIG', 'Niger', 'af', [[1975, 14]], `${times('Niamey', 5)}|Zinder|Maradi|Agadez|Tahoua|Dosso|Arlit|Birni-N'Konni|Tillabéri|Diffa|Tessaoua|Gaya|Madaoua`),
  land('CPV', 'Kap Verde', 'af', [[1986, 10], [2010, 12]], `${times('Praia', 3)}|${times('Mindelo', 3)}|Santa Maria|Espargos|Assomada|Pedra Badejo|Porto Novo|Ribeira Grande|São Filipe|Tarrafal|Sal Rei`, { league: since(1986), adj: -6 }),
  land('GNB', 'Guinea-Bissau', 'af', [[1986, 12]], `${times('Bissau', 5)}|Bafatá|Gabú|Canchungo|Cacheu|Farim|Bolama|Mansôa|Catió|Bubaque|Quinhámel`, { league: since(1986), adj: -3 }),
  land('GAM', 'Gambia', 'af', [[1975, 12]], `${times('Banjul', 3)}|${times('Serekunda', 2)}|Brikama|Bakau|Farafenni|Lamin|Basse Santa Su|Soma|Brufut|Gunjur|Sukuta|Janjanbureh`, { adj: -2 }),
  land('SLE', 'Sierra Leone', 'af', [[1975, 14]], `${times('Freetown', 5)}|Bo|Kenema|Makeni|Koidu|Lunsar|Port Loko|Kabala|Waterloo|Kailahun|Magburaka|Pujehun|Bonthe`),
  land('MTN', 'Mauretanien', 'af', [[1975, 14]], `${times('Nouakchott', 5)}|${times('Nouadhibou', 2)}|Rosso|Kaédi|Zouérat|Kiffa|Atar|Néma|Sélibaby|Aleg|Boutilimit|Tidjikdja|Akjoujt|Aioun|Kaédi-Nord`, { adj: -2 }),
  land('CGO', 'Kongo', 'af', [[1975, 14], [2008, 18]], `${times('Brazzaville', 5)}|${times('Pointe-Noire', 3)}|Dolisie|Nkayi|Owando|Ouesso|Madingou|Impfondo|Sibiti|Mossendjo|Kinkala|Gamboma|Djambala|Ewo|Makoua|Mouyondzi|Loandjili|Talangaï`),
  land('CTA', 'Zentralafrikanische Republik', 'af', [[1975, 12]], `${times('Bangui', 5)}|Berbérati|Bimbo|Carnot|Bambari|Bouar|Bossangoa|Bria|Bangassou|Nola|Kaga-Bandoro`),
  land('CHA', 'Tschad', 'af', [[1975, 12]], `${times("N'Djamena", 5)}|Moundou|Sarh|Abéché|Kélo|Koumra|Pala|Am Timan|Bongor|Mongo|Doba`),
  land('EQG', 'Äquatorialguinea', 'af', [[1986, 12]], `${times('Malabo', 4)}|${times('Bata', 3)}|Ebebiyín|Mongomo|Aconibe|Evinayong|Luba|Añisok|Mbini|Riaba|Nsok|Mikomeseng|Cogo`, { league: since(1986) }),
  land('STP', 'São Tomé und Príncipe', 'af', [[1986, 10]], `${times('São Tomé', 4)}|Santo António|Trindade|Neves|Santana|Guadalupe|São João dos Angolares|Pantufo|Ribeira Afonso|Porto Alegre|Santo Amaro`, { league: since(1986) }),
  land('ANG', 'Angola', 'af', [[1980, 14], [2000, 16]], `${times('Luanda', 5)}|Benguela|Lobito|Huambo|Lubango|Malanje|Cabinda|Namibe|Uíge|Saurimo|Kuito|Sumbe|Soyo|Ondjiva|Dundo|Caxito`, { league: since(1980), cal: [[1975, true], [2018, false]], adj: 2 }),
  land('MOZ', 'Mosambik', 'af', [[1980, 14], [2000, 16]], `${times('Maputo', 4)}|Beira|Nampula|Matola|Chimoio|Quelimane|Tete|Lichinga|Pemba|Xai-Xai|Inhambane|Nacala|Maxixe|Gurué|Moatize|Montepuez|Angoche|Cuamba|Manica`, { league: since(1980), cal: CAL }),
  land('ZIM', 'Simbabwe', 'af', [[1980, 16], [2010, 18]], `${times('Harare', 5)}|${times('Bulawayo', 3)}|Mutare|Gweru|Kwekwe|Kadoma|Masvingo|Chinhoyi|Hwange|Zvishavane|Bindura|Marondera|Chitungwiza|Ngezi|Triangle|Chegutu|Kariba|Rusape|Beitbridge|Gokwe`, { league: since(1980), cal: CAL }),
  land('MWI', 'Malawi', 'af', [[1975, 14], [2005, 16]], `${times('Blantyre', 4)}|${times('Lilongwe', 3)}|Mzuzu|Zomba|Karonga|Kasungu|Mangochi|Salima|Dedza|Nkhotakota|Balaka|Chitipa|Mzimba|Ntcheu|Mchinji|Rumphi|Liwonde`, { cal: CAL }),
  land('TAN', 'Tansania', 'af', [[1975, 16]], `${times('Daressalam', 4)}|Sansibar|Arusha|Mwanza|Dodoma|Mbeya|Morogoro|Tanga|Moshi|Kigoma|Tabora|Shinyanga|Songea|Musoma|Iringa|Mtwara|Bukoba`, { adj: 2 }),
  land('KEN', 'Kenia', 'af', [[1975, 16], [2008, 18]], `${times('Nairobi', 6)}|${times('Mombasa', 2)}|Kisumu|Nakuru|Thika|Kakamega|Eldoret|Machakos|Nyeri|Kericho|Bungoma|Murang'a|Embu|Kitale|Homa Bay|Malindi`, { cal: [[1975, true], [2018, false]] }),
  land('UGA', 'Uganda', 'af', [[1975, 16]], `${times('Kampala', 6)}|Jinja|Mbarara|Gulu|Mbale|Masaka|Entebbe|Lira|Soroti|Arua|Hoima|Fort Portal|Kasese|Wakiso`),
  land('ETH', 'Äthiopien', 'af', [[1975, 14], [2010, 16]], `${times('Addis Abeba', 5)}|Dire Dawa|Hawassa|Bahir Dar|Mek'ele|Adama|Gondar|Dessie|Jimma|Harar|Hossana|Arba Minch|Wolaita Sodo|Shashemene|Debre Markos|Shashemene|Nekemte|Asosa`, { adj: 1 }),
  land('SUD', 'Sudan', 'af', [[1975, 14], [2000, 18]], `${times('Omdurman', 3)}|${times('Khartum', 3)}|Port Sudan|Wad Madani|Kassala|El Obeid|Atbara|El Fasher|Nyala|Kosti|Gedaref|Dongola|Sennar|Rabak|Atbara|Dongola|Kosti|Gedaref|Kassala|El-Obeid`, { cal: CAL, adj: 3 }),
  land('SSD', 'Südsudan', 'af', [[2012, 10]], `${times('Juba', 4)}|Wau|Malakal|Yei|Aweil|Bor|Rumbek|Torit|Yambio|Kuajok`, { league: since(2012), cal: CAL }),
  land('ERI', 'Eritrea', 'af', [[1994, 10]], `${times('Asmara', 5)}|Keren|Massawa|Assab|Mendefera|Barentu|Adi Keyh|Dekemhare`, { league: since(1994), cal: CAL }),
  land('DJI', 'Dschibuti', 'af', [[1994, 10]], `${times('Dschibuti', 6)}|Ali Sabieh|Tadjoura|Dikhil|Obock|Arta|Holhol`, { league: since(1994) }),
  land('SOM', 'Somalia', 'af', [[1975, 10]], `${times('Mogadischu', 5)}|Hargeysa|Kismayo|Baidoa|Beledweyne|Galkayo|Bosaso|Marka|Jowhar|Berbera`, { cal: CAL }),
  land('RWA', 'Ruanda', 'af', [[1975, 14], [2005, 16]], `${times('Kigali', 5)}|Butare|Gisenyi|Ruhengeri|Kibuye|Rwamagana|Muhanga|Nyagatare|Kayonza|Cyangugu|Nyanza|Byumba|Kirehe|Gicumbi|Ruhango|Rubavu|Nyamata|Musanze`),
  land('BDI', 'Burundi', 'af', [[1975, 14], [2005, 16]], `${times('Bujumbura', 6)}|Gitega|Ngozi|Muyinga|Rumonge|Kayanza|Bururi|Makamba|Muramvya|Cibitoke|Rutana|Kirundo|Bubanza|Karuzi`),
  land('MAD', 'Madagaskar', 'af', [[1975, 14], [2010, 16]], `${times('Antananarivo', 5)}|${times('Toamasina', 2)}|Mahajanga|Fianarantsoa|Antsirabe|Toliara|Antsiranana|Ambatondrazaka|Morondava|Manakara|Sambava|Moramanga|Fort-Dauphin|Nosy Be`, { cal: CAL }),
  land('MRI', 'Mauritius', 'af', [[1975, 10]], `${times('Port Louis', 3)}|Curepipe|Quatre Bornes|Vacoas|Rose Hill|Mahébourg|Pamplemousses|Flacq|Triolet|Grand Baie|Rivière du Rempart`),
  land('SEY', 'Seychellen', 'af', [[1986, 10]], `${times('Victoria', 6)}|Anse Boileau|Beau Vallon|Baie Lazare|Takamaka|Praslin|La Digue|Anse Royale`, { league: since(1986), cal: CAL }),
  land('COM', 'Komoren', 'af', [[2005, 12]], `${times('Moroni', 3)}|Mutsamudu|Fomboni|Mitsamiouli|Domoni|Ouani|Iconi|Mbéni|Foumbouni|Sima|Mitsoudjé|Nioumachoua|Moya`, { league: since(2005) }),
  land('NAM', 'Namibia', 'af', [[1990, 16]], `${times('Windhoek', 6)}|Walvis Bay|Swakopmund|Oshakati|Rundu|Keetmanshoop|Otjiwarongo|Tsumeb|Rehoboth|Gobabis|Katima Mulilo|Ondangwa|Okahandja|Grootfontein|Lüderitz`, { league: since(1990) }),
  land('BOT', 'Botswana', 'af', [[1975, 16]], `${times('Gaborone', 5)}|${times('Francistown', 2)}|Molepolole|Selebi-Phikwe|Maun|Serowe|Kanye|Mahalapye|Mochudi|Lobatse|Palapye|Jwaneng|Orapa|Tlokweng`),
  land('LES', 'Lesotho', 'af', [[1975, 14]], `${times('Maseru', 6)}|Teyateyaneng|Mafeteng|Hlotse|Mohale's Hoek|Maputsoe|Quthing|Butha-Buthe|Mokhotlong|Qacha's Nek|Thaba-Tseka|Roma`),
  land('SWZ', 'Eswatini', 'af', [[1975, 12], [2000, 14]], `${times('Mbabane', 3)}|${times('Manzini', 3)}|Big Bend|Nhlangano|Siteki|Piggs Peak|Simunye|Matsapha|Mhlume|Hlathikulu|Lavumisa|Ezulwini|Mankayane|Sidvokodvo|Tshaneni|Ngwenya`),
  land('LBY', 'Libyen', 'af', [[1975, 16]], `${times('Tripolis', 5)}|${times('Bengasi', 3)}|Misrata|Zawiya|Sabha|Tobruk|al-Baida|Derna|Sirte|Zliten|Gharyan|al-Chums|Adschdabiya`, { adj: 2 }),
];
