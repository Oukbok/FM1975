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
}

/** Fertige Antwort im Bildschirm. */
export interface PcAnswer { tone: PcTone; text: string; fx: PcEffect; react: string; head: string; key: string }
/** Fertige Frage im Bildschirm. */
export interface PcQuestion { id: string; text: string; reporter: PcReporter; answers: PcAnswer[]; playerId?: string; playerName?: string }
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
  /** Spiele, zu denen es schon eine Pressekonferenz vor dem Spiel gab bzw. die geprüft sind. */
  seen: string[];
  /** Pressekonferenz nach dem Spiel, die als Nächstes kommt. */
  pendingPost?: { matchId: string; date: string; homeId?: string; occasion: PcOccasion; major: boolean; gf: number; ga: number; oppId: string; comp: 'Liga' | 'Pokal' | 'Europapokal'; label: string; heroId?: string; sentOffId?: string; out?: boolean; won?: boolean; underdog?: boolean };
  /** Offene Wetten: mutige Antworten, abgerechnet nach dem nächsten eigenen Spiel (game/pressConf/apply.ts). */
  bets?: PcBet[];
  /** Antworten im Ganzen (für Statistik/Wiki). */
  answered?: number; skipped?: number;
}
