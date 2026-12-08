// =============================================================================
// ERFOLGE (Liste) – gleiche Schlüssel im Spiel und bei Steam.
// -----------------------------------------------------------------------------
// `api` ist der Steam-Schlüssel (Steamworks › Stats & Achievements, „API Name“),
// nie ändern, sobald die App bei Steam eingetragen ist. Englische Texte für die
// Steam-Seite stehen hier mit (Steam verlangt Englisch); docs/steam.md erklärt
// das Eintragen, `node scripts/run-ts.mjs scripts/steam-achievements.ts` gibt
// die Liste als Tabelle aus. Geprüft wird in game/achievements/check.ts.
// =============================================================================

export type AchGroup = 'start' | 'titles' | 'career' | 'history';

export const ACH_GROUPS: { key: AchGroup; label: string }[] = [
  { key: 'start', label: 'Erste Schritte' },
  { key: 'titles', label: 'Titel' },
  { key: 'career', label: 'Lange Karriere' },
  { key: 'history', label: 'Zeitreise' },
];

export interface AchievementDef {
  /** Steam-Schlüssel (A–Z, 0–9, _). */
  api: string;
  group: AchGroup;
  name: string;
  desc: string;
  nameEn: string;
  descEn: string;
  /** Bei Steam verdeckt, bis freigeschaltet (im Spiel: Beschreibung verdeckt). */
  hidden?: boolean;
  /** Ziel für den Fortschrittsbalken (Zähl-Erfolge). */
  goal?: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  // --- Erste Schritte ---------------------------------------------------------
  { api: 'ACH_FIRST_WIN', group: 'start', name: 'Der erste Sieg', desc: 'Gewinne dein erstes Ligaspiel.', nameEn: 'First Win', descEn: 'Win your first league match.' },
  { api: 'ACH_FIRST_SEASON', group: 'start', name: 'Eine Saison im Amt', desc: 'Bring eine ganze Saison zu Ende.', nameEn: 'One Season In', descEn: 'Complete a full season.' },
  { api: 'ACH_BIG_WIN', group: 'start', name: 'Schützenfest', desc: 'Gewinne ein Ligaspiel mit fünf Toren Unterschied.', nameEn: 'Goal Fest', descEn: 'Win a league match by five goals or more.' },
  { api: 'ACH_UNBEATEN_15', group: 'start', name: 'Ungeschlagen', desc: 'Bleib in 15 Ligaspielen einer Saison in Folge ohne Niederlage.', nameEn: 'Unbeaten Run', descEn: 'Go 15 league matches in a row without defeat in one season.' },
  { api: 'ACH_PROMOTION', group: 'start', name: 'Aufstieg!', desc: 'Steig mit deinem Verein in eine höhere Liga auf.', nameEn: 'Going Up', descEn: 'Win promotion to a higher division.' },

  // --- Titel -------------------------------------------------------------------
  { api: 'ACH_LEAGUE_TITLE', group: 'titles', name: 'Meister', desc: 'Gewinne die Meisterschaft der höchsten Liga.', nameEn: 'Champions', descEn: 'Win the top-flight league title.' },
  { api: 'ACH_CUP_WIN', group: 'titles', name: 'Pokalsieger', desc: 'Gewinne den Landespokal.', nameEn: 'Cup Winners', descEn: 'Win the national cup.' },
  { api: 'ACH_DOUBLE', group: 'titles', name: 'Das Double', desc: 'Gewinne Meisterschaft und Landespokal in derselben Saison.', nameEn: 'The Double', descEn: 'Win the league and the national cup in the same season.' },
  { api: 'ACH_THREE_IN_ROW', group: 'titles', name: 'Seriensieger', desc: 'Werde dreimal in Folge Meister.', nameEn: 'Three in a Row', descEn: 'Win the league title three seasons in a row.' },
  { api: 'ACH_EURO_TITLE', group: 'titles', name: 'Europas Bühne', desc: 'Gewinne einen Europapokal.', nameEn: 'European Glory', descEn: 'Win a European club competition.' },
  { api: 'ACH_EC_TITLE', group: 'titles', name: 'Die Königsklasse', desc: 'Gewinne den Pokal der Landesmeister bzw. die Meisterliga.', nameEn: 'Kings of Europe', descEn: "Win the European Champions' Cup." },
  { api: 'ACH_TREBLE', group: 'titles', name: 'Das Triple', desc: 'Meisterschaft, Landespokal und Pokal der Landesmeister in einer Saison.', nameEn: 'The Treble', descEn: "Win the league, the national cup and the Champions' Cup in one season.", hidden: true },
  { api: 'ACH_WORLD_CLUB', group: 'titles', name: 'Die Welt erobert', desc: 'Gewinne den Transatlantik-Pokal oder das Klub-Weltturnier.', nameEn: 'On Top of the World', descEn: 'Win the Transatlantic Cup or the Club World Tournament.' },
  { api: 'ACH_INDOOR', group: 'titles', name: 'Hallenkönig', desc: 'Gewinne ein Hallenfinale.', nameEn: 'Indoor Kings', descEn: 'Win an indoor final.' },
  { api: 'ACH_YOUTH_TITLE', group: 'titles', name: 'Talentschmiede', desc: 'Gewinne einen Titel mit einer Jugendmannschaft.', nameEn: 'Talent Factory', descEn: 'Win a title with one of your youth teams.' },
  { api: 'ACH_FROM_BELOW', group: 'titles', name: 'Von ganz unten', desc: 'Werde Meister mit einem Verein, den du in der 2. Liga oder tiefer übernommen hast.', nameEn: 'From the Bottom', descEn: 'Win the league with a club you took over in the second tier or below.' },
  { api: 'ACH_TITLES_10', group: 'titles', name: 'Trophäensammler', desc: 'Gewinne zehn große Titel (Liga, Pokal, Europa, Welt).', nameEn: 'Trophy Collector', descEn: 'Win ten major trophies (league, cup, Europe, world).', goal: 10 },

  // --- Lange Karriere ---------------------------------------------------------
  { api: 'ACH_SEASONS_10', group: 'career', name: 'Ein Jahrzehnt', desc: 'Bleib zehn Saisons im Amt.', nameEn: 'A Decade', descEn: 'Manage for ten seasons.', goal: 10 },
  { api: 'ACH_SEASONS_25', group: 'career', name: 'Silberjubiläum', desc: 'Bleib 25 Saisons im Amt.', nameEn: 'Silver Jubilee', descEn: 'Manage for 25 seasons.', goal: 25 },
  { api: 'ACH_SEASONS_50', group: 'career', name: 'Ein halbes Jahrhundert', desc: 'Spiele 50 Saisons.', nameEn: 'Half a Century', descEn: 'Play 50 seasons.', goal: 50 },
  { api: 'ACH_ONE_CLUB', group: 'career', name: 'Vereinstreue', desc: 'Bleib 15 Saisons beim selben Verein.', nameEn: 'One-Club Manager', descEn: 'Stay at the same club for 15 seasons.', goal: 15 },
  { api: 'ACH_NATIONAL_COACH', group: 'career', name: 'Nationaltrainer', desc: 'Übernimm eine Nationalmannschaft.', nameEn: 'National Duty', descEn: 'Take charge of a national team.' },
  { api: 'ACH_NATIONAL_TITLE', group: 'career', name: 'Titel für das Land', desc: 'Gewinne mit deiner Nationalmannschaft ein großes Turnier.', nameEn: 'Glory for the Nation', descEn: 'Win a major tournament with your national team.' },
  { api: 'ACH_WORLD_CUP', group: 'career', name: 'Weltmeister', desc: 'Gewinne als Nationaltrainer die Weltmeisterschaft.', nameEn: 'World Champions', descEn: 'Win the World Cup as national coach.', hidden: true },
  { api: 'ACH_GENERATION', group: 'career', name: 'Das Vermächtnis lebt', desc: 'Übergib den Verein an die nächste Generation.', nameEn: 'The Legacy Lives On', descEn: 'Hand over the club to the next generation.' },

  // --- Zeitreise --------------------------------------------------------------
  { api: 'ACH_MILLENNIUM', group: 'history', name: 'Ins neue Jahrtausend', desc: 'Starte vor 2000 und erlebe die Saison 2000/01.', nameEn: 'Into the Millennium', descEn: 'Start before 2000 and reach the 2000/01 season.' },
  { api: 'ACH_PRESENT_DAY', group: 'history', name: 'In der Gegenwart', desc: 'Starte 1975 und spiele bis in die Saison 2025/26.', nameEn: 'Present Day', descEn: 'Start in 1975 and play on into the 2025/26 season.' },
  { api: 'ACH_REUNIFICATION', group: 'history', name: 'Über die Wende', desc: 'Starte mit einem Verein im Osten und erlebe die Saison 1991/92.', nameEn: 'Through the Turning Point', descEn: 'Start with an East German club and reach the 1991/92 season.' },
];

export const ACH_BY_API: Record<string, AchievementDef> = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.api, a]));
