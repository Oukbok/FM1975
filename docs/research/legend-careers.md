# Laufbahnen der Starspieler (Recherche 12/2026)

Wunsch Pascal 6.12.2026: Jeder Starspieler hat vorab eingetragene Stationen (Wechsel, Datum,
Ablöse, Leihen, Jugend), damit jedes Startjahr realistische Kader hat. Ab Spielstart gelten
spätere echte Wechsel nicht mehr. Daten im Spiel: `src/data/legends/careers{Ger,Europe,World}.ts`
(Kurzform `parseCareer` in `career.ts`), Spiellogik `game/legendCareer.ts`, im Editor editierbar.

**Echte Namen nur in dieser Datei.** Im Spiel stehen nur Kennungen und Vereins-IDs.

## Vorgehen

1. Quelle: Transferhistorie je Spieler bei Transfermarkt (nur gelesen, Seite im eingebauten
   Browser, `ceapi/transferHistory/list/<Spieler-ID>`). Ablöse in Euro wie dort angegeben.
2. Spieler gefunden über die Schnellsuche mit echtem Namen, bestätigt über das **Geburtsdatum**
   (Profilseite). Bei Spitznamen (Zico, Kaká …) zweite Suche über andere Schreibweisen,
   gleiches Geburtsjahr und Tag/Monat oder Namensähnlichkeit.
3. Vereine über die Transfermarkt-Vereins-ID auf Spiel-IDs abgebildet (Tabelle unten).
   Jugend- und Reserveteams („… U19“, „… II“, „… Jgd.“) zählen zum Stammverein (Kürzel-Liste
   `__SN` im Skript, z. B. „B. München“ → `muc`). Vereine, die es im Spiel nicht gibt, fallen weg.
4. Bereinigung: Monat/Tag „00“ → 1. Juli bzw. 1. des Monats; Leihe als erste Station → fester
   Verein; „Rückkehr“ nur direkt nach einer Leihe; gleiche Tage in der Reihenfolge Rückkehr,
   Wechsel, Leihe; aufeinanderfolgende gleiche Vereine zusammengefasst (Jugend → Profi bleibt);
   Leihe mit anschließendem Kauf = ein Wechsel; nur Jugendstationen → Profistation mit 17 ergänzt.
5. Handkorrekturen: Romário Karriereende 2008 (kurzes Comeback 2024 weggelassen), Neuville
   ohne Locarno (Verein nicht im Spiel), Dunga und Pato Jugend Internacional statt Inter, Bebeto Jugend Flamengo statt Setúbal
   (Namensgleichheit „Vitória“), Spitznamen über Zweitsuche (Lauren, Leandro, El-Hadji Diouf).
6. Prüfung: `npm run test:careers` (alle Stationen gültig: Datum, Vereins-ID, Alter 5–50).

## Stand

Alle 610 Einträge mit Laufbahn. Belloumi (nur algerische Vereine, nicht im Spiel) wurde auf Wunsch
Pascal 6.12.2026 durch Heinz Hermann (Schweiz, Jahrgang 1958, Mittelfeld) ersetzt. Einige Laufbahnen beginnen erst mit dem ersten
Verein im Spiel (z. B. Hong Myung-bo 2003, Kim Min-jae 2021); davor gelten die üblichen Regeln.

## Zuordnung Transfermarkt-Vereins-ID → Spiel-ID

- 1 → `s_saa` · 2 → `kai` · 3 → `kln` · 4 → `s_nue` · 5 → `ita-mailand-rot-schwarz` · 6 → `tur-adana-orange`
- 8 → `n_aac` · 10 → `n_bie` · 11 → `eng-london-rot` · 12 → `ita-rom-rot-gelb` · 13 → `esp-madrid-rot-weiss` · 14 → `aut-wien-violett`
- 15 → `n_lev` · 16 → `n_dor` · 18 → `mgl` · 19 → `ita-brescia` · 20 → `tur-bursa` · 21 → `ddr-chemnitz`
- 22 → `eng-derby` · 23 → `bra` · 24 → `fra` · 26 → `sui-basel` · 27 → `muc` · 28 → `muc`
- 29 → `eng-liverpool-blau` · 30 → `ddr-rostock` · 31 → `eng-liverpool-rot` · 33 → `gel` · 36 → `tur-istanbul-gelb-blau` · 38 → `dus`
- 39 → `s_mai` · 40 → `fra-bordeaux` · 41 → `ham` · 42 → `han` · 44 → `ber` · 45 → `ber`
- 46 → `ita-mailand-blau-schwarz` · 48 → `kar` · 52 → `dui` · 58 → `bel-bruessel-lila` · 60 → `h_fre` · 61 → `sui-genf-granat`
- 62 → `cze-prag-rot-weiss` · 64 → `ger-elversberg` · 71 → `s_stk` · 72 → `s_muc` · 79 → `s_vfb` · 80 → `boc`
- 82 → `h_wob` · 85 → `s_man` · 86 → `bre` · 88 → `pol-lodz-rot` · 95 → `n_lev` · 102 → `s_vfb`
- 107 → `off` · 113 → `ddr-jena` · 114 → `tur-istanbul-schwarz-weiss` · 116 → `sui-aarau` · 121 → `rus-moskau-blau` · 122 → `aut-graz-schwarz-weiss`
- 124 → `sco-glasgow-blau` · 129 → `ddr-dresden` · 130 → `ita-parma` · 131 → `esp-barcelona` · 141 → `tur-istanbul-gelb-rot` · 142 → `esp-saragossa`
- 144 → `cro-rijeka` · 148 → `eng-london-nord` · 150 → `esp-sevilla-gruen-weiss` · 151 → `kai` · 159 → `srb-belgrad-rot` · 161 → `w_ct_uae_wah`
- 162 → `fra-monaco` · 164 → `eng-blackburn` · 167 → `s_aug` · 171 → `esp-murcia` · 172 → `bel-charleroi` · 175 → `nor-oslo-rot`
- 180 → `eng-southampton` · 184 → `w_ct_per_ali` · 187 → `ddr-magdeburg` · 189 → `w_ct_arg_boc` · 190 → `den-kopenhagen` · 192 → `ned-kerkrade`
- 197 → `cze-prag-rot` · 199 → `w_ct_bra_cor` · 200 → `ned-utrecht` · 202 → `ned-groningen` · 204 → `bel-lier` · 206 → `den-kopenhagen-gelb`
- 208 → `bul-sofia-rot` · 209 → `w_ct_arg_riv` · 210 → `w_ct_bra_gre` · 211 → `n_lev` · 218 → `w_ct_usa_sjo` · 221 → `w_ct_bra_san`
- 222 → `ddr-berlin-ost` · 232 → `rus-moskau-rot-weiss` · 234 → `ned-rotterdam` · 236 → `esp-logrono` · 237 → `esp-palma` · 238 → `pol-posen`
- 244 → `fra-marseille` · 252 → `ita-genua-rot-blau` · 255 → `pol-warschau-gruen` · 256 → `pol-lodz-weiss` · 257 → `sui-st-gallen` · 260 → `sui-zuerich`
- 265 → `gre-athen-gruen` · 273 → `fra-rennes` · 276 → `ita-verona-gelb-blau` · 279 → `hun-budapest-gruen` · 281 → `eng-manchester-blau` · 282 → `yug-sarajevo-weinrot`
- 288 → `w_ct_arg_est` · 289 → `eng-sunderland` · 290 → `fra-auxerre` · 294 → `por-lissabon-rot` · 301 → `rou-bukarest-rot-blau` · 306 → `ned-heerenveen`
- 312 → `rou-bukarest-rot-weiss` · 317 → `ned-enschede` · 321 → `sui-sitten` · 327 → `cro-osijek` · 328 → `h_neu` · 330 → `w_ct_bra_cam`
- 332 → `ita-bari` · 333 → `w_ct_arg_lan` · 336 → `por-lissabon-gruen` · 337 → `eng-birmingham-blau` · 338 → `urs-kiew` · 339 → `ukr-dnipro`
- 347 → `fra-metz` · 349 → `eng-barnsley` · 350 → `eng-sheffield-rot-weiss` · 352 → `eng-swindon` · 354 → `bel-mechelen` · 355 → `eng-bolton`
- 358 → `eng-london-suedost` · 366 → `esp-valladolid` · 367 → `esp-madrid-vallecas` · 368 → `esp-sevilla-weiss-rot` · 370 → `sco-aberdeen` · 371 → `sco-glasgow-gruen`
- 377 → `cze-ostrava` · 379 → `eng-london-ost` · 380 → `ita-salerno` · 383 → `ned-eindhoven` · 384 → `ned-maastricht` · 395 → `aut-linz-blau-weiss`
- 398 → `ita-rom-himmelblau` · 399 → `eng-leeds` · 403 → `ned-tilburg` · 404 → `ned-den-bosch` · 405 → `eng-birmingham-weinrot` · 408 → `ita-ascoli`
- 409 → `aut-salzburg` · 410 → `ita-udine` · 413 → `aut-linz-schwarz-weiss` · 415 → `fra-toulouse` · 416 → `ita-turin-granat` · 417 → `fra-nizza`
- 418 → `esp-madrid-weiss` · 419 → `cro-zagreb` · 428 → `pol-zabrze` · 430 → `ita-florenz` · 432 → `w_ct_usa_chi` · 443 → `den-vejle`
- 447 → `cro-split` · 449 → `tur-trabzon` · 450 → `cze-prag-gelb-rot` · 452 → `sui-bern` · 458 → `ita-palermo` · 459 → `s_hom`
- 466 → `eng-preston` · 468 → `ned-rotterdam-spangen` · 475 → `bel-sint-truiden` · 494 → `fra-toulon` · 496 → `swe-malmoe` · 498 → `bel-lokeren`
- 499 → `ned-arnheim` · 500 → `ned-helmond` · 504 → `sui-zuerich-blau-weiss` · 506 → `ita-turin-schwarz-weiss` · 510 → `sui-chiasso` · 511 → `sco-dundee-blau`
- 512 → `eng-stoke` · 520 → `bel-bruegge-gruen-schwarz` · 527 → `sui-lausanne` · 533 → `ger-hoffenheim` · 537 → `w_ct_bra_bot` · 540 → `svk-bratislava`
- 566 → `bel-ekeren` · 567 → `bel-beerschot` · 583 → `fra-paris` · 585 → `w_ct_bra_spf` · 589 → `tur-antalya` · 595 → `fra-bastia`
- 596 → `w_ct_jpn_gam` · 601 → `bel-kortrijk` · 603 → `eng-cardiff` · 607 → `ita-venedig` · 609 → `w_ct_bra_cru` · 610 → `ned-amsterdam`
- 614 → `w_ct_bra_flm` · 618 → `fra-saint-etienne` · 621 → `esp-bilbao` · 623 → `w_ct_usa_nyr` · 625 → `sui-neuenburg` · 631 → `eng-london-west`
- 641 → `eng-middlesbrough` · 642 → `ned-doetinchem` · 643 → `ned-haarlem` · 646 → `w_ct_usa_tam` · 648 → `esp-teneriffa` · 649 → `hun-szombathely`
- 656 → `w_ct_qat_sad` · 660 → `urs-donezk` · 667 → `fra-strassburg` · 669 → `srb-belgrad-schwarz-weiss` · 677 → `eng-ipswich` · 679 → `w_ct_bra_cap`
- 681 → `esp-san-sebastian` · 683 → `gre-piraeus` · 687 → `nor-molde` · 697 → `cze-liberec` · 698 → `eng-bristol-rot` · 699 → `swe-helsingborg`
- 703 → `eng-nottingham-rot` · 704 → `ita-foggia` · 709 → `hun-budapest-rot-schwarz` · 714 → `esp-barcelona-blau-weiss` · 720 → `por-porto` · 738 → `fra-le-havre`
- 749 → `ita-empoli` · 750 → `fra-sochaux` · 752 → `s_bay` · 759 → `pol-breslau` · 762 → `eng-newcastle` · 786 → `cyp-limassol-gelb-blau`
- 800 → `ita-bergamo` · 801 → `swe-goeteborg-blau` · 814 → `cze-teplice` · 826 → `fra-lens` · 828 → `w_ct_jpn_ura` · 839 → `ita-perugia`
- 855 → `fra-guingamp` · 861 → `w_ct_uru_pen` · 862 → `ita-verona-chievo` · 865 → `den-herning` · 866 → `w_ct_uru_nac` · 873 → `eng-london-sued`
- 892 → `cze-prag-zizkov` · 895 → `fra-cannes` · 897 → `esp-la-coruna` · 903 → `sco-edinburgh-gruen` · 918 → `cro-zapresic` · 931 → `eng-london-suedwest`
- 932 → `rus-moskau-rot-gruen` · 937 → `w_ct_jpn_jub` · 940 → `esp-vigo` · 941 → `cze-pilsen` · 964 → `rus-sankt-petersburg` · 968 → `bel-westerlo`
- 969 → `fra-montpellier` · 978 → `w_ct_bra_vas` · 983 → `ger-hoffenheim` · 984 → `eng-west-bromwich` · 985 → `eng-manchester-rot` · 988 → `eng-oxford`
- 989 → `eng-bournemouth` · 990 → `eng-coventry` · 991 → `eng-milton-keynes` · 995 → `fra-nantes` · 1003 → `eng-leicester` · 1005 → `ita-lecce`
- 1006 → `mgl` · 1007 → `rou-craiova` · 1010 → `eng-watford` · 1020 → `eng-portsmouth` · 1022 → `w_ct_jpn_cer` · 1023 → `w_ct_bra_pal`
- 1025 → `ita-bologna` · 1028 → `eng-london-bermondsey` · 1029 → `w_ct_arg_vel` · 1030 → `w_ct_arg_arj` · 1032 → `eng-reading` · 1035 → `eng-sheffield-blau-weiss`
- 1037 → `w_ct_chi_uch` · 1038 → `ita-genua-blau-weiss` · 1039 → `eng-london-blau-weiss` · 1041 → `fra-lyon` · 1045 → `eng-nottingham-schwarz-weiss` · 1047 → `ita-como`
- 1049 → `esp-valencia` · 1050 → `esp-villarreal` · 1057 → `nor-bryne` · 1061 → `w_ct_usa_lag` · 1062 → `w_ct_jpn_shi` · 1066 → `w_ct_jpn_nag`
- 1073 → `bel-beveren` · 1082 → `fra-lille` · 1084 → `esp-malaga` · 1085 → `por-setubal` · 1087 → `esp-salamanca` · 1091 → `gre-saloniki`
- 1095 → `fra-troyes` · 1096 → `bel-antwerpen` · 1098 → `eng-stockport` · 1105 → `ita-ravenna` · 1108 → `esp-vitoria` · 1112 → `eng-wrexham`
- 1114 → `w_ct_ksa_hil` · 1123 → `eng-norwich` · 1147 → `fra-ajaccio` · 1148 → `eng-london-brentford` · 1150 → `eng-london-leyton` · 1154 → `fra-saint-ouen`
- 1159 → `fra-nancy` · 1160 → `fra-nimes` · 1161 → `fra-niort` · 1162 → `fra-caen` · 1164 → `fra-le-mans` · 1165 → `fra-martigues`
- 1175 → `fra-chateauroux` · 1184 → `bel-winterslag` · 1189 → `irl-dublin-inchicore` · 1210 → `ita-livorno` · 1214 → `w_ct_par_cer` · 1220 → `eng-carlisle`
- 1234 → `w_ct_arg_ind` · 1237 → `eng-brighton` · 1244 → `esp-leganes` · 1264 → `tur-malatya` · 1269 → `ned-zwolle` · 1274 → `nor-baerum`
- 1286 → `w_ct_arg_nob` · 1306 → `w_ct_uru_dan` · 1321 → `cze-budejovice` · 1385 → `ita-modena` · 1386 → `ita-reggio-calabria` · 1388 → `ita-ancona`
- 1390 → `ita-cagliari` · 1408 → `ita-piacenza` · 1418 → `w_ct_arg_cen` · 1421 → `fra-reims` · 1423 → `fra-valenciennes` · 1426 → `ned-venlo`
- 1429 → `ita-cesena` · 1435 → `ned-deventer` · 1436 → `por-aveiro` · 1444 → `w_ct_arg_rac` · 1450 → `w_ct_per_scr` · 1454 → `ddr-chemnitz`
- 1461 → `kln` · 1462 → `muc` · 1463 → `gel` · 1464 → `n_dor` · 1519 → `sco-dundee` · 1531 → `esp-elche`
- 1532 → `esp-albacete` · 1533 → `esp-eibar` · 1774 → `fra-mulhouse` · 1775 → `w_ct_arg_slo` · 1894 → `den-hvidovre` · 2036 → `ger-heidenheim`
- 2079 → `gre-veria` · 2082 → `aut-krems` · 2150 → `w_ct_uae_ain` · 2239 → `ita-cremona` · 2251 → `ita-treviso` · 2282 → `bel-bruegge`
- 2288 → `eng-swansea` · 2293 → `tur-konya` · 2331 → `ita-avellino` · 2350 → `w_ct_col_mil` · 2364 → `aut-wien-blau-gelb` · 2407 → `w_ct_mex_mty`
- 2410 → `rus-moskau-rot-blau` · 2420 → `por-guimaraes` · 2425 → `por-vila-do-conde` · 2431 → `por-amadora` · 2433 → `w_ct_chi_col` · 2440 → `w_ct_usa_dcu`
- 2441 → `gre-athen-gelb` · 2444 → `aut-innsbruck` · 2448 → `esp-gijon` · 2462 → `w_ct_bra_flu` · 2463 → `tur-adapazari` · 2464 → `esp-barcelona`
- 2470 → `esp-barcelona` · 2497 → `esp-oviedo` · 2502 → `esp-castellon` · 2517 → `s_vfb` · 2521 → `por-alverca` · 2557 → `w_ct_rsa_orl`
- 2573 → `yug-sarajevo-blau` · 2581 → `ita-mantua` · 2618 → `fra-ales` · 2639 → `por-leiria` · 2655 → `ita-vicenza` · 2662 → `aut-st-poelten`
- 2675 → `gre-korydallos` · 2698 → `rus-kasan` · 2700 → `rus-machatschkala` · 2760 → `sco-glasgow-rot-gelb` · 2778 → `den-farum` · 2790 → `sui-lugano`
- 2805 → `eng-wycombe` · 2817 → `nor-drammen` · 2843 → `swe-sundsvall` · 2844 → `swe-norrkoeping` · 2867 → `esp-huelva` · 2868 → `esp-madrid-weiss`
- 2919 → `ita-monza` · 2921 → `ita-pescara` · 2936 → `w_ct_civ_afs` · 2961 → `nor-moss` · 2963 → `eng-burton` · 2964 → `eng-scunthorpe`
- 2973 → `bel-molenbeek` · 2977 → `bel-roeselare` · 3008 → `eng-hull` · 3037 → `ita-padua` · 3057 → `bel-luettich` · 3159 → `bel-luettich-rot-blau`
- 3161 → `fra-tours` · 3183 → `w_ct_chn_shn` · 3205 → `tur-kayseri` · 3229 → `w_ct_qat_ray` · 3265 → `por-espinho` · 3267 → `por-leca`
- 3302 → `esp-almeria` · 3308 → `gre-elefsina` · 3318 → `fra-paris-himmelblau` · 3326 → `por-fafe` · 3368 → `esp-valencia-blau-rot` · 3391 → `gre-kavala`
- 3426 → `den-esbjerg` · 3522 → `ita-la-spezia` · 3529 → `w_ct_cmr_ton` · 3631 → `w_ct_mex_ame` · 3679 → `esp-madrid-rot-weiss` · 3709 → `esp-getafe`
- 3828 → `w_ct_jpn_yfm` · 3840 → `tur-adana-blau` · 3891 → `w_ct_civ_ase` · 3911 → `fra-brest` · 3958 → `w_ct_jpn_vis` · 4035 → `w_ct_mex_pac`
- 4083 → `ita-crotone` · 4172 → `ita-pisa` · 4271 → `ita-triest` · 4835 → `w_ct_usa_nyc` · 4941 → `w_ct_mex_leo` · 5107 → `cro-zagreb-weiss`
- 5242 → `eng-manchester-rot` · 5621 → `ita-reggio-emilia` · 5648 → `esp-tarragona` · 5662 → `w_ct_mex_pue` · 5679 → `eng-london-rot` · 6195 → `ita-neapel`
- 6297 → `w_ct_qat_gha` · 6326 → `fra-paris` · 6600 → `w_ct_bra_int` · 6631 → `w_ct_jpn_fct` · 6692 → `ita-novara` · 6711 → `w_ct_mex_gua`
- 6767 → `esp-madrid-weiss` · 6890 → `tur-istanbul-basaksehir` · 7006 → `w_ct_aus_mvi` · 7055 → `w_ct_mex_tig` · 7633 → `w_ct_mex_unam` · 7732 → `w_ct_ksa_ett`
- 8023 → `w_ct_ksa_itt` · 8054 → `w_ct_aus_syd` · 8172 → `w_ct_col_anc` · 8512 → `fra-paris` · 8590 → `w_ct_mex_atl` · 8718 → `w_ct_bra_spt`
- 8817 → `ned-amsterdam` · 9251 → `eng-manchester-rot` · 9636 → `w_ct_usa_sea` · 9840 → `w_ct_ksa_shb` · 10010 → `w_ct_bra_bah` · 10484 → `tur-istanbul-kasimpasa`
- 10870 → `w_ct_bra_for` · 10948 → `w_ct_chn_gua` · 10958 → `ita-mailand-rot-schwarz` · 11914 → `lux-differdingen` · 11976 → `lux-esch-rot-weiss` · 12321 → `esp-girona`
- 15541 → `w_ct_uae_sha` · 16795 → `esp-granada` · 18487 → `w_ct_ksa_ahl` · 18544 → `w_ct_ksa_nas` · 23826 → `ger-leipzig-rot` · 26091 → `w_ct_qat_duh`
- 27190 → `w_ct_chn_sip` · 28095 → `rus-ufa` · 36100 → `w_ct_aus_wsw` · 40058 → `w_ct_usa_nyh` · 41101 → `ita-turin-schwarz-weiss` · 41274 → `bel-beerschot`
- 44822 → `esp-san-sebastian` · 46736 → `bel-winterslag` · 51828 → `w_ct_usa_lfc` · 63954 → `esp-barcelona` · 69261 → `w_ct_usa_mia` · 82297 → `fra-monaco`

## Spieler

| Kennung | Name | Name bei Transfermarkt | Geburt | Transfermarkt | Laufbahn |
|---|---|---|---|---|---|
| `adamstone` | Tony Adams | Tony Adams | 1966-10-10 | [28238](https://www.transfermarkt.de/x/profil/spieler/28238) | ja |
| `adebimpe` | Karim Adeyemi | Karim Adeyemi | 2002-01-18 | [496094](https://www.transfermarkt.de/x/profil/spieler/496094) | ja |
| `aguerrido` | Sergio Agüero | Sergio Agüero | 1988-06-02 | [26399](https://www.transfermarkt.de/x/profil/spieler/26399) | ja |
| `aimarino` | Pablo Aimar | Pablo Aimar | 1979-11-03 | [3411](https://www.transfermarkt.de/x/profil/spieler/3411) | ja |
| `akeloo` | Nathan Aké | Nathan Aké | 1995-02-18 | [177476](https://www.transfermarkt.de/x/profil/spieler/177476) | ja |
| `albaredes` | Jordi Alba | Jordi Alba | 1989-03-21 | [69751](https://www.transfermarkt.de/x/profil/spieler/69751) | ja |
| `aleixandre` | Éder Aleixo | Éder | 1957-05-25 | [135371](https://www.transfermarkt.de/x/profil/spieler/135371) | ja |
| `alemaozinho` | Ricardo Rogério Alemão | Alemão | 1961-11-22 | [117634](https://www.transfermarkt.de/x/profil/spieler/117634) | ja |
| `alexanderabbott` | Trent Alexander-Arnold | Trent Alexander-Arnold | 1998-10-07 | [314353](https://www.transfermarkt.de/x/profil/spieler/314353) | ja |
| `allisonade` | Dele Alli | Dele Alli | 1996-04-11 | [207929](https://www.transfermarkt.de/x/profil/spieler/207929) | ja |
| `allroggen` | Klaus Allofs | Klaus Allofs | 1956-12-05 | [13761](https://www.transfermarkt.de/x/profil/spieler/13761) | ja |
| `alonsoarena` | Xabi Alonso | Xabi Alonso | 1981-11-25 | [7476](https://www.transfermarkt.de/x/profil/spieler/7476) | ja |
| `alvarenga` | Dani Alves | Dani Alves | 1983-05-06 | [15951](https://www.transfermarkt.de/x/profil/spieler/15951) | ja |
| `ambrogetti` | Massimo Ambrosini | Massimo Ambrosini | 1977-07-29 | [5818](https://www.transfermarkt.de/x/profil/spieler/5818) | ja |
| `amorosini` | Manuel Amoros | Manuel Amoros | 1962-02-01 | [101108](https://www.transfermarkt.de/x/profil/spieler/101108) | ja |
| `andergren` | Patrik Andersson | Patrik Andersson | 1971-08-18 | [191](https://www.transfermarkt.de/x/profil/spieler/191) | ja |
| `anelkasse` | Nicolas Anelka | Nicolas Anelka | 1979-03-14 | [3226](https://www.transfermarkt.de/x/profil/spieler/3226) | ja |
| `araucano` | Denílson Araújo | Denilson | 1977-08-24 | [7660](https://www.transfermarkt.de/x/profil/spieler/7660) | ja |
| `arnesgaard` | Frank Arnesen | Frank Arnesen | 1956-09-30 | [116128](https://www.transfermarkt.de/x/profil/spieler/116128) | ja |
| `artetxeberri` | Mikel Arteta | Mikel Arteta | 1982-03-26 | [7451](https://www.transfermarkt.de/x/profil/spieler/7451) | ja |
| `augstaller` | Klaus Augenthaler | Klaus Augenthaler | 1957-09-26 | [85968](https://www.transfermarkt.de/x/profil/spieler/85968) | ja |
| `bachwaldner` | Guido Buchwald | Guido Buchwald | 1961-01-24 | [79561](https://www.transfermarkt.de/x/profil/spieler/79561) | ja |
| `baggiani` | Roberto Baggio | Roberto Baggio | 1967-02-18 | [4153](https://www.transfermarkt.de/x/profil/spieler/4153) | ja |
| `baggiolini` | Dino Baggio | Dino Baggio | 1971-07-24 | [5843](https://www.transfermarkt.de/x/profil/spieler/5843) | ja |
| `baldeiro` | Alejandro Balde | Alejandro Balde | 2003-10-18 | [636688](https://www.transfermarkt.de/x/profil/spieler/636688) | ja |
| `balesworth` | Gareth Bale | Gareth Bale | 1989-07-16 | [39381](https://www.transfermarkt.de/x/profil/spieler/39381) | ja |
| `ballacher` | Michael Ballack | Michael Ballack | 1976-09-26 | [63](https://www.transfermarkt.de/x/profil/spieler/63) | ja |
| `balottoni` | Mario Balotelli | Mario Balotelli | 1990-08-12 | [45146](https://www.transfermarkt.de/x/profil/spieler/45146) | ja |
| `barcelon` | Bradley Barcola | Bradley Barcola | 2002-09-02 | [708265](https://www.transfermarkt.de/x/profil/spieler/708265) | ja |
| `barellini` | Nicolò Barella | Nicolò Barella | 1997-02-07 | [255942](https://www.transfermarkt.de/x/profil/spieler/255942) | ja |
| `baresini` | Franco Baresi | Franco Baresi | 1960-05-08 | [42049](https://www.transfermarkt.de/x/profil/spieler/42049) | ja |
| `barnesley` | John Barnes | John Barnes | 1963-11-07 | [87436](https://www.transfermarkt.de/x/profil/spieler/87436) | ja |
| `barovsky` | Milan Baroš | Milan Baros | 1981-10-28 | [3216](https://www.transfermarkt.de/x/profil/spieler/3216) | ja |
| `bartheuil` | Fabien Barthez | Fabien Barthez | 1971-06-28 | [3289](https://www.transfermarkt.de/x/profil/spieler/3289) | ja |
| `bastelen` | Marco van Basten | Marco van Basten | 1964-10-31 | [74471](https://www.transfermarkt.de/x/profil/spieler/74471) | ja |
| `bastonelli` | Alessandro Bastoni | Alessandro Bastoni | 1999-04-13 | [315853](https://www.transfermarkt.de/x/profil/spieler/315853) | ja |
| `batistini` | Gabriel Batistuta | Gabriel Batistuta | 1969-02-01 | [5959](https://www.transfermarkt.de/x/profil/spieler/5959) | ja |
| `baumgartel` | Frank Baumann | Frank Baumann | 1975-10-29 | [519](https://www.transfermarkt.de/x/profil/spieler/519) | ja |
| `beardmoor` | Peter Beardsley | Peter Beardsley | 1961-01-18 | [102030](https://www.transfermarkt.de/x/profil/spieler/102030) | ja |
| `beckford` | David Beckham | David Beckham | 1975-05-02 | [3139](https://www.transfermarkt.de/x/profil/spieler/3139) | ja |
| `beinhauer` | Uwe Bein | Uwe Bein | 1960-09-26 | [40122](https://www.transfermarkt.de/x/profil/spieler/40122) | ja |
| `belazzi` | Andrea Belotti | Andrea Belotti | 1993-12-20 | [167727](https://www.transfermarkt.de/x/profil/spieler/167727) | ja |
| `bellingworth` | Jude Bellingham | Jude Bellingham | 2003-06-29 | [581678](https://www.transfermarkt.de/x/profil/spieler/581678) | ja |
| `benderich` | Lars Bender | Lars Bender | 1989-04-27 | [30059](https://www.transfermarkt.de/x/profil/spieler/30059) | ja |
| `bentaberry` | Rodrigo Bentancur | Rodrigo Bentancur | 1997-06-25 | [354362](https://www.transfermarkt.de/x/profil/spieler/354362) | ja |
| `bentekola` | Christian Benteke | Christian Benteke | 1990-12-03 | [50201](https://www.transfermarkt.de/x/profil/spieler/50201) | ja |
| `benzemal` | Karim Benzema | Karim Benzema | 1987-12-19 | [18922](https://www.transfermarkt.de/x/profil/spieler/18922) | ja |
| `berbatski` | Dimitar Berbatov | Dimitar Berbatov | 1981-01-30 | [65](https://www.transfermarkt.de/x/profil/spieler/65) | ja |
| `bergamaschi` | Giuseppe Bergomi | Giuseppe Bergomi | 1963-12-22 | [107860](https://www.transfermarkt.de/x/profil/spieler/107860) | ja |
| `bergkamper` | Dennis Bergkamp | Dennis Bergkamp | 1969-05-10 | [3187](https://www.transfermarkt.de/x/profil/spieler/3187) | ja |
| `bertholdtrau` | Thomas Berthold | Thomas Berthold | 1964-11-12 | [57](https://www.transfermarkt.de/x/profil/spieler/57) | ja |
| `bessonenko` | Vladimir Bessonov | Volodymyr Bezsonov | 1958-03-05 | [117371](https://www.transfermarkt.de/x/profil/spieler/117371) | ja |
| `bestwood` | George Best | George Best | 1946-05-22 | [174986](https://www.transfermarkt.de/x/profil/spieler/174986) | ja |
| `bierholzer` | Oliver Bierhoff | Oliver Bierhoff | 1968-05-01 | [56](https://www.transfermarkt.de/x/profil/spieler/56) | ja |
| `bilanow` | Ihor Belanow | Igor Belanov | 1960-09-25 | [85752](https://www.transfermarkt.de/x/profil/spieler/85752) | ja |
| `blanchard` | Laurent Blanc | Laurent Blanc | 1965-11-19 | [3113](https://www.transfermarkt.de/x/profil/spieler/3113) | ja |
| `blindeman` | Daley Blind | Daley Blind | 1990-03-09 | [12282](https://www.transfermarkt.de/x/profil/spieler/12282) | ja |
| `blochnenko` | Oleg Blochin | Oleg Blokhin | 1952-11-05 | [117372](https://www.transfermarkt.de/x/profil/spieler/117372) | ja |
| `boatengsen` | Jérôme Boateng | Jérôme Boateng | 1988-09-03 | [26485](https://www.transfermarkt.de/x/profil/spieler/26485) | ja |
| `bobanovic` | Zvonimir Boban | Zvonimir Boban | 1968-10-08 | [89545](https://www.transfermarkt.de/x/profil/spieler/89545) | ja |
| `bobinsky` | Fredi Bobic | Fredi Bobic | 1971-10-30 | [104](https://www.transfermarkt.de/x/profil/spieler/104) | ja |
| `boksanovic` | Alen Bokšić | Alen Bokšić | 1970-01-21 | [3571](https://www.transfermarkt.de/x/profil/spieler/3571) | ja |
| `bonialek` | Zbigniew Boniek | Zbigniew Boniek | 1956-03-03 | [117229](https://www.transfermarkt.de/x/profil/spieler/117229) | ja |
| `bossignac` | Maxime Bossis | Maxime Bossis | 1955-06-26 | [117490](https://www.transfermarkt.de/x/profil/spieler/117490) | ja |
| `bouaddane` | Ayyoub Bouaddi | Ayyoub Bouaddi | 2007-10-02 | [1097139](https://www.transfermarkt.de/x/profil/spieler/1097139) | ja |
| `bradigan` | Liam Brady | Liam Brady | 1956-02-13 | [165411](https://www.transfermarkt.de/x/profil/spieler/165411) | ja |
| `brandsema` | Ernie Brandts | Ernie Brandts | 1956-02-03 | [135647](https://www.transfermarkt.de/x/profil/spieler/135647) | ja |
| `brandtner` | Julian Brandt | Julian Brandt | 1996-05-02 | [187492](https://www.transfermarkt.de/x/profil/spieler/187492) | ja |
| `brehmker` | Andreas Brehme | Andreas Brehme | 1960-11-09 | [16056](https://www.transfermarkt.de/x/profil/spieler/16056) | ja |
| `breitwieser` | Paul Breitner | Paul Breitner | 1951-09-05 | [13766](https://www.transfermarkt.de/x/profil/spieler/13766) | ja |
| `brieghofer` | Hans-Peter Briegel | Hans-Peter Briegel | 1955-10-11 | [71378](https://www.transfermarkt.de/x/profil/spieler/71378) | ja |
| `brolinder` | Tomas Brolin | Tomas Brolin | 1969-11-29 | [101091](https://www.transfermarkt.de/x/profil/spieler/101091) | ja |
| `brueckenhauer` | Franz Beckenbauer | Franz Beckenbauer | 1945-09-11 | [72347](https://www.transfermarkt.de/x/profil/spieler/72347) | ja |
| `bruynck` | Kevin De Bruyne | Kevin De Bruyne | 1991-06-28 | [88755](https://www.transfermarkt.de/x/profil/spieler/88755) | ja |
| `buffari` | Gianluigi Buffon | Gianluigi Buffon | 1978-01-28 | [5023](https://www.transfermarkt.de/x/profil/spieler/5023) | ja |
| `burrachuela` | Jorge Burruchaga | Jorge Burruchaga | 1962-10-09 | [106972](https://www.transfermarkt.de/x/profil/spieler/106972) | ja |
| `busquerra` | Sergio Busquets | Sergio Busquets | 1988-07-16 | [65230](https://www.transfermarkt.de/x/profil/spieler/65230) | ja |
| `butraguero` | Emilio Butragueño | Emilio Butragueño | 1963-07-22 | [117598](https://www.transfermarkt.de/x/profil/spieler/117598) | ja |
| `buttworth` | Nicky Butt | Nicky Butt | 1975-01-21 | [3543](https://www.transfermarkt.de/x/profil/spieler/3543) | ja |
| `bwalyanda` | Kalusha Bwalya | Kalusha Bwalya | 1963-08-16 | [134594](https://www.transfermarkt.de/x/profil/spieler/134594) | ja |
| `cabrinelli` | Antonio Cabrini | Antonio Cabrini | 1957-10-08 | [116689](https://www.transfermarkt.de/x/profil/spieler/116689) | ja |
| `cahillane` | Tim Cahill | Tim Cahill | 1979-12-06 | [13556](https://www.transfermarkt.de/x/profil/spieler/13556) | ja |
| `caicedonia` | Moisés Caicedo | Moisés Caicedo | 2001-11-02 | [687626](https://www.transfermarkt.de/x/profil/spieler/687626) | ja |
| `calhanl` | Hakan Çalhanoğlu | Hakan Calhanoglu | 1994-02-08 | [126414](https://www.transfermarkt.de/x/profil/spieler/126414) | ja |
| `cambiazzoruiz` | Esteban Cambiasso | Esteban Cambiasso | 1980-08-18 | [7520](https://www.transfermarkt.de/x/profil/spieler/7520) | ja |
| `campfield` | Sol Campbell | Sol Campbell | 1974-09-18 | [3198](https://www.transfermarkt.de/x/profil/spieler/3198) | ja |
| `canbaz` | Emre Can | Emre Can | 1994-01-12 | [119296](https://www.transfermarkt.de/x/profil/spieler/119296) | ja |
| `canigliano` | Claudio Caniggia | Claudio Caniggia | 1967-01-09 | [10367](https://www.transfermarkt.de/x/profil/spieler/10367) | ja |
| `cannavelli` | Fabio Cannavaro | Fabio Cannavaro | 1973-09-13 | [5775](https://www.transfermarkt.de/x/profil/spieler/5775) | ja |
| `cantonelli` | Éric Cantona | Éric Cantona | 1966-05-24 | [12000](https://www.transfermarkt.de/x/profil/spieler/12000) | ja |
| `carequinha` | Antônio Careca | Careca | 1960-10-05 | [117626](https://www.transfermarkt.de/x/profil/spieler/117626) | ja |
| `carlito` | Roberto Carlos | Roberto Carlos | 1973-04-10 | [7518](https://www.transfermarkt.de/x/profil/spieler/7518) | ja |
| `carvalheda` | Ricardo Carvalho | Ricardo Carvalho | 1978-05-18 | [9828](https://www.transfermarkt.de/x/profil/spieler/9828) | ja |
| `cascanto` | Rodrigo Cascante | Rodri | 1996-06-22 | [357565](https://www.transfermarkt.de/x/profil/spieler/357565) | ja |
| `casillero` | Iker Casillas | Iker Casillas | 1981-05-20 | [3979](https://www.transfermarkt.de/x/profil/spieler/3979) | ja |
| `casimarelli` | Carlos Casemiro | Casemiro | 1992-02-23 | [16306](https://www.transfermarkt.de/x/profil/spieler/16306) | ja |
| `cavaniello` | Edinson Cavani | Edinson Cavani | 1987-02-14 | [48280](https://www.transfermarkt.de/x/profil/spieler/48280) | ja |
| `cazalilla` | Santi Cazorla | Santi Cazorla | 1984-12-13 | [15799](https://www.transfermarkt.de/x/profil/spieler/15799) | ja |
| `cerezinho` | Toninho Cerezo | Toninho Cerezo | 1955-04-21 | [134974](https://www.transfermarkt.de/x/profil/spieler/134974) | ja |
| `ceulenberg` | Jan Ceulemans | Jan Ceulemans | 1957-02-28 | [118147](https://www.transfermarkt.de/x/profil/spieler/118147) | ja |
| `chalaninho` | Fernando Chalana | Fernando Chalana | 1959-02-10 | [106633](https://www.transfermarkt.de/x/profil/spieler/106633) | ja |
| `chapuyron` | Stéphane Chapuisat | Stéphane Chapuisat | 1969-06-28 | [3501](https://www.transfermarkt.de/x/profil/spieler/3501) | ja |
| `cherkaoui` | Rayan Cherki | Rayan Cherki | 2003-08-17 | [607223](https://www.transfermarkt.de/x/profil/spieler/607223) | ja |
| `chicharin` | Javier Hernández | Chicharito | 1988-06-01 | [50935](https://www.transfermarkt.de/x/profil/spieler/50935) | ja |
| `chiellotti` | Giorgio Chiellini | Giorgio Chiellini | 1984-08-14 | [29260](https://www.transfermarkt.de/x/profil/spieler/29260) | ja |
| `chiesetti` | Federico Chiesa | Federico Chiesa | 1997-10-25 | [341092](https://www.transfermarkt.de/x/profil/spieler/341092) | ja |
| `chilavarria` | José Luis Chilavert | José Luis Chilavert | 1965-07-27 | [5604](https://www.transfermarkt.de/x/profil/spieler/5604) | ja |
| `colebrook` | Ashley Cole | Ashley Cole | 1980-12-20 | [3182](https://www.transfermarkt.de/x/profil/spieler/3182) | ja |
| `collavetti` | Fulvio Collovati | Fulvio Collovati | 1957-05-09 | [116697](https://www.transfermarkt.de/x/profil/spieler/116697) | ja |
| `comanceau` | Kingsley Coman | Kingsley Coman | 1996-06-13 | [243714](https://www.transfermarkt.de/x/profil/spieler/243714) | ja |
| `contessi` | Bruno Conti | Bruno Conti | 1955-03-13 | [116698](https://www.transfermarkt.de/x/profil/spieler/116698) | ja |
| `costeira` | Rui Costa | Rui Costa | 1972-03-29 | [3624](https://www.transfermarkt.de/x/profil/spieler/3624) | ja |
| `costinhaz` | Douglas Costa | Douglas Costa | 1990-09-14 | [75615](https://www.transfermarkt.de/x/profil/spieler/75615) | ja |
| `courtelaine` | Thibaut Courtois | Thibaut Courtois | 1992-05-11 | [108390](https://www.transfermarkt.de/x/profil/spieler/108390) | ja |
| `couturinha` | Philippe Coutinho | Philippe Coutinho | 1992-06-12 | [80444](https://www.transfermarkt.de/x/profil/spieler/80444) | ja |
| `crespini` | Hernán Crespo | Hernán Crespo | 1975-07-05 | [3410](https://www.transfermarkt.de/x/profil/spieler/3410) | ja |
| `cubarsell` | Pau Cubarsí | Pau Cubarsí | 2007-01-22 | [962110](https://www.transfermarkt.de/x/profil/spieler/962110) | ja |
| `daeizadeh` | Ali Daei | Ali Daei | 1969-03-21 | [335](https://www.transfermarkt.de/x/profil/spieler/335) | ja |
| `dalgleash` | Kenny Dalglish | Kenny Dalglish | 1951-03-04 | [135269](https://www.transfermarkt.de/x/profil/spieler/135269) | ja |
| `dasajew` | Rinat Dassajew | Rinat Dasaev | 1957-06-13 | [117377](https://www.transfermarkt.de/x/profil/spieler/117377) | ja |
| `daviault` | Alphonso Davies | Alphonso Davies | 2000-11-02 | [424204](https://www.transfermarkt.de/x/profil/spieler/424204) | ja |
| `daviszoon` | Edgar Davids | Edgar Davids | 1973-03-13 | [5758](https://www.transfermarkt.de/x/profil/spieler/5758) | ja |
| `de-boerema` | Frank de Boer | Frank de Boer | 1970-05-15 | [3518](https://www.transfermarkt.de/x/profil/spieler/3518) | ja |
| `de-boerstra` | Ronald de Boer | Ronald de Boer | 1970-05-15 | [3519](https://www.transfermarkt.de/x/profil/spieler/3519) | ja |
| `de-jongbloed` | Frenkie de Jong | Frenkie de Jong | 1997-05-12 | [326330](https://www.transfermarkt.de/x/profil/spieler/326330) | ja |
| `de-ligtenberg` | Matthijs de Ligt | Matthijs de Ligt | 1999-08-12 | [326031](https://www.transfermarkt.de/x/profil/spieler/326031) | ja |
| `de-rossetti` | Daniele De Rossi | Daniele De Rossi | 1983-07-24 | [5947](https://www.transfermarkt.de/x/profil/spieler/5947) | ja |
| `defoester` | Jermain Defoe | Jermain Defoe | 1982-10-07 | [3875](https://www.transfermarkt.de/x/profil/spieler/3875) | ja |
| `degardsen` | Martin Ødegaard | Martin Ødegaard | 1998-12-17 | [316264](https://www.transfermarkt.de/x/profil/spieler/316264) | ja |
| `deislinger` | Sebastian Deisler | Sebastian Deisler | 1980-01-05 | [337](https://www.transfermarkt.de/x/profil/spieler/337) | ja |
| `dembeloux` | Ousmane Dembélé | Ousmane Dembélé | 1997-05-15 | [288230](https://www.transfermarkt.de/x/profil/spieler/288230) | ja |
| `demjanchuk` | Anatoliy Demyanenko | Anatoliy Demyanenko | 1959-02-19 | [117378](https://www.transfermarkt.de/x/profil/spieler/117378) | ja |
| `dempsford` | Clint Dempsey | Clint Dempsey | 1983-03-09 | [27577](https://www.transfermarkt.de/x/profil/spieler/27577) | ja |
| `depaysen` | Memphis Depay | Memphis Depay | 1994-02-13 | [167850](https://www.transfermarkt.de/x/profil/spieler/167850) | ja |
| `desailleres` | Marcel Desailly | Marcel Desailly | 1968-09-07 | [3154](https://www.transfermarkt.de/x/profil/spieler/3154) | ja |
| `deschanelle` | Didier Deschamps | Didier Deschamps | 1968-10-15 | [75553](https://www.transfermarkt.de/x/profil/spieler/75553) | ja |
| `detarffy` | Lajos Détári | Lajos Détári | 1963-04-24 | [97894](https://www.transfermarkt.de/x/profil/spieler/97894) | ja |
| `deynarski` | Kazimierz Deyna | Kazimierz Deyna | 1947-10-23 | [142153](https://www.transfermarkt.de/x/profil/spieler/142153) | ja |
| `di-marzetti` | Ángel Di María | Ángel Di María | 1988-02-14 | [45320](https://www.transfermarkt.de/x/profil/spieler/45320) | ja |
| `diabate` | Moussa Diaby | Moussa Diaby | 1999-07-07 | [395516](https://www.transfermarkt.de/x/profil/spieler/395516) | ja |
| `diarrasso` | Lassana Diarra | Lassana Diarra | 1985-03-10 | [23914](https://www.transfermarkt.de/x/profil/spieler/23914) | ja |
| `diavolo` | Rúben Dias | Rúben Dias | 1997-05-14 | [258004](https://www.transfermarkt.de/x/profil/spieler/258004) | ja |
| `diazgranados` | Luis Díaz | Luis Díaz | 1997-01-13 | [480692](https://www.transfermarkt.de/x/profil/spieler/480692) | ja |
| `diazinho` | Ramón Díaz | Ramón Díaz | 1959-08-29 | [112591](https://www.transfermarkt.de/x/profil/spieler/112591) | ja |
| `didario` | Nélson Dida | Dida | 1973-10-07 | [5800](https://www.transfermarkt.de/x/profil/spieler/5800) | ja |
| `dijkhuis` | Virgil van Dijk | Virgil van Dijk | 1991-07-08 | [139208](https://www.transfermarkt.de/x/profil/spieler/139208) | ja |
| `dioufane` | El Hadji Diouf | El-Hadji Diouf | 1981-01-15 | [3604](https://www.transfermarkt.de/x/profil/spieler/3604) | ja |
| `dokoumbe` | Jérémy Doku | Jérémy Doku | 2002-05-27 | [486049](https://www.transfermarkt.de/x/profil/spieler/486049) | ja |
| `dollberg` | Thomas Doll | Thomas Doll | 1966-04-09 | [1455](https://www.transfermarkt.de/x/profil/spieler/1455) | ja |
| `donnarummella` | Gianluigi Donnarumma | Gianluigi Donnarumma | 1999-02-25 | [315858](https://www.transfermarkt.de/x/profil/spieler/315858) | ja |
| `donovanski` | Landon Donovan | Landon Donovan | 1982-03-04 | [68](https://www.transfermarkt.de/x/profil/spieler/68) | ja |
| `doukoure` | Désiré Doué | Désiré Doué | 2005-06-03 | [914562](https://www.transfermarkt.de/x/profil/spieler/914562) | ja |
| `draxlmaier` | Julian Draxler | Julian Draxler | 1993-09-20 | [85148](https://www.transfermarkt.de/x/profil/spieler/85148) | ja |
| `drogbeni` | Didier Drogba | Didier Drogba | 1978-03-11 | [3924](https://www.transfermarkt.de/x/profil/spieler/3924) | ja |
| `dungarelli` | Carlos Dunga | Dunga | 1963-10-31 | [96342](https://www.transfermarkt.de/x/profil/spieler/96342) | ja |
| `duranguez` | Jhon Durán | Jhon Durán | 2003-12-13 | [649317](https://www.transfermarkt.de/x/profil/spieler/649317) | ja |
| `dzekanovic` | Edin Džeko | Edin Dzeko | 1986-03-17 | [28396](https://www.transfermarkt.de/x/profil/spieler/28396) | ja |
| `dziekanowicz` | Dariusz Dziekanowski | Dariusz Dziekanowski | 1962-09-30 | [117230](https://www.transfermarkt.de/x/profil/spieler/117230) | ja |
| `echevarrieta` | Claudio Echeverri | Claudio Echeverri | 2006-01-02 | [994536](https://www.transfermarkt.de/x/profil/spieler/994536) | ja |
| `effenburger` | Stefan Effenberg | Stefan Effenberg | 1968-08-02 | [197](https://www.transfermarkt.de/x/profil/spieler/197) | ja |
| `eigenhagen` | Lutz Eigendorf | Lutz Eigendorf | 1956-07-16 | [108795](https://www.transfermarkt.de/x/profil/spieler/108795) | ja |
| `ekambite` | Hugo Ekitiké | Hugo Ekitiké | 2002-06-20 | [709726](https://www.transfermarkt.de/x/profil/spieler/709726) | ja |
| `el-khanbouri` | Bilal El Khannouss | Bilal El Khannouss | 2004-05-10 | [654982](https://www.transfermarkt.de/x/profil/spieler/654982) | ja |
| `elberano` | Giovane Élber | Giovane Élber | 1972-07-23 | [198](https://www.transfermarkt.de/x/profil/spieler/198) | ja |
| `elkjaersen` | Preben Elkjær | Preben Elkjær | 1957-09-11 | [96182](https://www.transfermarkt.de/x/profil/spieler/96182) | ja |
| `enriquezmora` | Luis Enrique Martínez | Luis Enrique | 1970-05-08 | [7601](https://www.transfermarkt.de/x/profil/spieler/7601) | ja |
| `eriksgaard` | Christian Eriksen | Christian Eriksen | 1992-02-14 | [69633](https://www.transfermarkt.de/x/profil/spieler/69633) | ja |
| `ernsting` | Rainer Ernst | Rainer Ernst | 1961-12-31 | [112203](https://www.transfermarkt.de/x/profil/spieler/112203) | ja |
| `essandoh` | Michael Essien | Michael Essien | 1982-12-03 | [5588](https://www.transfermarkt.de/x/profil/spieler/5588) | ja |
| `etameyer` | Lauren Etame Mayer | Laurén | 1977-01-19 | [3189](https://www.transfermarkt.de/x/profil/spieler/3189) | ja |
| `etoumbe` | Samuel Eto'o | Samuel Eto'o | 1981-03-10 | [4257](https://www.transfermarkt.de/x/profil/spieler/4257) | ja |
| `evrardin` | Patrice Evra | Patrice Evra | 1981-05-15 | [5285](https://www.transfermarkt.de/x/profil/spieler/5285) | ja |
| `fabrequer` | Cesc Fàbregas | Cesc Fàbregas | 1987-05-04 | [8806](https://www.transfermarkt.de/x/profil/spieler/8806) | ja |
| `falconi` | Paulo Roberto Falcão | Falcão | 1953-10-16 | [117621](https://www.transfermarkt.de/x/profil/spieler/117621) | ja |
| `fatoume` | Ansu Fati | Ansu Fati | 2002-10-31 | [466810](https://www.transfermarkt.de/x/profil/spieler/466810) | ja |
| `felipao` | Endrick Sousa | Endrick | 2006-07-21 | [971570](https://www.transfermarkt.de/x/profil/spieler/971570) | ja |
| `felisberto` | João Félix | João Félix | 1999-11-10 | [462250](https://www.transfermarkt.de/x/profil/spieler/462250) | ja |
| `ferdinho` | Rio Ferdinand | Rio Ferdinand | 1978-11-07 | [3235](https://www.transfermarkt.de/x/profil/spieler/3235) | ja |
| `fernambuco` | Bruno Fernandes | Bruno Fernandes | 1994-09-08 | [240306](https://www.transfermarkt.de/x/profil/spieler/240306) | ja |
| `fernandino` | Enzo Fernández | Enzo Fernández | 2001-01-17 | [648195](https://www.transfermarkt.de/x/profil/spieler/648195) | ja |
| `figueiro` | Luís Figo | Luís Figo | 1972-11-04 | [3446](https://www.transfermarkt.de/x/profil/spieler/3446) | ja |
| `figuermonte` | Elías Figueroa | Elías Figueroa | 1946-10-25 | [132595](https://www.transfermarkt.de/x/profil/spieler/132595) | ja |
| `firmeza` | Roberto Firmino | Roberto Firmino | 1991-10-02 | [131789](https://www.transfermarkt.de/x/profil/spieler/131789) | ja |
| `fodgeley` | Phil Foden | Phil Foden | 2000-05-28 | [406635](https://www.transfermarkt.de/x/profil/spieler/406635) | ja |
| `foerstemann` | Karlheinz Förster | Karlheinz Förster | 1958-07-25 | [65919](https://www.transfermarkt.de/x/profil/spieler/65919) | ja |
| `forlanetto` | Diego Forlán | Diego Forlán | 1979-05-19 | [3408](https://www.transfermarkt.de/x/profil/spieler/3408) | ja |
| `forstenau` | Bernd Förster | Bernd Förster | 1956-05-03 | [71379](https://www.transfermarkt.de/x/profil/spieler/71379) | ja |
| `fowlerton` | Robbie Fowler | Robbie Fowler | 1975-04-09 | [3225](https://www.transfermarkt.de/x/profil/spieler/3225) | ja |
| `francescotti` | Enzo Francescoli | Enzo Francescoli | 1961-11-12 | [116072](https://www.transfermarkt.de/x/profil/spieler/116072) | ja |
| `freundlieb` | Steffen Freund | Steffen Freund | 1970-01-19 | [3990](https://www.transfermarkt.de/x/profil/spieler/3990) | ja |
| `fringsdorf` | Torsten Frings | Torsten Frings | 1976-11-22 | [528](https://www.transfermarkt.de/x/profil/spieler/528) | ja |
| `futrinho` | Paulo Futre | Futre | 1966-02-28 | [27705](https://www.transfermarkt.de/x/profil/spieler/27705) | ja |
| `gallegues` | Ricardo Gallego | Ricardo Gallego | 1959-02-08 | [117601](https://www.transfermarkt.de/x/profil/spieler/117601) | ja |
| `garnelo` | Alejandro Garnacho | Alejandro Garnacho | 2004-07-01 | [811779](https://www.transfermarkt.de/x/profil/spieler/811779) | ja |
| `garzon` | Pedri González | Pedri | 2002-11-25 | [683840](https://www.transfermarkt.de/x/profil/spieler/683840) | ja |
| `gascoyneham` | Paul Gascoigne | Paul Gascoigne | 1967-05-27 | [3830](https://www.transfermarkt.de/x/profil/spieler/3830) | ja |
| `gattusiello` | Gennaro Gattuso | Gennaro Gattuso | 1978-01-09 | [5813](https://www.transfermarkt.de/x/profil/spieler/5813) | ja |
| `gavirondo` | Pablo Gavi | Gavi | 2004-08-05 | [646740](https://www.transfermarkt.de/x/profil/spieler/646740) | ja |
| `georgewill` | Finidi George | Finidi George | 1971-04-15 | [13241](https://www.transfermarkt.de/x/profil/spieler/13241) | ja |
| `gerrardson` | Steven Gerrard | Steven Gerrard | 1980-05-30 | [3109](https://www.transfermarkt.de/x/profil/spieler/3109) | ja |
| `giggleston` | Ryan Giggs | Ryan Giggs | 1973-11-29 | [3406](https://www.transfermarkt.de/x/profil/spieler/3406) | ja |
| `gilardinetti` | Alberto Gilardino | Alberto Gilardino | 1982-07-05 | [5878](https://www.transfermarkt.de/x/profil/spieler/5878) | ja |
| `ginterhof` | Matthias Ginter | Matthias Ginter | 1994-01-19 | [124502](https://www.transfermarkt.de/x/profil/spieler/124502) | ja |
| `gnabrowski` | Serge Gnabry | Serge Gnabry | 1995-07-14 | [159471](https://www.transfermarkt.de/x/profil/spieler/159471) | ja |
| `godinero` | Diego Godín | Diego Godín | 1986-02-16 | [54928](https://www.transfermarkt.de/x/profil/spieler/54928) | ja |
| `goesinho` | Rodrygo Goes | Rodrygo | 2001-01-09 | [412363](https://www.transfermarkt.de/x/profil/spieler/412363) | ja |
| `gomezani` | Mario Gómez | Mario Gómez | 1985-07-10 | [6288](https://www.transfermarkt.de/x/profil/spieler/6288) | ja |
| `gonzalvo` | Raúl González | Raúl | 1977-06-27 | [7349](https://www.transfermarkt.de/x/profil/spieler/7349) | ja |
| `gorzelany` | Leon Goretzka | Leon Goretzka | 1995-02-06 | [153084](https://www.transfermarkt.de/x/profil/spieler/153084) | ja |
| `gotzinger` | Mario Götze | Mario Götze | 1992-06-03 | [74842](https://www.transfermarkt.de/x/profil/spieler/74842) | ja |
| `gravenbeek` | Ryan Gravenberch | Ryan Gravenberch | 2002-05-16 | [478573](https://www.transfermarkt.de/x/profil/spieler/478573) | ja |
| `grayling` | Archie Gray | Archie Gray | 2006-03-12 | [922693](https://www.transfermarkt.de/x/profil/spieler/922693) | ja |
| `griesmaurer` | Antoine Griezmann | Antoine Griezmann | 1991-03-21 | [125781](https://www.transfermarkt.de/x/profil/spieler/125781) | ja |
| `grunenwald` | Georges Grün | Georges Grün | 1962-01-25 | [101745](https://www.transfermarkt.de/x/profil/spieler/101745) | ja |
| `guardadillo` | Andrés Guardado | Andrés Guardado | 1986-09-28 | [20506](https://www.transfermarkt.de/x/profil/spieler/20506) | ja |
| `guardanyola` | Pep Guardiola | Pep Guardiola | 1971-01-18 | [5950](https://www.transfermarkt.de/x/profil/spieler/5950) | ja |
| `gullitsen` | Ruud Gullit | Ruud Gullit | 1962-09-01 | [101045](https://www.transfermarkt.de/x/profil/spieler/101045) | ja |
| `guloren` | Arda Güler | Arda Güler | 2005-02-25 | [861410](https://www.transfermarkt.de/x/profil/spieler/861410) | ja |
| `gunduzalp` | İlkay Gündoğan | Ilkay Gündogan | 1990-10-24 | [53622](https://www.transfermarkt.de/x/profil/spieler/53622) | ja |
| `gvardanic` | Joško Gvardiol | Josko Gvardiol | 2002-01-23 | [475959](https://www.transfermarkt.de/x/profil/spieler/475959) | ja |
| `gyamerah` | Asamoah Gyan | Asamoah Gyan | 1985-11-22 | [26802](https://www.transfermarkt.de/x/profil/spieler/26802) | ja |
| `haalvik` | Erling Haaland | Erling Haaland | 2000-07-21 | [418560](https://www.transfermarkt.de/x/profil/spieler/418560) | ja |
| `hadjaoui` | Mustapha Hadji | Mustapha Hadji | 1971-11-16 | [3840](https://www.transfermarkt.de/x/profil/spieler/3840) | ja |
| `haeslinger` | Thomas Häßler | Thomas Häßler | 1966-05-30 | [553](https://www.transfermarkt.de/x/profil/spieler/553) | ja |
| `hagescu` | Gheorghe Hagi | Gheorghe Hagi | 1965-02-05 | [7939](https://www.transfermarkt.de/x/profil/spieler/7939) | ja |
| `hakkouri` | Achraf Hakimi | Achraf Hakimi | 1998-11-04 | [398073](https://www.transfermarkt.de/x/profil/spieler/398073) | ja |
| `hamsanek` | Marek Hamšík | Marek Hamsik | 1987-07-27 | [38593](https://www.transfermarkt.de/x/profil/spieler/38593) | ja |
| `hansford` | Alan Hansen | Alan Hansen | 1955-06-13 | [135268](https://www.transfermarkt.de/x/profil/spieler/135268) | ja |
| `hattink` | Jorrel Hato | Jorrel Hato | 2006-03-07 | [904802](https://www.transfermarkt.de/x/profil/spieler/904802) | ja |
| `havelberg` | Kai Havertz | Kai Havertz | 1999-06-11 | [309400](https://www.transfermarkt.de/x/profil/spieler/309400) | ja |
| `hazaerts` | Eden Hazard | Eden Hazard | 1991-01-07 | [50202](https://www.transfermarkt.de/x/profil/spieler/50202) | ja |
| `helguerasruiz` | Iván Helguera | Iván Helguera | 1975-03-28 | [7514](https://www.transfermarkt.de/x/profil/spieler/7514) | ja |
| `hendersley` | Jordan Henderson | Jordan Henderson | 1990-06-17 | [61651](https://www.transfermarkt.de/x/profil/spieler/61651) | ja |
| `henrion` | Thierry Henry | Thierry Henry | 1977-08-17 | [3207](https://www.transfermarkt.de/x/profil/spieler/3207) | ja |
| `hermeling` | Heinz Hermann | Heinz Hermann | 1958-03-28 | [149236](https://www.transfermarkt.de/x/profil/spieler/149236) | ja |
| `hernaldo` | Lucas Hernández | Lucas Hernández | 1996-02-14 | [281963](https://www.transfermarkt.de/x/profil/spieler/281963) | ja |
| `hernandino` | Theo Hernández | Theo Hernández | 1997-10-06 | [339808](https://www.transfermarkt.de/x/profil/spieler/339808) | ja |
| `hernando` | Xavi Hernández | Xavi | 1980-01-25 | [7607](https://www.transfermarkt.de/x/profil/spieler/7607) | ja |
| `hierrezuelo` | Fernando Hierro | Fernando Hierro | 1968-03-23 | [7513](https://www.transfermarkt.de/x/profil/spieler/7513) | ja |
| `higinovaldo` | Josimar Higino | Josimar | 1961-09-19 | [117632](https://www.transfermarkt.de/x/profil/spieler/117632) | ja |
| `higueron` | René Higuita | René Higuita | 1966-08-27 | [55838](https://www.transfermarkt.de/x/profil/spieler/55838) | ja |
| `higueron-gus` | Gonzalo Higuaín | Gonzalo Higuaín | 1987-12-10 | [39153](https://www.transfermarkt.de/x/profil/spieler/39153) | ja |
| `hjgaard` | Pierre-Emile Højbjerg | Pierre-Emile Højbjerg | 1995-08-05 | [167799](https://www.transfermarkt.de/x/profil/spieler/167799) | ja |
| `hjmark` | Rasmus Højlund | Rasmus Höjlund | 2003-02-04 | [610442](https://www.transfermarkt.de/x/profil/spieler/610442) | ja |
| `hoddleston` | Glenn Hoddle | Glenn Hoddle | 1957-10-27 | [117193](https://www.transfermarkt.de/x/profil/spieler/117193) | ja |
| `hoffhausen` | Martin Hoffmann | Martin Hoffmann | 1955-03-22 | [142911](https://www.transfermarkt.de/x/profil/spieler/142911) | ja |
| `hondoshi` | Keisuke Honda | Keisuke Honda | 1986-06-13 | [66521](https://www.transfermarkt.de/x/profil/spieler/66521) | ja |
| `hongsang` | Hong Myung-bo | Hong Myung-bo | 1969-02-12 | [101574](https://www.transfermarkt.de/x/profil/spieler/101574) | ja |
| `houlihan` | Ray Houghton | Ray Houghton | 1962-01-09 | [102488](https://www.transfermarkt.de/x/profil/spieler/102488) | ja |
| `howardsen` | Tim Howard | Tim Howard | 1979-03-06 | [4267](https://www.transfermarkt.de/x/profil/spieler/4267) | ja |
| `huemmler` | Mats Hummels | Mats Hummels | 1988-12-16 | [39728](https://www.transfermarkt.de/x/profil/spieler/39728) | ja |
| `huijbregts` | Dean Huijsen | Dean Huijsen | 2005-04-14 | [890290](https://www.transfermarkt.de/x/profil/spieler/890290) | ja |
| `hunterlinck` | Klaas-Jan Huntelaar | Klaas-Jan Huntelaar | 1983-08-12 | [4357](https://www.transfermarkt.de/x/profil/spieler/4357) | ja |
| `hysander` | Glenn Hysén | Glenn Hysén | 1959-10-30 | [145788](https://www.transfermarkt.de/x/profil/spieler/145788) | ja |
| `ibrahimagic` | Zlatan Ibrahimović | Zlatan Ibrahimović | 1981-10-03 | [3455](https://www.transfermarkt.de/x/profil/spieler/3455) | ja |
| `icardona` | Mauro Icardi | Mauro Icardi | 1993-02-19 | [68863](https://www.transfermarkt.de/x/profil/spieler/68863) | ja |
| `iniestra` | Andrés Iniesta | Andrés Iniesta | 1984-05-11 | [7600](https://www.transfermarkt.de/x/profil/spieler/7600) | ja |
| `insignetti` | Lorenzo Insigne | Lorenzo Insigne | 1991-06-04 | [133964](https://www.transfermarkt.de/x/profil/spieler/133964) | ja |
| `jankovsky` | Marek Jankulovski | Marek Jankulovski | 1977-05-09 | [3532](https://www.transfermarkt.de/x/profil/spieler/3532) | ja |
| `jeremiasch` | Jens Jeremies | Jens Jeremies | 1974-03-05 | [204](https://www.transfermarkt.de/x/profil/spieler/204) | ja |
| `jesuino` | Gabriel Jesus | Gabriel Jesus | 1997-04-03 | [363205](https://www.transfermarkt.de/x/profil/spieler/363205) | ja |
| `kafunde` | Cafu | Cafu | 1970-06-07 | [5937](https://www.transfermarkt.de/x/profil/spieler/5937) | ja |
| `kagemura` | Shinji Kagawa | Shinji Kagawa | 1989-03-17 | [81785](https://www.transfermarkt.de/x/profil/spieler/81785) | ja |
| `kahnert` | Oliver Kahn | Oliver Kahn | 1969-06-15 | [206](https://www.transfermarkt.de/x/profil/spieler/206) | ja |
| `kamabenga` | Eduardo Camavinga | Eduardo Camavinga | 2002-11-10 | [640428](https://www.transfermarkt.de/x/profil/spieler/640428) | ja |
| `kaneford` | Harry Kane | Harry Kane | 1993-07-28 | [132098](https://www.transfermarkt.de/x/profil/spieler/132098) | ja |
| `kanuwali` | Nwankwo Kanu | Nwankwo Kanu | 1976-08-01 | [3133](https://www.transfermarkt.de/x/profil/spieler/3133) | ja |
| `kaquinho` | Ricardo Kaká | Kaká | 1982-04-22 | [3366](https://www.transfermarkt.de/x/profil/spieler/3366) | ja |
| `karlsberger` | Lennart Karl | Lennart Karl | 2008-02-22 | [1075147](https://www.transfermarkt.de/x/profil/spieler/1075147) | ja |
| `keanefield` | Roy Keane | Roy Keane | 1971-08-10 | [3396](https://www.transfermarkt.de/x/profil/spieler/3396) | ja |
| `keeghan` | Kevin Keegan | Kevin Keegan | 1951-02-14 | [85458](https://www.transfermarkt.de/x/profil/spieler/85458) | ja |
| `kempelli` | Mario Kempes | Mario Kempes | 1954-07-15 | [37264](https://www.transfermarkt.de/x/profil/spieler/37264) | ja |
| `kewellton` | Harry Kewell | Harry Kewell | 1978-09-22 | [3241](https://www.transfermarkt.de/x/profil/spieler/3241) | ja |
| `khedimann` | Sami Khedira | Sami Khedira | 1987-04-04 | [29401](https://www.transfermarkt.de/x/profil/spieler/29401) | ja |
| `kimmerich` | Joshua Kimmich | Joshua Kimmich | 1995-02-08 | [161056](https://www.transfermarkt.de/x/profil/spieler/161056) | ja |
| `kimsung` | Kim Min-jae | Kim Min-jae | 1996-11-15 | [503482](https://www.transfermarkt.de/x/profil/spieler/503482) | ja |
| `kirschtner` | Ulf Kirsten | Ulf Kirsten | 1965-12-04 | [74](https://www.transfermarkt.de/x/profil/spieler/74) | ja |
| `kiwoon` | Ki Sung-yueng | Ki Sung-yueng | 1989-01-24 | [81796](https://www.transfermarkt.de/x/profil/spieler/81796) | ja |
| `klinsberger` | Jürgen Klinsmann | Jürgen Klinsmann | 1964-07-30 | [16980](https://www.transfermarkt.de/x/profil/spieler/16980) | ja |
| `klosinski` | Miroslav Klose | Miroslav Klose | 1978-06-09 | [10](https://www.transfermarkt.de/x/profil/spieler/10) | ja |
| `kluyvenberg` | Patrick Kluivert | Patrick Kluivert | 1976-07-01 | [4385](https://www.transfermarkt.de/x/profil/spieler/4385) | ja |
| `koemanders` | Ronald Koeman | Ronald Koeman | 1963-03-21 | [7940](https://www.transfermarkt.de/x/profil/spieler/7940) | ja |
| `kohlhaas` | Jürgen Kohler | Jürgen Kohler | 1965-10-06 | [119](https://www.transfermarkt.de/x/profil/spieler/119) | ja |
| `kompaniec` | Vincent Kompany | Vincent Kompany | 1986-04-10 | [9594](https://www.transfermarkt.de/x/profil/spieler/9594) | ja |
| `kostadinski` | Emil Kostadinov | Emil Kostadinov | 1967-08-12 | [17167](https://www.transfermarkt.de/x/profil/spieler/17167) | ja |
| `koulibassa` | Kalidou Koulibaly | Kalidou Koulibaly | 1991-06-20 | [93128](https://www.transfermarkt.de/x/profil/spieler/93128) | ja |
| `koundorou` | Jules Koundé | Jules Koundé | 1998-11-12 | [411975](https://www.transfermarkt.de/x/profil/spieler/411975) | ja |
| `kovacevicban` | Mateo Kovačić | Mateo Kovacic | 1994-05-06 | [51471](https://www.transfermarkt.de/x/profil/spieler/51471) | ja |
| `krolsma` | Ruud Krol | Ruud Krol | 1949-03-24 | [135621](https://www.transfermarkt.de/x/profil/spieler/135621) | ja |
| `kroske` | Toni Kroos | Toni Kroos | 1990-01-04 | [31909](https://www.transfermarkt.de/x/profil/spieler/31909) | ja |
| `kruijfken` | Johan Cruyff | Johan Cruyff | 1947-04-25 | [8021](https://www.transfermarkt.de/x/profil/spieler/8021) | ja |
| `kubotani` | Takefusa Kubo | Takefusa Kubo | 2001-06-04 | [405398](https://www.transfermarkt.de/x/profil/spieler/405398) | ja |
| `kudjoe` | Mohammed Kudus | Mohammed Kudus | 2000-08-02 | [543499](https://www.transfermarkt.de/x/profil/spieler/543499) | ja |
| `kulusovac` | Dejan Kulusevski | Dejan Kulusevski | 2000-04-25 | [431755](https://www.transfermarkt.de/x/profil/spieler/431755) | ja |
| `kuranyesz` | Kevin Kurányi | Kevin Kuranyi | 1982-03-02 | [1331](https://www.transfermarkt.de/x/profil/spieler/1331) | ja |
| `kuytenburg` | Dirk Kuyt | Dirk Kuyt | 1980-07-22 | [4010](https://www.transfermarkt.de/x/profil/spieler/4010) | ja |
| `kvaratsava` | Khvicha Kvaratskhelia | Khvicha Kvaratskhelia | 2001-02-12 | [502670](https://www.transfermarkt.de/x/profil/spieler/502670) | ja |
| `lahmberg` | Philipp Lahm | Philipp Lahm | 1983-11-11 | [2219](https://www.transfermarkt.de/x/profil/spieler/2219) | ja |
| `lampardine` | Frank Lampard | Frank Lampard | 1978-06-20 | [3163](https://www.transfermarkt.de/x/profil/spieler/3163) | ja |
| `larsvall` | Henrik Larsson | Henrik Larsson | 1971-09-20 | [3514](https://www.transfermarkt.de/x/profil/spieler/3514) | ja |
| `lattowski` | Grzegorz Lato | Grzegorz Lato | 1950-04-08 | [132457](https://www.transfermarkt.de/x/profil/spieler/132457) | ja |
| `laudrupsen` | Michael Laudrup | Michael Laudrup | 1964-06-15 | [8023](https://www.transfermarkt.de/x/profil/spieler/8023) | ja |
| `laudsholm` | Brian Laudrup | Brian Laudrup | 1969-02-22 | [39667](https://www.transfermarkt.de/x/profil/spieler/39667) | ja |
| `leandrinho` | Leandro Ferreira | Leandro | 1959-03-17 | [135349](https://www.transfermarkt.de/x/profil/spieler/135349) | ja |
| `leaozinho` | Rafael Leão | Rafael Leão | 1999-06-10 | [357164](https://www.transfermarkt.de/x/profil/spieler/357164) | ja |
| `leeson` | Lee Kang-in | Lee Kang-in | 2001-02-19 | [557149](https://www.transfermarkt.de/x/profil/spieler/557149) | ja |
| `lehmkuhl` | Jens Lehmann | Jens Lehmann | 1969-11-10 | [122](https://www.transfermarkt.de/x/profil/spieler/122) | ja |
| `leitaoribas` | Adriano Leite | Adriano | 1982-02-17 | [5876](https://www.transfermarkt.de/x/profil/spieler/5876) | ja |
| `lemarchal` | Thomas Lemar | Thomas Lemar | 1995-11-12 | [205562](https://www.transfermarkt.de/x/profil/spieler/205562) | ja |
| `lerbjerg` | Søren Lerby | Søren Lerby | 1958-02-01 | [95374](https://www.transfermarkt.de/x/profil/spieler/95374) | ja |
| `lewadowiak` | Robert Lewandowski | Robert Lewandowski | 1988-08-21 | [38253](https://www.transfermarkt.de/x/profil/spieler/38253) | ja |
| `lewisham` | Rico Lewis | Rico Lewis | 2004-11-21 | [701057](https://www.transfermarkt.de/x/profil/spieler/701057) | ja |
| `limeira` | Pepe Lima Ferreira | Pepe | 1983-02-26 | [14132](https://www.transfermarkt.de/x/profil/spieler/14132) | ja |
| `linacre` | Gary Lineker | Gary Lineker | 1960-11-30 | [22256](https://www.transfermarkt.de/x/profil/spieler/22256) | ja |
| `litmasalo` | Jari Litmanen | Jari Litmanen | 1971-02-20 | [4675](https://www.transfermarkt.de/x/profil/spieler/4675) | ja |
| `littbaske` | Pierre Littbarski | Pierre Littbarski | 1960-04-16 | [87902](https://www.transfermarkt.de/x/profil/spieler/87902) | ja |
| `llorenzac` | Hugo Lloris | Hugo Lloris | 1986-12-26 | [17965](https://www.transfermarkt.de/x/profil/spieler/17965) | ja |
| `lopezini` | Claudio López | Claudio López | 1974-07-17 | [3418](https://www.transfermarkt.de/x/profil/spieler/3418) | ja |
| `lozaneda` | Hirving Lozano | Hirving Lozano | 1995-07-30 | [316889](https://www.transfermarkt.de/x/profil/spieler/316889) | ja |
| `lucimario` | Lúcio Ferreira | Lúcio | 1978-05-08 | [77](https://www.transfermarkt.de/x/profil/spieler/77) | ja |
| `lukamba` | Romelu Lukaku | Romelu Lukaku | 1993-05-13 | [96341](https://www.transfermarkt.de/x/profil/spieler/96341) | ja |
| `mac-allenby` | Alexis Mac Allister | Alexis Mac Allister | 1998-12-24 | [534033](https://www.transfermarkt.de/x/profil/spieler/534033) | ja |
| `madjerane` | Rabah Madjer | Rabah Madjer | 1958-12-15 | [117747](https://www.transfermarkt.de/x/profil/spieler/117747) | ja |
| `mahrezane` | Riyad Mahrez | Riyad Mahrez | 1991-02-21 | [171424](https://www.transfermarkt.de/x/profil/spieler/171424) | ja |
| `mainwaring` | Kobbie Mainoo | Kobbie Mainoo | 2005-04-19 | [820374](https://www.transfermarkt.de/x/profil/spieler/820374) | ja |
| `maldinetti` | Paolo Maldini | Paolo Maldini | 1968-06-26 | [5803](https://www.transfermarkt.de/x/profil/spieler/5803) | ja |
| `maloudere` | Florent Malouda | Florent Malouda | 1980-06-13 | [5461](https://www.transfermarkt.de/x/profil/spieler/5461) | ja |
| `mancinelli` | Roberto Mancini | Roberto Mancini | 1964-11-27 | [68204](https://www.transfermarkt.de/x/profil/spieler/68204) | ja |
| `mandzurevic` | Mario Mandžukić | Mario Mandžukić | 1986-05-21 | [34572](https://www.transfermarkt.de/x/profil/spieler/34572) | ja |
| `manesse` | Sadio Mané | Sadio Mané | 1992-04-10 | [200512](https://www.transfermarkt.de/x/profil/spieler/200512) | ja |
| `maradano` | Diego Maradona | Diego Maradona | 1960-10-30 | [8024](https://www.transfermarkt.de/x/profil/spieler/8024) | ja |
| `marquina` | Rafael Márquez | Rafa Márquez | 1979-02-13 | [2904](https://www.transfermarkt.de/x/profil/spieler/2904) | ja |
| `martinoli` | Lautaro Martínez | Lautaro Martínez | 1997-08-22 | [406625](https://www.transfermarkt.de/x/profil/spieler/406625) | ja |
| `mascheretti` | Javier Mascherano | Javier Mascherano | 1984-06-08 | [19981](https://www.transfermarkt.de/x/profil/spieler/19981) | ja |
| `mastrantonio` | Franco Mastantuono | Franco Mastantuono | 2007-08-14 | [1057316](https://www.transfermarkt.de/x/profil/spieler/1057316) | ja |
| `matthesius` | Lothar Matthäus | Lothar Matthäus | 1961-03-21 | [1527](https://www.transfermarkt.de/x/profil/spieler/1527) | ja |
| `mbappou` | Kylian Mbappé | Kylian Mbappé | 1998-12-20 | [342229](https://www.transfermarkt.de/x/profil/spieler/342229) | ja |
| `mccarthage` | Benni McCarthy | Benni McCarthy | 1977-11-12 | [3091](https://www.transfermarkt.de/x/profil/spieler/3091) | ja |
| `mcgrattery` | Paul McGrath | Paul McGrath | 1959-12-04 | [102492](https://www.transfermarkt.de/x/profil/spieler/102492) | ja |
| `mcmenamy` | Steve McManaman | Steve McManaman | 1972-02-11 | [3980](https://www.transfermarkt.de/x/profil/spieler/3980) | ja |
| `meierling` | Sepp Maier | Sepp Maier | 1944-02-28 | [89550](https://www.transfermarkt.de/x/profil/spieler/89550) | ja |
| `mendiburu` | Gaizka Mendieta | Gaizka Mendieta | 1974-03-27 | [7603](https://www.transfermarkt.de/x/profil/spieler/7603) | ja |
| `mendoncal` | Nuno Mendes | Nuno Mendes | 2002-06-19 | [616341](https://www.transfermarkt.de/x/profil/spieler/616341) | ja |
| `mertenshagen` | Per Mertesacker | Per Mertesacker | 1984-09-29 | [6710](https://www.transfermarkt.de/x/profil/spieler/6710) | ja |
| `messini` | Lionel Messi | Lionel Messi | 1987-06-24 | [28003](https://www.transfermarkt.de/x/profil/spieler/28003) | ja |
| `michelena` | José Miguel González Míchel | Míchel | 1963-03-23 | [117613](https://www.transfermarkt.de/x/profil/spieler/117613) | ja |
| `mileson` | Lewis Miley | Lewis Miley | 2006-05-01 | [922769](https://www.transfermarkt.de/x/profil/spieler/922769) | ja |
| `milikowski` | Arkadiusz Milik | Arkadiusz Milik | 1994-02-28 | [191891](https://www.transfermarkt.de/x/profil/spieler/191891) | ja |
| `militaozinho` | Éder Militão | Éder Militão | 1998-01-18 | [401530](https://www.transfermarkt.de/x/profil/spieler/401530) | ja |
| `millard` | Roger Milla | Roger Milla | 1952-05-20 | [88989](https://www.transfermarkt.de/x/profil/spieler/88989) | ja |
| `minamori` | Takumi Minamino | Takumi Minamino | 1995-01-16 | [165793](https://www.transfermarkt.de/x/profil/spieler/165793) | ja |
| `miurasaki` | Kazuyoshi Miura | Kazuyoshi Miura | 1967-02-26 | [112589](https://www.transfermarkt.de/x/profil/spieler/112589) | ja |
| `modrinic` | Luka Modrić | Luka Modric | 1985-09-09 | [27992](https://www.transfermarkt.de/x/profil/spieler/27992) | ja |
| `moerlein` | Andreas Möller | Andreas Möller | 1967-09-02 | [124](https://www.transfermarkt.de/x/profil/spieler/124) | ja |
| `mokoena` | Youssoufa Moukoko | Youssoufa Moukoko | 2004-11-20 | [467720](https://www.transfermarkt.de/x/profil/spieler/467720) | ja |
| `mollering` | Hansi Müller | Hansi Müller | 1957-07-27 | [97158](https://www.transfermarkt.de/x/profil/spieler/97158) | ja |
| `moorcroft` | Mikey Moore | Mikey Moore | 2007-08-12 | [1011147](https://www.transfermarkt.de/x/profil/spieler/1011147) | ja |
| `morenilla` | Sávio Moreira | Sávio | 2004-04-10 | [743591](https://www.transfermarkt.de/x/profil/spieler/743591) | ja |
| `moriendo` | Fernando Morientes | Fernando Morientes | 1976-04-05 | [7531](https://www.transfermarkt.de/x/profil/spieler/7531) | ja |
| `mostowenko` | Aleksandr Mostovoi | Aleksandr Mostovoy | 1968-08-22 | [7556](https://www.transfermarkt.de/x/profil/spieler/7556) | ja |
| `mottarelli` | Thiago Motta | Thiago Motta | 1982-08-28 | [7602](https://www.transfermarkt.de/x/profil/spieler/7602) | ja |
| `mountford` | Mason Mount | Mason Mount | 1999-01-10 | [346483](https://www.transfermarkt.de/x/profil/spieler/346483) | ja |
| `mudrenko` | Mykhailo Mudryk | Mykhaylo Mudryk | 2001-01-05 | [537860](https://www.transfermarkt.de/x/profil/spieler/537860) | ja |
| `muellerheim` | Thomas Müller | Thomas Müller | 1989-09-13 | [58358](https://www.transfermarkt.de/x/profil/spieler/58358) | ja |
| `muellner` | Gerd Müller | Gerd Müller | 1945-11-03 | [35604](https://www.transfermarkt.de/x/profil/spieler/35604) | ja |
| `musalla` | Jamal Musiala | Jamal Musiala | 2003-02-26 | [580195](https://www.transfermarkt.de/x/profil/spieler/580195) | ja |
| `nakaoka` | Hidetoshi Nakata | Hidetoshi Nakata | 1977-01-22 | [5875](https://www.transfermarkt.de/x/profil/spieler/5875) | ja |
| `nakayasu` | Shunsuke Nakamura | Shunsuke Nakamura | 1978-06-24 | [6069](https://www.transfermarkt.de/x/profil/spieler/6069) | ja |
| `nanizinho` | Luís Nani | Nani | 1986-11-17 | [33706](https://www.transfermarkt.de/x/profil/spieler/33706) | ja |
| `navasquillo` | Jesús Navas | Jesús Navas | 1985-11-21 | [15956](https://www.transfermarkt.de/x/profil/spieler/15956) | ja |
| `ndidiama` | Wilfred Ndidi | Wilfred Ndidi | 1996-12-16 | [274839](https://www.transfermarkt.de/x/profil/spieler/274839) | ja |
| `nedvidek` | Pavel Nedvěd | Pavel Nedved | 1972-08-30 | [3603](https://www.transfermarkt.de/x/profil/spieler/3603) | ja |
| `neeskamp` | Johan Neeskens | Johan Neeskens | 1951-09-15 | [135643](https://www.transfermarkt.de/x/profil/spieler/135643) | ja |
| `neimarcos` | Neymar Santos | Neymar | 1992-02-05 | [68290](https://www.transfermarkt.de/x/profil/spieler/68290) | ja |
| `nestorini` | Alessandro Nesta | Alessandro Nesta | 1976-03-19 | [4171](https://www.transfermarkt.de/x/profil/spieler/4171) | ja |
| `neuerer` | Manuel Neuer | Manuel Neuer | 1986-03-27 | [17259](https://www.transfermarkt.de/x/profil/spieler/17259) | ja |
| `neuvilliard` | Oliver Neuville | Oliver Neuville | 1973-05-01 | [81](https://www.transfermarkt.de/x/profil/spieler/81) | ja |
| `nevilleton` | Gary Neville | Gary Neville | 1975-02-18 | [3403](https://www.transfermarkt.de/x/profil/spieler/3403) | ja |
| `ngumbo` | Rio Ngumoha | Rio Ngumoha | 2008-08-29 | [1108466](https://www.transfermarkt.de/x/profil/spieler/1108466) | ja |
| `niguelas` | Saúl Ñíguez | Saúl Ñíguez | 1994-11-21 | [148928](https://www.transfermarkt.de/x/profil/spieler/148928) | ja |
| `nkondalo` | Thomas N'Kono | Thomas N'Kono | 1955-07-20 | [102612](https://www.transfermarkt.de/x/profil/spieler/102612) | ja |
| `nunalva` | Darwin Núñez | Darwin Núñez | 1999-06-24 | [546543](https://www.transfermarkt.de/x/profil/spieler/546543) | ja |
| `nusavik` | Antonio Nusa | Antonio Nusa | 2005-04-17 | [894914](https://www.transfermarkt.de/x/profil/spieler/894914) | ja |
| `nwankwere` | Ethan Nwaneri | Ethan Nwaneri | 2007-03-21 | [890719](https://www.transfermarkt.de/x/profil/spieler/890719) | ja |
| `obimikelu` | John Obi Mikel | John Obi Mikel | 1987-04-22 | [30739](https://www.transfermarkt.de/x/profil/spieler/30739) | ja |
| `oblakovic` | Jan Oblak | Jan Oblak | 1993-01-07 | [121483](https://www.transfermarkt.de/x/profil/spieler/121483) | ja |
| `ochoterena` | Guillermo Ochoa | Guillermo Ochoa | 1985-07-13 | [29559](https://www.transfermarkt.de/x/profil/spieler/29559) | ja |
| `oezilhan` | Mesut Özil | Mesut Özil | 1988-10-15 | [35664](https://www.transfermarkt.de/x/profil/spieler/35664) | ja |
| `okochukwu` | Jay-Jay Okocha | Jay-Jay Okocha | 1973-08-14 | [3708](https://www.transfermarkt.de/x/profil/spieler/3708) | ja |
| `olicevac` | Ivica Olić | Ivica Olic | 1979-09-14 | [7427](https://www.transfermarkt.de/x/profil/spieler/7427) | ja |
| `olisante` | Michael Olise | Michael Olise | 2001-12-12 | [566723](https://www.transfermarkt.de/x/profil/spieler/566723) | ja |
| `olisemeka` | Sunday Oliseh | Sunday Oliseh | 1974-09-14 | [127](https://www.transfermarkt.de/x/profil/spieler/127) | ja |
| `oliveirense` | Bebeto Oliveira | Bebeto | 1964-02-16 | [26541](https://www.transfermarkt.de/x/profil/spieler/26541) | ja |
| `oliveirinha` | Raí Oliveira | Raí | 1965-05-15 | [102583](https://www.transfermarkt.de/x/profil/spieler/102583) | ja |
| `olmedilla` | Dani Olmo | Dani Olmo | 1998-05-07 | [293385](https://www.transfermarkt.de/x/profil/spieler/293385) | ja |
| `onambele` | André Onana | André Onana | 1996-04-02 | [234509](https://www.transfermarkt.de/x/profil/spieler/234509) | ja |
| `onodera` | Shinji Ono | Shinji Ono | 1979-09-27 | [4379](https://www.transfermarkt.de/x/profil/spieler/4379) | ja |
| `ortiguera` | Ariel Ortega | Ariel Ortega | 1974-03-04 | [4147](https://www.transfermarkt.de/x/profil/spieler/4147) | ja |
| `osimaku` | Victor Osimhen | Victor Osimhen | 1998-12-29 | [401923](https://www.transfermarkt.de/x/profil/spieler/401923) | ja |
| `ouedragobah` | Assan Ouédraogo | Assan Ouédraogo | 2006-05-09 | [897424](https://www.transfermarkt.de/x/profil/spieler/897424) | ja |
| `overmeer` | Marc Overmars | Marc Overmars | 1973-03-29 | [3513](https://www.transfermarkt.de/x/profil/spieler/3513) | ja |
| `owensby` | Michael Owen | Michael Owen | 1979-12-14 | [1397](https://www.transfermarkt.de/x/profil/spieler/1397) | ja |
| `oxleychambers` | Alex Oxlade-Chamberlain | Alex Oxlade-Chamberlain | 1993-08-15 | [143424](https://www.transfermarkt.de/x/profil/spieler/143424) | ja |
| `paezquez` | Kendry Páez | Kendry Páez | 2007-05-04 | [1052439](https://www.transfermarkt.de/x/profil/spieler/1052439) | ja |
| `palmerston` | Cole Palmer | Cole Palmer | 2002-05-06 | [568177](https://www.transfermarkt.de/x/profil/spieler/568177) | ja |
| `papinaud` | Jean-Pierre Papin | Jean-Pierre Papin | 1963-11-05 | [17168](https://www.transfermarkt.de/x/profil/spieler/17168) | ja |
| `parkson` | Park Ji-sung | Park Ji-sung | 1981-02-25 | [4592](https://www.transfermarkt.de/x/profil/spieler/4592) | ja |
| `parteyson` | Thomas Partey | Thomas Partey | 1993-06-13 | [230784](https://www.transfermarkt.de/x/profil/spieler/230784) | ja |
| `passarola` | Daniel Passarella | Daniel Passarella | 1953-05-25 | [116735](https://www.transfermarkt.de/x/profil/spieler/116735) | ja |
| `patolino` | Alexandre Pato | Alexandre Pato | 1989-09-02 | [37579](https://www.transfermarkt.de/x/profil/spieler/37579) | ja |
| `pavlovski` | Aleksandar Pavlović | Aleksandar Pavlovic | 2004-05-03 | [792380](https://www.transfermarkt.de/x/profil/spieler/792380) | ja |
| `pazmino` | Rubén Paz | Rubén Paz | 1959-08-08 | [116074](https://www.transfermarkt.de/x/profil/spieler/116074) | ja |
| `pazzini` | Nico Paz | Nico Paz | 2004-09-08 | [948294](https://www.transfermarkt.de/x/profil/spieler/948294) | ja |
| `pearceford` | Stuart Pearce | Stuart Pearce | 1962-04-24 | [101317](https://www.transfermarkt.de/x/profil/spieler/101317) | ja |
| `pelewa` | Abédi Pelé | Abédi Pelé | 1964-11-05 | [6657](https://www.transfermarkt.de/x/profil/spieler/6657) | ja |
| `perisinovic` | Ivan Perišić | Ivan Perisic | 1989-02-02 | [42460](https://www.transfermarkt.de/x/profil/spieler/42460) | ja |
| `pernambuquinho` | Juninho Pernambucano | Juninho Pernambucano | 1975-01-30 | [5354](https://www.transfermarkt.de/x/profil/spieler/5354) | ja |
| `pfaffaert` | Jean-Marie Pfaff | Jean-Marie Pfaff | 1953-12-04 | [95378](https://www.transfermarkt.de/x/profil/spieler/95378) | ja |
| `pierro` | Alessandro Del Piero | Alessandro Del Piero | 1974-11-09 | [4289](https://www.transfermarkt.de/x/profil/spieler/4289) | ja |
| `piquerol` | Gerard Piqué | Gerard Piqué | 1987-02-02 | [18944](https://www.transfermarkt.de/x/profil/spieler/18944) | ja |
| `pirlotti` | Andrea Pirlo | Andrea Pirlo | 1979-05-19 | [5817](https://www.transfermarkt.de/x/profil/spieler/5817) | ja |
| `pizarreta` | Claudio Pizarro | Claudio Pizarro | 1978-10-03 | [532](https://www.transfermarkt.de/x/profil/spieler/532) | ja |
| `platanis` | Michel Platini | Michel Platini | 1955-06-21 | [88994](https://www.transfermarkt.de/x/profil/spieler/88994) | ja |
| `pobornik` | Karel Poborský | Karel Poborský | 1972-03-30 | [3420](https://www.transfermarkt.de/x/profil/spieler/3420) | ja |
| `podolskywitt` | Lukas Podolski | Lukas Podolski | 1985-06-04 | [15185](https://www.transfermarkt.de/x/profil/spieler/15185) | ja |
| `pogbanga` | Paul Pogba | Paul Pogba | 1993-03-15 | [122153](https://www.transfermarkt.de/x/profil/spieler/122153) | ja |
| `polsterhofer` | Toni Polster | Toni Polster | 1964-03-10 | [22416](https://www.transfermarkt.de/x/profil/spieler/22416) | ja |
| `popesculescu` | Gheorghe Popescu | Gheorghe Popescu | 1967-10-09 | [3129](https://www.transfermarkt.de/x/profil/spieler/3129) | ja |
| `postiguera` | Luis García Postigo | Luis García | 1969-06-01 | [80024](https://www.transfermarkt.de/x/profil/spieler/80024) | ja |
| `prosinkovic` | Robert Prosinečki | Robert Prosinecki | 1969-01-12 | [8013](https://www.transfermarkt.de/x/profil/spieler/8013) | ja |
| `protasenko` | Oleh Protasov | Oleg Protasov | 1964-02-04 | [106921](https://www.transfermarkt.de/x/profil/spieler/106921) | ja |
| `prudhommeau` | Michel Preud'homme | Michel Preud'homme | 1959-01-24 | [34524](https://www.transfermarkt.de/x/profil/spieler/34524) | ja |
| `puljevic` | Christian Pulisic | Christian Pulisic | 1998-09-18 | [315779](https://www.transfermarkt.de/x/profil/spieler/315779) | ja |
| `puyarri` | Carles Puyol | Carles Puyol | 1978-04-13 | [7594](https://www.transfermarkt.de/x/profil/spieler/7594) | ja |
| `quarteira` | Ricardo Quaresma | Ricardo Quaresma | 1983-09-26 | [4188](https://www.transfermarkt.de/x/profil/spieler/4188) | ja |
| `quendanha` | Geovany Quenda | Geovany Quenda | 2007-04-30 | [1138758](https://www.transfermarkt.de/x/profil/spieler/1138758) | ja |
| `rakitovac` | Ivan Rakitić | Ivan Rakitic | 1988-03-10 | [32467](https://www.transfermarkt.de/x/profil/spieler/32467) | ja |
| `ramosinho` | Gonçalo Ramos | Gonçalo Ramos | 2001-06-20 | [550550](https://www.transfermarkt.de/x/profil/spieler/550550) | ja |
| `ramoso` | Sergio Ramos | Sergio Ramos | 1986-03-30 | [25557](https://www.transfermarkt.de/x/profil/spieler/25557) | ja |
| `ramseyford` | Aaron Ramsey | Aaron Ramsey | 1990-12-26 | [50057](https://www.transfermarkt.de/x/profil/spieler/50057) | ja |
| `rashleigh` | Marcus Rashford | Marcus Rashford | 1997-10-31 | [258923](https://www.transfermarkt.de/x/profil/spieler/258923) | ja |
| `rebrovenko` | Serhiy Rebrov | Sergiy Rebrov | 1974-06-03 | [3122](https://www.transfermarkt.de/x/profil/spieler/3122) | ja |
| `redondilla` | Fernando Redondo | Fernando Redondo | 1969-06-06 | [5811](https://www.transfermarkt.de/x/profil/spieler/5811) | ja |
| `renselink` | Rob Rensenbrink | Rob Rensenbrink | 1947-07-22 | [135644](https://www.transfermarkt.de/x/profil/spieler/135644) | ja |
| `resurreno` | Jorge Resurrección Koke | Koke | 1992-01-08 | [74229](https://www.transfermarkt.de/x/profil/spieler/74229) | ja |
| `reusinger` | Marco Reus | Marco Reus | 1989-05-31 | [35207](https://www.transfermarkt.de/x/profil/spieler/35207) | ja |
| `ribeirao` | Diego Ribas | Diego | 1985-02-28 | [4248](https://www.transfermarkt.de/x/profil/spieler/4248) | ja |
| `riberac` | Franck Ribéry | Franck Ribéry | 1983-04-07 | [22068](https://www.transfermarkt.de/x/profil/spieler/22068) | ja |
| `riceworth` | Declan Rice | Declan Rice | 1999-01-14 | [357662](https://www.transfermarkt.de/x/profil/spieler/357662) | ja |
| `rijkhaart` | Frank Rijkaard | Frank Rijkaard | 1962-09-30 | [70667](https://www.transfermarkt.de/x/profil/spieler/70667) | ja |
| `riquezal` | Juan Román Riquelme | Juan Román Riquelme | 1978-06-24 | [3854](https://www.transfermarkt.de/x/profil/spieler/3854) | ja |
| `rivalto` | Rivaldo Ferreira | Rivaldo | 1972-04-19 | [3372](https://www.transfermarkt.de/x/profil/spieler/3372) | ja |
| `rivelao` | Roberto Rivellino | Rivellino | 1946-01-01 | [10201](https://www.transfermarkt.de/x/profil/spieler/10201) | ja |
| `robbema` | Arjen Robben | Arjen Robben | 1984-01-23 | [4360](https://www.transfermarkt.de/x/profil/spieler/4360) | ja |
| `robertinho` | José Roberto da Silva Júnior | Zé Roberto | 1974-07-06 | [89](https://www.transfermarkt.de/x/profil/spieler/89) | ja |
| `robertshaw` | Andrew Robertson | Andrew Robertson | 1994-03-11 | [234803](https://www.transfermarkt.de/x/profil/spieler/234803) | ja |
| `robshaw` | Bryan Robson | Bryan Robson | 1957-01-11 | [101382](https://www.transfermarkt.de/x/profil/spieler/101382) | ja |
| `rodrigal` | James Rodríguez | James Rodríguez | 1991-07-12 | [88103](https://www.transfermarkt.de/x/profil/spieler/88103) | ja |
| `rojasco` | Marcos Rojo | Marcos Rojo | 1990-03-20 | [93176](https://www.transfermarkt.de/x/profil/spieler/93176) | ja |
| `romarinho` | Romário Faria | Romário | 1966-01-29 | [7942](https://www.transfermarkt.de/x/profil/spieler/7942) | ja |
| `ronaldao` | Ronaldo Nazário | Ronaldo | 1976-09-18 | [3140](https://www.transfermarkt.de/x/profil/spieler/3140) | ja |
| `ronaldelo` | Ronaldinho Gaúcho | Ronaldinho | 1980-03-21 | [3373](https://www.transfermarkt.de/x/profil/spieler/3373) | ja |
| `ronalvo` | Cristiano Ronaldo | Cristiano Ronaldo | 1985-02-05 | [8198](https://www.transfermarkt.de/x/profil/spieler/8198) | ja |
| `rooneham` | Wayne Rooney | Wayne Rooney | 1985-10-24 | [3332](https://www.transfermarkt.de/x/profil/spieler/3332) | ja |
| `roquinho` | Vitor Roque | Vitor Roque | 2005-02-28 | [943837](https://www.transfermarkt.de/x/profil/spieler/943837) | ja |
| `rosmaricky` | Tomáš Rosický | Tomas Rosicky | 1980-10-04 | [132](https://www.transfermarkt.de/x/profil/spieler/132) | ja |
| `rossano` | Fernandinho Roza | Fernandinho | 1985-05-04 | [26267](https://www.transfermarkt.de/x/profil/spieler/26267) | ja |
| `rossari` | Paolo Rossi | Paolo Rossi | 1956-09-23 | [116757](https://www.transfermarkt.de/x/profil/spieler/116757) | ja |
| `rudigersen` | Antonio Rüdiger | Antonio Rüdiger | 1993-03-03 | [86202](https://www.transfermarkt.de/x/profil/spieler/86202) | ja |
| `ruggerotti` | Óscar Ruggeri | Oscar Ruggeri | 1962-01-26 | [102214](https://www.transfermarkt.de/x/profil/spieler/102214) | ja |
| `rummenhoff` | Karl-Heinz Rummenigge | Karl-Heinz Rummenigge | 1955-09-25 | [72343](https://www.transfermarkt.de/x/profil/spieler/72343) | ja |
| `rushworth` | Ian Rush | Ian Rush | 1961-10-20 | [145743](https://www.transfermarkt.de/x/profil/spieler/145743) | ja |
| `saarloos` | Edwin van der Sar | Edwin van der Sar | 1970-10-29 | [3516](https://www.transfermarkt.de/x/profil/spieler/3516) | ja |
| `sakaria` | Bukayo Saka | Bukayo Saka | 2001-09-05 | [433177](https://www.transfermarkt.de/x/profil/spieler/433177) | ja |
| `salahi` | Mohamed Salah | Mohamed Salah | 1992-06-15 | [148455](https://www.transfermarkt.de/x/profil/spieler/148455) | ja |
| `salazar` | Marcelo Salas | Marcelo Salas | 1974-12-24 | [3415](https://www.transfermarkt.de/x/profil/spieler/3415) | ja |
| `salgueiro` | Míchel Salgado | Míchel Salgado | 1975-10-22 | [7515](https://www.transfermarkt.de/x/profil/spieler/7515) | ja |
| `salinguet` | William Saliba | William Saliba | 2001-03-24 | [495666](https://www.transfermarkt.de/x/profil/spieler/495666) | ja |
| `sammler` | Matthias Sammer | Matthias Sammer | 1967-09-05 | [77010](https://www.transfermarkt.de/x/profil/spieler/77010) | ja |
| `sanchetti` | Alexis Sánchez | Alexis Sánchez | 1988-12-19 | [40433](https://www.transfermarkt.de/x/profil/spieler/40433) | ja |
| `sanchiz` | Hugo Sánchez | Hugo Sánchez | 1958-07-11 | [84528](https://www.transfermarkt.de/x/profil/spieler/84528) | ja |
| `sanchoway` | Jadon Sancho | Jadon Sancho | 2000-03-25 | [401173](https://www.transfermarkt.de/x/profil/spieler/401173) | ja |
| `sanogo` | Leroy Sané | Leroy Sané | 1996-01-11 | [192565](https://www.transfermarkt.de/x/profil/spieler/192565) | ja |
| `sansworth` | Kenny Sansom | Kenny Sansom | 1958-09-26 | [117195](https://www.transfermarkt.de/x/profil/spieler/117195) | ja |
| `savinelli` | Javier Saviola | Javier Saviola | 1981-12-11 | [7611](https://www.transfermarkt.de/x/profil/spieler/7611) | ja |
| `scalvetti` | Giorgio Scalvini | Giorgio Scalvini | 2003-12-11 | [571604](https://www.transfermarkt.de/x/profil/spieler/571604) | ja |
| `schewtschenkow` | Andrij Schewtschenko | Andriy Shevchenko | 1976-09-29 | [3522](https://www.transfermarkt.de/x/profil/spieler/3522) | ja |
| `schmeelbach` | Peter Schmeichel | Peter Schmeichel | 1963-11-18 | [3465](https://www.transfermarkt.de/x/profil/spieler/3465) | ja |
| `schneidewind` | Bernd Schneider | Bernd Schneider | 1973-11-17 | [90](https://www.transfermarkt.de/x/profil/spieler/90) | ja |
| `scholfield` | Paul Scholes | Paul Scholes | 1974-11-16 | [3397](https://www.transfermarkt.de/x/profil/spieler/3397) | ja |
| `schollmeier` | Mehmet Scholl | Mehmet Scholl | 1970-10-16 | [217](https://www.transfermarkt.de/x/profil/spieler/217) | ja |
| `schuhmeister` | Toni Schumacher | Toni Schumacher | 1954-03-06 | [39670](https://www.transfermarkt.de/x/profil/spieler/39670) | ja |
| `schusterle` | Bernd Schuster | Bernd Schuster | 1959-12-22 | [8025](https://www.transfermarkt.de/x/profil/spieler/8025) | ja |
| `schweinsberger` | Bastian Schweinsteiger | Bastian Schweinsteiger | 1984-08-01 | [2514](https://www.transfermarkt.de/x/profil/spieler/2514) | ja |
| `scifonetti` | Enzo Scifo | Enzo Scifo | 1966-02-19 | [15547](https://www.transfermarkt.de/x/profil/spieler/15547) | ja |
| `scirelli` | Gaetano Scirea | Gaetano Scirea | 1953-05-25 | [116740](https://www.transfermarkt.de/x/profil/spieler/116740) | ja |
| `secharek` | Petr Čech | Petr Cech | 1982-05-20 | [5658](https://www.transfermarkt.de/x/profil/spieler/5658) | ja |
| `seedorpen` | Clarence Seedorf | Clarence Seedorf | 1976-04-01 | [4168](https://www.transfermarkt.de/x/profil/spieler/4168) | ja |
| `senorans` | Juan Antonio Señor | Juan Señor | 1958-08-26 | [117610](https://www.transfermarkt.de/x/profil/spieler/117610) | ja |
| `seonheung` | Son Heung-min | Heung-min Son | 1992-07-08 | [91845](https://www.transfermarkt.de/x/profil/spieler/91845) | ja |
| `seskovic` | Benjamin Šeško | Benjamin Sesko | 2003-05-31 | [627442](https://www.transfermarkt.de/x/profil/spieler/627442) | ja |
| `sforzetti` | Ciriaco Sforza | Ciriaco Sforza | 1970-03-02 | [219](https://www.transfermarkt.de/x/profil/spieler/219) | ja |
| `shearwood` | Alan Shearer | Alan Shearer | 1970-08-13 | [3110](https://www.transfermarkt.de/x/profil/spieler/3110) | ja |
| `silvanildo` | Mauro Silva | Mauro Silva | 1968-01-12 | [15476](https://www.transfermarkt.de/x/profil/spieler/15476) | ja |
| `silvares` | Bernardo Silva | Bernardo Silva | 1994-08-10 | [241641](https://www.transfermarkt.de/x/profil/spieler/241641) | ja |
| `silvasanto` | David Silva | David Silva | 1986-01-08 | [35518](https://www.transfermarkt.de/x/profil/spieler/35518) | ja |
| `silverio` | Thiago Silva | Thiago Silva | 1984-09-22 | [29241](https://www.transfermarkt.de/x/profil/spieler/29241) | ja |
| `simonetti` | Diego Simeone | Diego Simeone | 1970-04-28 | [5841](https://www.transfermarkt.de/x/profil/spieler/5841) | ja |
| `simonetti-xan` | Xavi Simons | Xavi Simons | 2003-04-21 | [566931](https://www.transfermarkt.de/x/profil/spieler/566931) | ja |
| `simonsgaard` | Allan Simonsen | Allan Simonsen | 1952-12-15 | [8026](https://www.transfermarkt.de/x/profil/spieler/8026) | ja |
| `skuhrovsky` | Tomáš Skuhravý | Tomas Skuhravy | 1965-09-07 | [106968](https://www.transfermarkt.de/x/profil/spieler/106968) | ja |
| `sneijderhof` | Wesley Sneijder | Wesley Sneijder | 1984-06-09 | [4673](https://www.transfermarkt.de/x/profil/spieler/4673) | ja |
| `sofocles` | Sócrates Brasileiro | Sócrates | 1954-02-19 | [117633](https://www.transfermarkt.de/x/profil/spieler/117633) | ja |
| `solskjeret` | Ole Gunnar Solskjær | Ole Gunnar Solskjaer | 1973-02-26 | [3394](https://www.transfermarkt.de/x/profil/spieler/3394) | ja |
| `sounesby` | Graeme Souness | Graeme Souness | 1953-05-06 | [116155](https://www.transfermarkt.de/x/profil/spieler/116155) | ja |
| `souzinha` | Robson de Souza Robinho | Robinho | 1984-01-25 | [15511](https://www.transfermarkt.de/x/profil/spieler/15511) | ja |
| `stamhuis` | Jaap Stam | Jaap Stam | 1972-07-17 | [3557](https://www.transfermarkt.de/x/profil/spieler/3557) | ja |
| `sterlingham` | Raheem Sterling | Raheem Sterling | 1994-12-08 | [134425](https://www.transfermarkt.de/x/profil/spieler/134425) | ja |
| `stieleck` | Uli Stielike | Uli Stielike | 1954-11-15 | [89555](https://www.transfermarkt.de/x/profil/spieler/89555) | ja |
| `stoitschew` | Hristo Stoitschkow | Hristo Stoichkov | 1966-02-08 | [7938](https://www.transfermarkt.de/x/profil/spieler/7938) | ja |
| `stojkovac` | Dragan Stojković | Dragan Stojkovic | 1965-03-03 | [102704](https://www.transfermarkt.de/x/profil/spieler/102704) | ja |
| `stoneham` | John Stones | John Stones | 1994-05-28 | [186590](https://www.transfermarkt.de/x/profil/spieler/186590) | ja |
| `strachley` | Gordon Strachan | Gordon Strachan | 1957-02-09 | [116156](https://www.transfermarkt.de/x/profil/spieler/116156) | ja |
| `strunzinger` | Thomas Strunz | Thomas Strunz | 1968-04-25 | [221](https://www.transfermarkt.de/x/profil/spieler/221) | ja |
| `sturrock` | Daniel Sturridge | Daniel Sturridge | 1989-09-01 | [47082](https://www.transfermarkt.de/x/profil/spieler/47082) | ja |
| `suarenas` | Claudio Suárez | Claudio Suárez | 1968-12-17 | [39494](https://www.transfermarkt.de/x/profil/spieler/39494) | ja |
| `suarte` | Luis Suárez | Luis Suárez | 1987-01-24 | [44352](https://www.transfermarkt.de/x/profil/spieler/44352) | ja |
| `sukerac` | Davor Šuker | Davor Suker | 1968-01-01 | [1407](https://www.transfermarkt.de/x/profil/spieler/1407) | ja |
| `sukruoglu` | Hakan Şükür | Hakan Şükür | 1971-09-01 | [3363](https://www.transfermarkt.de/x/profil/spieler/3363) | ja |
| `sulemann` | Niklas Süle | Niklas Süle | 1995-09-03 | [166601](https://www.transfermarkt.de/x/profil/spieler/166601) | ja |
| `susnjevic` | Safet Sušić | Safet Susic | 1955-04-13 | [102705](https://www.transfermarkt.de/x/profil/spieler/102705) | ja |
| `szczepanik` | Wojciech Szczęsny | Wojciech Szczesny | 1990-04-18 | [44058](https://www.transfermarkt.de/x/profil/spieler/44058) | ja |
| `szobotkai` | Dominik Szoboszlai | Dominik Szoboszlai | 2000-10-25 | [451276](https://www.transfermarkt.de/x/profil/spieler/451276) | ja |
| `taffarinho` | Cláudio Taffarel | Claudio Taffarel | 1966-05-08 | [5855](https://www.transfermarkt.de/x/profil/spieler/5855) | ja |
| `tchoumbou` | Aurélien Tchouaméni | Aurélien Tchouaméni | 2000-01-27 | [413112](https://www.transfermarkt.de/x/profil/spieler/413112) | ja |
| `telbanou` | Mathys Tel | Mathys Tel | 2005-04-27 | [801734](https://www.transfermarkt.de/x/profil/spieler/801734) | ja |
| `ter-stappen` | Marc-André ter Stegen | Marc-André ter Stegen | 1992-04-30 | [74857](https://www.transfermarkt.de/x/profil/spieler/74857) | ja |
| `terrance` | John Terry | John Terry | 1980-12-07 | [3160](https://www.transfermarkt.de/x/profil/spieler/3160) | ja |
| `tevelino` | Carlos Tevez | Carlos Tévez | 1984-02-05 | [4276](https://www.transfermarkt.de/x/profil/spieler/4276) | ja |
| `thomaschke` | Andreas Thom | Andreas Thom | 1965-09-07 | [356](https://www.transfermarkt.de/x/profil/spieler/356) | ja |
| `thurassin` | Lilian Thuram | Lilian Thuram | 1972-01-01 | [3521](https://www.transfermarkt.de/x/profil/spieler/3521) | ja |
| `tiganelle` | Jean Tigana | Jean Tigana | 1955-06-23 | [117501](https://www.transfermarkt.de/x/profil/spieler/117501) | ja |
| `timoumane` | Mohamed Timoumi | Mohamed Timoumi | 1960-01-15 | [117219](https://www.transfermarkt.de/x/profil/spieler/117219) | ja |
| `tomaszkiewicz` | Jan Tomaszewski | Jan Tomaszewski | 1948-01-09 | [141964](https://www.transfermarkt.de/x/profil/spieler/141964) | ja |
| `tomikawa` | Takehiro Tomiyasu | Takehiro Tomiyasu | 1998-11-05 | [331560](https://www.transfermarkt.de/x/profil/spieler/331560) | ja |
| `tonaletti` | Sandro Tonali | Sandro Tonali | 2000-05-08 | [397033](https://www.transfermarkt.de/x/profil/spieler/397033) | ja |
| `tonietti` | Luca Toni | Luca Toni | 1977-05-26 | [5980](https://www.transfermarkt.de/x/profil/spieler/5980) | ja |
| `torresano` | Fernando Torres | Fernando Torres | 1984-03-20 | [7767](https://www.transfermarkt.de/x/profil/spieler/7767) | ja |
| `tottarelli` | Francesco Totti | Francesco Totti | 1976-09-27 | [5958](https://www.transfermarkt.de/x/profil/spieler/5958) | ja |
| `tourekou` | Yaya Touré | Yaya Touré | 1983-05-13 | [13091](https://www.transfermarkt.de/x/profil/spieler/13091) | ja |
| `trezegnac` | David Trezeguet | David Trezeguet | 1977-10-15 | [4146](https://www.transfermarkt.de/x/profil/spieler/4146) | ja |
| `upamecou` | Dayot Upamecano | Dayot Upamecano | 1998-10-27 | [344695](https://www.transfermarkt.de/x/profil/spieler/344695) | ja |
| `uribarren` | Julio César Uribe | Julio César Uribe | 1958-05-09 | [133729](https://www.transfermarkt.de/x/profil/spieler/133729) | ja |
| `valdanetti` | Jorge Valdano | Jorge Valdano | 1955-10-04 | [116747](https://www.transfermarkt.de/x/profil/spieler/116747) | ja |
| `valderrosa` | Carlos Valderrama | Carlos Valderrama | 1961-09-02 | [88998](https://www.transfermarkt.de/x/profil/spieler/88998) | ja |
| `valmorena` | Federico Valverde | Federico Valverde | 1998-07-22 | [369081](https://www.transfermarkt.de/x/profil/spieler/369081) | ja |
| `van-aerlemans` | Berry van Aerle | Berry van Aerle | 1962-12-08 | [101050](https://www.transfermarkt.de/x/profil/spieler/101050) | ja |
| `van-breukhoven` | Hans van Breukelen | Hans van Breukelen | 1956-10-04 | [101051](https://www.transfermarkt.de/x/profil/spieler/101051) | ja |
| `van-der-vaartjes` | Rafael van der Vaart | Rafael van der Vaart | 1983-02-11 | [4192](https://www.transfermarkt.de/x/profil/spieler/4192) | ja |
| `van-nistelhoven` | Ruud van Nistelrooy | Ruud van Nistelrooy | 1976-07-01 | [3407](https://www.transfermarkt.de/x/profil/spieler/3407) | ja |
| `varanelle` | Raphaël Varane | Raphaël Varane | 1993-04-25 | [164770](https://www.transfermarkt.de/x/profil/spieler/164770) | ja |
| `vazqueron` | Rafael Martín Vázquez | Rafa Martín Vázquez | 1965-09-25 | [79567](https://www.transfermarkt.de/x/profil/spieler/79567) | ja |
| `vellmer` | Rudi Völler | Rudi Völler | 1960-04-13 | [13775](https://www.transfermarkt.de/x/profil/spieler/13775) | ja |
| `vercammen` | Franky Vercauteren | Frank Vercauteren | 1956-10-28 | [118168](https://www.transfermarkt.de/x/profil/spieler/118168) | ja |
| `vermeulens` | Arthur Vermeeren | Arthur Vermeeren | 2005-02-07 | [926694](https://www.transfermarkt.de/x/profil/spieler/926694) | ja |
| `veroncelli` | Juan Sebastián Verón | Juan Sebastián Verón | 1975-03-09 | [3143](https://www.transfermarkt.de/x/profil/spieler/3143) | ja |
| `verrazzo` | Marco Verratti | Marco Verratti | 1992-11-05 | [102558](https://www.transfermarkt.de/x/profil/spieler/102558) | ja |
| `viallardi` | Gianluca Vialli | Gianluca Vialli | 1964-07-09 | [16036](https://www.transfermarkt.de/x/profil/spieler/16036) | ja |
| `vidakov` | Nemanja Vidić | Nemanja Vidic | 1981-10-21 | [19726](https://www.transfermarkt.de/x/profil/spieler/19726) | ja |
| `vidaluce` | Arturo Vidal | Arturo Vidal | 1987-05-22 | [37666](https://www.transfermarkt.de/x/profil/spieler/37666) | ja |
| `vidmaric` | Mark Viduka | Mark Viduka | 1975-10-09 | [3242](https://www.transfermarkt.de/x/profil/spieler/3242) | ja |
| `vieiralle` | Patrick Vieira | Patrick Vieira | 1976-06-23 | [3183](https://www.transfermarkt.de/x/profil/spieler/3183) | ja |
| `vieiraosilva` | Marcelo Vieira | Marcelo | 1988-05-12 | [44501](https://www.transfermarkt.de/x/profil/spieler/44501) | ja |
| `vierinetti` | Christian Vieri | Christian Vieri | 1973-07-12 | [5797](https://www.transfermarkt.de/x/profil/spieler/5797) | ja |
| `villarejo` | David Villa | David Villa | 1981-12-03 | [7980](https://www.transfermarkt.de/x/profil/spieler/7980) | ja |
| `vinicinho` | Vinícius Júnior | Vinicius Junior | 2000-07-12 | [371998](https://www.transfermarkt.de/x/profil/spieler/371998) | ja |
| `vlasenovic` | Dušan Vlahović | Dušan Vlahović | 2000-01-28 | [357498](https://www.transfermarkt.de/x/profil/spieler/357498) | ja |
| `voroninski` | Andriy Voronin | Andrey Voronin | 1979-07-21 | [1075](https://www.transfermarkt.de/x/profil/spieler/1075) | ja |
| `vujadinovic` | Zlatko Vujović | Zlatko Vujovic | 1958-08-26 | [102706](https://www.transfermarkt.de/x/profil/spieler/102706) | ja |
| `vusnjevic` | Luka Vušković | Luka Vuskovic | 2007-02-17 | [892160](https://www.transfermarkt.de/x/profil/spieler/892160) | ja |
| `walkerdine` | Des Walker | Des Walker | 1965-11-26 | [10000](https://www.transfermarkt.de/x/profil/spieler/10000) | ja |
| `walkerley` | Kyle Walker | Kyle Walker | 1990-05-28 | [95424](https://www.transfermarkt.de/x/profil/spieler/95424) | ja |
| `wannerich` | Paul Wanner | Paul Wanner | 2005-12-23 | [900909](https://www.transfermarkt.de/x/profil/spieler/900909) | ja |
| `weahson` | George Weah | George Weah | 1966-10-01 | [8542](https://www.transfermarkt.de/x/profil/spieler/8542) | ja |
| `wernersen` | Timo Werner | Timo Werner | 1996-03-06 | [170527](https://www.transfermarkt.de/x/profil/spieler/170527) | ja |
| `wilkerton` | Ray Wilkins | Ray Wilkins | 1956-09-14 | [117197](https://www.transfermarkt.de/x/profil/spieler/117197) | ja |
| `williamsonoba` | Nico Williams | Nico Williams | 2002-07-12 | [709187](https://www.transfermarkt.de/x/profil/spieler/709187) | ja |
| `willianomelo` | Estêvão Willian | Estêvão | 2007-04-24 | [1056993](https://www.transfermarkt.de/x/profil/spieler/1056993) | ja |
| `wintersma` | Aron Winter | Aron Winter | 1967-03-01 | [4324](https://www.transfermarkt.de/x/profil/spieler/4324) | ja |
| `witseleer` | Axel Witsel | Axel Witsel | 1989-01-12 | [35047](https://www.transfermarkt.de/x/profil/spieler/35047) | ja |
| `wornemann` | Christian Wörns | Christian Wörns | 1972-05-10 | [137](https://www.transfermarkt.de/x/profil/spieler/137) | ja |
| `wuertzner` | Florian Wirtz | Florian Wirtz | 2003-05-03 | [598577](https://www.transfermarkt.de/x/profil/spieler/598577) | ja |
| `yamali` | Lamine Yamal | Lamine Yamal | 2007-07-13 | [937958](https://www.transfermarkt.de/x/profil/spieler/937958) | ja |
| `yekinwale` | Rashidi Yekini | Rashidi Yekini | 1963-10-23 | [102320](https://www.transfermarkt.de/x/profil/spieler/102320) | ja |
| `yldrml` | Kenan Yıldız | Kenan Yıldız | 2005-05-04 | [845654](https://www.transfermarkt.de/x/profil/spieler/845654) | ja |
| `yorobessa` | Leny Yoro | Leny Yoro | 2005-11-13 | [923831](https://www.transfermarkt.de/x/profil/spieler/923831) | ja |
| `zaireebongo` | Warren Zaïre-Emery | Warren Zaïre-Emery | 2006-03-08 | [810092](https://www.transfermarkt.de/x/profil/spieler/810092) | ja |
| `zambrottini` | Gianluca Zambrotta | Gianluca Zambrotta | 1977-02-19 | [5757](https://www.transfermarkt.de/x/profil/spieler/5757) | ja |
| `zamorategui` | Iván Zamorano | Iván Zamorano | 1967-01-18 | [129083](https://www.transfermarkt.de/x/profil/spieler/129083) | ja |
| `zanetello` | Javier Zanetti | Javier Zanetti | 1973-08-10 | [1161](https://www.transfermarkt.de/x/profil/spieler/1161) | ja |
| `zaniolini` | Nicolò Zaniolo | Nicolò Zaniolo | 1999-07-02 | [392085](https://www.transfermarkt.de/x/profil/spieler/392085) | ja |
| `zengarini` | Walter Zenga | Walter Zenga | 1960-04-28 | [116754](https://www.transfermarkt.de/x/profil/spieler/116754) | ja |
| `zicao` | Arthur Zico | Zico | 1953-03-03 | [117619](https://www.transfermarkt.de/x/profil/spieler/117619) | ja |
| `zidaneau` | Zinédine Zidane | Zinédine Zidane | 1972-06-23 | [3111](https://www.transfermarkt.de/x/profil/spieler/3111) | ja |
| `ziegelbach` | Christian Ziege | Christian Ziege | 1972-02-01 | [916](https://www.transfermarkt.de/x/profil/spieler/916) | ja |
| `zinchuk` | Oleksandr Zinchenko | Oleksandr Zinchenko | 1996-12-15 | [203853](https://www.transfermarkt.de/x/profil/spieler/203853) | ja |
| `zoffoli` | Dino Zoff | Dino Zoff | 1942-02-28 | [89229](https://www.transfermarkt.de/x/profil/spieler/89229) | ja |
| `zolanetti` | Gianfranco Zola | Gianfranco Zola | 1966-07-05 | [3177](https://www.transfermarkt.de/x/profil/spieler/3177) | ja |
| `zubiaurrena` | Andoni Zubizarreta | Andoni Zubizarreta | 1961-10-23 | [8117](https://www.transfermarkt.de/x/profil/spieler/8117) | ja |
| `zubizarra` | Martín Zubimendi | Martín Zubimendi | 1999-02-02 | [423440](https://www.transfermarkt.de/x/profil/spieler/423440) | ja |
