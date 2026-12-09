// =============================================================================
// Echte Kader der Top-100-Vereine (Wunsch Pascal 8.12.2026): Für diese Vereine stehen die echten
// Kader jeder Saison seit 1975 als Kaderspieler im Datensatz (Laufbahn je Saison). Beim Spielstart
// erzeugt das Spiel hier keine Zusatzspieler: übrig gebliebene erzeugte Profis gehen, sobald genug
// echte Spieler im Kader stehen (game/realSquads.ts). Spiel-IDs wie im Feld „Startverein“.
// Reihenfolge = Größe (Auswahl über 1975–2026: Titel, Europapokal, Stärke).
// =============================================================================

export const REAL_SQUAD_CLUBS: string[] = [
  'esp-madrid-weiss', 'esp-barcelona', 'muc', 'eng-liverpool-rot', 'eng-manchester-rot', 'ita-turin-schwarz-weiss',
  'ita-mailand-rot-schwarz', 'ita-mailand-blau-schwarz', 'ned-amsterdam', 'por-lissabon-rot', 'por-porto', 'eng-london-west',
  'eng-london-rot', 'eng-manchester-blau', 'fra-paris', 'n_dor', 'esp-madrid-rot-weiss', 'w_ct_arg_boc', 'w_ct_arg_riv',
  'fra-marseille', 'sco-glasgow-gruen', 'sco-glasgow-blau', 'ned-eindhoven', 'ned-rotterdam', 'bel-bruessel-lila',
  'por-lissabon-gruen', 'ita-rom-rot-gelb', 'ita-neapel', 'mgl', 'ham', 'eng-london-nord', 'esp-valencia',
  'esp-sevilla-weiss-rot', 'fra-lyon', 'tur-istanbul-gelb-rot', 'tur-istanbul-gelb-blau', 'srb-belgrad-rot', 'ukr-kiew',
  'rou-bukarest-rot-blau', 'w_ct_bra_flm', 'w_ct_bra_spf', 'w_ct_bra_san', 'w_ct_bra_pal', 'w_ct_uru_pen', 'w_ct_uru_nac',
  'w_ct_arg_ind', 'bre', 'kln', 'n_lev', 's_vfb', 'gel', 'kai', 'ita-rom-himmelblau', 'ita-florenz', 'ita-genua-blau-weiss',
  'ita-parma', 'esp-bilbao', 'esp-san-sebastian', 'esp-la-coruna', 'fra-monaco', 'fra-bordeaux', 'fra-saint-etienne',
  'fra-nantes', 'eng-nottingham-rot', 'eng-birmingham-weinrot', 'eng-liverpool-blau', 'eng-leeds', 'eng-newcastle',
  'bel-bruegge', 'gre-piraeus', 'gre-athen-gruen', 'tur-istanbul-schwarz-weiss', 'rus-moskau-rot-weiss',
  'rus-moskau-rot-blau', 'rus-sankt-petersburg', 'ukr-donezk', 'srb-belgrad-schwarz-weiss', 'cro-zagreb',
  'hun-budapest-gruen', 'cze-prag-rot', 'pol-warschau-gruen', 'bul-sofia-rot', 'w_ct_bra_gre', 'w_ct_bra_cor',
  'w_ct_bra_int', 'w_ct_bra_cru', 'w_ct_arg_est', 'fra', 'bel-luettich', 'ita-bergamo', 'esp-sevilla-gruen-weiss',
  'sui-basel', 'sui-zuerich-blau-weiss', 'aut-wien-violett', 'swe-malmoe', 'swe-goeteborg-blau', 'den-kopenhagen',
  'ddr-dresden', 'ddr-berlin-ost', 'ddr-magdeburg',
];

/** Dieselben Vereine unter ihrer Kennung vor dem Zerfall der Staaten (UdSSR bis 1991, Jugoslawien bis 1991, ČSSR bis 1992). */
export const REAL_SQUAD_ERA_IDS: Record<string, string> = {
  'urs-kiew': 'ukr-kiew', 'urs-donezk': 'ukr-donezk', 'urs-moskau-rot-weiss': 'rus-moskau-rot-weiss',
  'urs-moskau-rot-blau': 'rus-moskau-rot-blau', 'urs-leningrad': 'rus-sankt-petersburg', 'yug-belgrad-rot': 'srb-belgrad-rot',
  'yug-belgrad-schwarz-weiss': 'srb-belgrad-schwarz-weiss', 'yug-zagreb': 'cro-zagreb', 'tch-prag-rot': 'cze-prag-rot',
};

/** Erste und letzte Saison mit echten Kadern (Saisonjahr = Jahr des 1. Juli). */
export const REAL_SQUAD_FROM = 1975;
export const REAL_SQUAD_TO = 2026;
/** So viele echte Profis braucht ein Verein beim Spielstart, damit die erzeugten gehen. */
export const REAL_SQUAD_MIN = 16;
