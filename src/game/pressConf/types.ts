// =============================================================================
// PRESSEKONFERENZEN — Typen (Wunsch Pascal 12/2026, Übersicht docs/systems/media.md)
// =============================================================================

/** Ton einer Antwort (Symbol + Wort im Bildschirm). */
export type PcTone = 'ruhig' | 'kampf' | 'witz' | 'lob' | 'druck' | 'weg' | 'fans' | 'mahnung' | 'demut' | 'stolz';

/** Wirkung einer Antwort. Werte klein (±1–6); große Anlässe verstärken sie (×1,5). */
export interface PcEffect {
  /** Moral der ganzen Mannschaft. */
  team?: number;
  /** Moral des Spielers, um den es in der Frage geht. */
  player?: number;
  /** Stimmung der Fans (Vereinsumfeld). */
  fans?: number;
  /** Vertrauen des Vorstands. */
  board?: number;
  /** Mediendruck (+ = mehr Druck). */
  media?: number;
  /** Gegner fühlt sich herausgefordert (verstärkt das Wort, siehe `claim`). */
  rival?: boolean;
  /** Ansage, an der man gemessen wird: Sieg im nächsten Spiel / nicht verlieren. */
  claim?: 'win' | 'notlose';
}

/** Eine Antwort-Vorlage: Ton, Textfassungen, Wirkung, Reaktion im Raum, Schlagzeilen. */
export interface PcAnswerT {
  tone: PcTone;
  /** Fassungen der Antwort (eine wird gewählt, zuletzt benutzte werden gemieden). */
  say: string[];
  fx: PcEffect;
  /** Reaktion im Raum (kurz). Leer → allgemeine Reaktion nach Ton. */
  react?: string[];
  /** Schlagzeile, die daraus wird (leer → keine). */
  head?: string[];
}

/** Lage, aus der Fragen gebaut werden (game/pressConf/facts.ts). */
export interface PcFacts {
  year: number;
  /** Medienzeit: Zeitung/Radio, Fernsehen, Netz. */
  media: 'print' | 'tv' | 'net';
  club: string; clubShort: string; city: string;
  coach: string;
  opp?: string; oppShort?: string; oppCity?: string;
  comp?: 'Liga' | 'Pokal' | 'Europapokal';
  label?: string;
  home?: boolean;
  derby?: boolean;
  /** 2 = großes Derby, 1 = Nachbarschaftsduell. */
  derbyLevel?: number;
  final?: boolean;
  ko?: boolean;
  /** Erstes Pflichtspiel der Saison. */
  opener?: boolean;
  pos?: number; oppPos?: number; size?: number; points?: number; oppPoints?: number;
  /** Laufende Serie: + Siege / − Niederlagen in Folge (Liga). */
  streak: number;
  /** Spiele ohne Sieg in Folge (Liga). */
  winless: number;
  /** Gegner: Spiele ohne Niederlage in Folge. */
  oppUnbeaten?: number;
  /** Stürmer mit Torflaute (Spiele ohne Tor). */
  drought?: { id: string; name: string; n: number };
  /** Bester Torschütze der Saison. */
  scorer?: { id: string; name: string; goals: number };
  /** Wichtiger Spieler verletzt. */
  injured?: { id: string; name: string; days: number };
  /** Junger Spieler im Kommen. */
  youngster?: { id: string; name: string; age: number };
  board: number; fanMood: number; mediaPressure: number;
  /** Erwartung: Tabellenplatz, den der Vorstand erwartet. */
  expected?: number;
  /** Nach dem Spiel: Tore eigen/Gegner, Doppeltorschütze, Platzverweis. */
  gf?: number; ga?: number;
  hero?: { id: string; name: string; goals: number };
  sentOff?: { id: string; name: string };
  /** Nach dem Spiel: ausgeschieden bzw. Titel gewonnen. */
  out?: boolean; won?: boolean;
  /** Gegner aus einer tieferen Liga (Pokal). */
  underdog?: boolean;
  // ---- Alltag (Ausbau 12/2026): damit auch gewöhnliche Ligaspiele eigene Fragen haben
  /** Wer ist Favorit (Ansehen + Tabelle)? */
  favorite?: 'own' | 'opp' | 'even';
  /** Saisonabschnitt der Liga: erstes Drittel, Mitte, letztes Drittel. */
  seasonPart?: 'early' | 'mid' | 'late';
  /** Nächster Spieltag (gespielte Ligaspiele + 1). */
  round?: number;
  /** Letztes Ligaspiel: Sieg, Remis, Niederlage, mit Ergebnis aus eigener Sicht. */
  lastRes?: 'w' | 'd' | 'l'; lastScore?: string;
  /** Hinspiel gegen denselben Gegner in dieser Saison (Liga). */
  firstLeg?: 'w' | 'd' | 'l'; firstLegScore?: string;
  /** Spiele ohne Niederlage in Folge (eigene, Liga). */
  unbeaten?: number;
  /** Spiel unter der Woche (Dienstag bis Donnerstag). */
  midweek?: boolean;
  /** Monat 1–12. */
  month?: number;
  /** Merkmale der Saison (Tabelle): bester/schwacher Angriff, sichere/wacklige Abwehr. */
  flags?: PcFlag[];
  /** Neuzugang dieser Saison, Kapitän, Stammtorwart. */
  newSigning?: { id: string; name: string };
  captain?: { id: string; name: string };
  keeper?: { id: string; name: string };
  /** Gegner aus einem Land des Ostblocks (bis 1991: DDR, Sowjetunion, Polen …). */
  eastOpp?: boolean;
  // ---- Lagebild nach dem Spiel (Wunsch Pascal 12/2026: richtige Frage im richtigen Moment)
  /** Ergebnis aus eigener Sicht (Elfmeterschießen entscheidet). */
  res?: 'w' | 'd' | 'l';
  /** Spielverlauf (game/pressConf/flow.ts). */
  flow?: PcFlow[];
  /** Eigener Spieler, der sich im Spiel verletzt hat. */
  injuredNow?: { id: string; name: string };
  /** Wetter am Spieltag (wie in der Vorschau). */
  weather?: 'sonnig' | 'bewoelkt' | 'regen' | 'schnee' | 'hitze' | 'wind' | 'nebel';
  /** Abstand in Siegen zur Spitze bzw. Vorsprung auf den drittletzten Platz (Tabelle ab 3 Spielen). */
  gapTop?: number; gapBottom?: number;
  /** Gegner: Platz vom Tabellenende (1 = Letzter). */
  oppBottom?: number;
  /** Nach dem Spiel: Spiele ohne Sieg vor diesem Spiel (Liga). */
  prevWinless?: number;
  /** Nach dem Spiel: Torschütze der Saison hat heute getroffen. */
  scorerScored?: boolean;
}

/** Spielverlauf: Rückstand gedreht / aufgeholt, Führung verspielt, spätes Siegtor / spätes Tor zum Ausgleich /
 *  spätes Gegentor, das Punkte kostete, Elfmeterschießen gewonnen/verloren, Verlängerung, Verletzung im Spiel. */
export type PcFlow = 'comeback' | 'fightback' | 'leadLost' | 'lateWinner' | 'lateEqualizer' | 'lateConceded' | 'pensWon' | 'pensLost' | 'extraTime' | 'injuredInMatch' | 'subScored' | 'through';

export type PcFlag = 'topAttack' | 'bluntAttack' | 'tightDefense' | 'leakyDefense';

/** Fakten, die vorhanden sein müssen bzw. nicht dürfen (`has`/`not` in `PcWhen`). */
export type PcHas = PcFlag | PcFlow | 'upset' | 'slip' | 'scorerScored' | 'scorer' | 'injured' | 'youngster' | 'drought' | 'hero' | 'sentOff' | 'newSigning' | 'captain' | 'keeper' | 'out' | 'won' | 'opp' | 'table' | 'eastOpp' | 'wcYear' | 'tourneyYear';

/** Spieler, um den es in der Frage geht ({spieler}). */
export type PcAbout = 'injuredNow' | 'scorer' | 'injured' | 'youngster' | 'drought' | 'hero' | 'sentOff' | 'newSigning' | 'captain' | 'keeper';

/** Zahl {n} der Frage. */
export type PcNumber = 'oppUnbeaten' | 'streak' | 'losses' | 'winless' | 'unbeaten' | 'drought' | 'goals' | 'age' | 'heroGoals'
  | 'round' | 'points' | 'pos' | 'oppPos' | 'injuryWeeks' | 'margin' | 'gf' | 'ga';

/**
 * Bedingung einer Frage als Daten (englische Schlüssel, Datensatz/Editor, Modder): alle gesetzten
 * Felder müssen passen. Fehlt ein Wert in der Lage (z. B. kein Tabellenplatz), passt eine Grenze darauf nicht.
 */
export interface PcWhen {
  /** Kalenderjahre von–bis (einschließlich). */
  years?: [number, number];
  media?: PcFacts['media'][];
  comp?: ('league' | 'cup' | 'europe')[];
  home?: boolean; derby?: boolean; bigDerby?: boolean; ko?: boolean; final?: boolean; opener?: boolean; underdog?: boolean; midweek?: boolean;
  favorite?: ('own' | 'opp' | 'even')[];
  seasonPart?: ('early' | 'mid' | 'late')[];
  months?: number[];
  /** Letztes Ligaspiel bzw. Hinspiel gegen diesen Gegner. */
  last?: ('w' | 'd' | 'l')[];
  firstLeg?: ('w' | 'd' | 'l')[];
  posMin?: number; posMax?: number;
  /** Höchstens n Plätze vom Tabellenende (1 = Letzter). */
  bottomMax?: number;
  /** Mindestens n Plätze vom Tabellenende entfernt (Mittelfeld/oben). */
  bottomMin?: number;
  oppPosMin?: number; oppPosMax?: number;
  streakMin?: number; streakMax?: number; winlessMin?: number; unbeatenMin?: number; oppUnbeatenMin?: number;
  boardMin?: number; boardMax?: number; fansMin?: number; fansMax?: number; mediaMin?: number; mediaMax?: number;
  /** Tabellenplatz mindestens n schlechter bzw. besser als vom Vorstand erwartet. */
  belowTargetMin?: number; aboveTargetMin?: number;
  /** Nach dem Spiel: Tordifferenz, eigene Tore, Gegentore. */
  marginMin?: number; marginMax?: number; gfMin?: number; gfMax?: number; gaMin?: number; gaMax?: number;
  /** Nach dem Spiel: Sieg/Remis/Niederlage (Elfmeterschießen zählt). Pflicht für jede Frage nach dem Spiel
   *  (Stimmung der Frage, siehe docs/systems/media.md); alle drei = passt zu jedem Ergebnis. */
  result?: ('w' | 'd' | 'l')[];
  /** Wetter am Spieltag. */
  weather?: NonNullable<PcFacts['weather']>[];
  /** Spitze höchstens n Siege entfernt; mindestens n Siege Vorsprung auf den drittletzten Platz. */
  gapTopMax?: number; gapBottomMin?: number;
  /** Gegner höchstens n Plätze vom Tabellenende. */
  oppBottomMax?: number;
  /** Nach dem Spiel: vorher mindestens n Spiele ohne Sieg (Liga). */
  prevWinlessMin?: number;
  has?: PcHas[];
  not?: PcHas[];
}

/** Antwort als Daten (wie `PcAnswerT`). */
export type PcAnswerDef = PcAnswerT;

/**
 * Frage als Daten (data/pressConf/pool/*.json, Datensatz-Feld `pressQuestions`). Wird zu `PcQuestionT` übersetzt.
 * Antworten: mindestens drei; sind es mehr, zeigt die Runde drei davon (verschiedene Töne, sicher und mutig gemischt).
 */
export interface PressQuestionDef {
  id: string;
  topic: string;
  phase: 'pre' | 'post' | 'any';
  /** Gewicht, wenn die Bedingung passt (Standard 1; Alltag 1, besondere Lage 3–10). */
  weight?: number;
  when?: PcWhen;
  about?: PcAbout;
  n?: PcNumber;
  ask: string[];
  answers: PcAnswerDef[];
}

/** Vorlage einer Frage. */
export interface PcQuestionT {
  id: string;
  /** Thema: höchstens eine Frage je Thema und Runde. */
  topic: string;
  /** Vor oder nach dem Spiel. */
  phase: 'pre' | 'post' | 'any';
  /** Passt die Frage? Rückgabe = Gewicht (0 = nicht). */
  when: (f: PcFacts) => number;
  /** Fassungen der Frage. */
  ask: string[];
  answers: PcAnswerT[];
  /** Platzhalter {spieler}: um welchen Spieler es geht. */
  about?: (f: PcFacts) => { id: string; name: string } | undefined;
  /** Zahl {n}. */
  num?: (f: PcFacts) => number | undefined;
}

/** Fertige Antwort im Bildschirm. */
export interface PcAnswer { tone: PcTone; text: string; fx: PcEffect; react: string; head: string; key: string }
/** Fertige Frage im Bildschirm. */
export interface PcQuestion { id: string; text: string; /** Schlüssel der gewählten Fragefassung (Wiederholungsschutz). */ askKey?: string; reporter: PcReporter; answers: PcAnswer[]; playerId?: string; playerName?: string }
export interface PcReporter { id: string; name: string; outlet: string; kind: 'zeitung' | 'radio' | 'tv' | 'netz' }

/** Anlass einer Pressekonferenz. */
export type PcOccasion =
  | 'derby' | 'finale' | 'pokal' | 'europa' | 'spitze' | 'abstieg' | 'auftakt' | 'krise' | 'serie' | 'normal'
  | 'kantersieg' | 'klatsche' | 'derbysieg' | 'derbypleite' | 'pokalaus' | 'pokalsieg' | 'sensation';

/** Eine Pressekonferenz (wird beim Öffnen gebaut, fest aus dem Startwert). */
export interface PressConference {
  id: string;
  phase: 'pre' | 'post';
  occasion: PcOccasion;
  /** Großer Anlass: auch bei der Einstellung „Nur große Anlässe“, Wirkung ×1,5. */
  major: boolean;
  title: string;
  /** Untertitel (Spiel, Wettbewerb). */
  sub: string;
  date: string;
  matchId?: string;
  oppId?: string;
  /** Heimverein der Paarung (Reihenfolge der Wappen). */
  homeId?: string;
  /** Wettbewerb/Runde, z. B. „Liga · 12. Spieltag“. */
  label?: string;
  /** Nach dem Spiel: Ergebnis aus Heimsicht, z. B. „2:1“. */
  score?: string;
  media: PcFacts['media'];
  questions: PcQuestion[];
}

/** Mutige Antwort, die nach dem nächsten Spiel abgerechnet wird. */
export interface PcBet {
  /** Spiel, um das es geht (vor dem Spiel); nach dem Spiel: nächstes eigenes Spiel nach `date`. */
  matchId?: string;
  date: string;
  /** 1 = mittel, 2 = hoch. */
  risk: 1 | 2;
  fx: PcEffect;
  playerId?: string;
  quote: string;
  occasion: string;
}

/** Gespeicherter Zustand je Manager (`Game.pressConf[managerKey]`, optional; Vorbereitung Mehrspieler). */
export interface PressConfState {
  v: 1;
  /** Zuletzt benutzte Fragen-IDs (neueste zuletzt). */
  recentQ: string[];
  /** Zuletzt benutzte Antwort-/Fragefassungen (Schlüssel). */
  recentT: string[];
  /** Datum der letzten Pressekonferenz. */
  last?: string;
  /** Saison und Anzahl darin. */
  season?: string; count?: number; majors?: number;
  /** Alltagsrunden (Anlass `normal`) in dieser Saison. */
  normals?: number;
  /** Spiele, zu denen es schon eine Pressekonferenz vor dem Spiel gab bzw. die geprüft sind. */
  seen: string[];
  /** Pressekonferenz nach dem Spiel, die als Nächstes kommt. */
  pendingPost?: { matchId: string; date: string; homeId?: string; occasion: PcOccasion; major: boolean; gf: number; ga: number; oppId: string; comp: 'Liga' | 'Pokal' | 'Europapokal'; label: string; heroId?: string; sentOffId?: string; out?: boolean; won?: boolean; underdog?: boolean;
    /** Lagebild: Ergebnis (mit Elfmeterschießen), Verlauf, im Spiel verletzter Spieler. */
    res?: 'w' | 'd' | 'l'; flow?: PcFlow[]; injId?: string };
  /** Offene Wetten: mutige Antworten, abgerechnet nach dem nächsten eigenen Spiel (game/pressConf/apply.ts). */
  bets?: PcBet[];
  /** Antworten im Ganzen (für Statistik/Wiki). */
  answered?: number; skipped?: number;
}
