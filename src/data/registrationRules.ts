// =============================================================================
// AUSLÄNDER-, EIGENGEWÄCHS- UND MELDEREGELN JE LAND UND SAISON (Wunsch Pascal, #35)
// -----------------------------------------------------------------------------
// Deutschland (Quellen, Näherungen, gerundet): Wikipedia „Ausländerregelung“ (Fußball-
// Bundesliga: zunächst zwei Ausländer, 1992 drei, nach dem Bosman-Urteil keine Beschränkung
// für Europäer, 2004/05 fünf und 2005/06 vier Nicht-Europäer, 2006/07 Aufhebung und
// zwölf deutsche Lizenzspieler); DFL-Local-Player-Regel 2006/07 4, 2007/08 6, ab
// 2008/09 8 lokal ausgebildete Spieler, davon die Hälfte im eigenen Verein; UEFA:
// 3+2-Regel 1991/92–1995/96 (drei Ausländer + zwei „assimilierte“ Spieler mit fünf
// Jahren im Land, davon drei in der Jugend), Bosman-Urteil 15.12.1995, A-Liste mit
// höchstens 25 Spielern (davon zwei Torhüter) und Homegrown-Quote 4/6/8 (2006/07–
// 2008/09), B-Liste für U21-Spieler mit zwei Jahren im Verein, Nachmeldung von bis zu
// drei Spielern im Winter.
// Andere Heimatländer: data/registrationAbroad.ts (Quellen dort und in
// docs/research/registration-abroad.md).
// Vereinfachungen im Spiel: Die Grenzen gelten für den Spielberichtsbogen (Startelf
// + Bank), damit auch Einwechslungen sie einhalten; „Fußball-Deutscher“ = seit fünf
// Saisons bei Vereinen des Heimatlandes oder dort in der Jugend ausgebildet.
// =============================================================================
import { COUNTRY_RULES, fallbackRules } from './registrationAbroad';

export interface DomesticRules {
  /** Gültig ab Saison-Startjahr. */
  from: number;
  /** Höchstens so viele Ausländer im Spielberichtsbogen; null = unbegrenzt. */
  matchForeign: number | null;
  /** Wer zählt als Ausländer: alle Nicht-Einheimischen, nur Nicht-Europäer oder nur Spieler ohne EU-Status. */
  scope: 'all' | 'nonEurope' | 'nonEU';
  /** „Fußball-Deutsche“ (fünf Jahre im Land, davon drei in der Jugend) zählen nicht. */
  assimilated: boolean;
  /** Höchstens so viele Ausländer (Zählung nach `scope`) unter Vertrag (Deutschland 2004–06: Nicht-Europäer). */
  contractForeign?: number;
  /** Mindestens so viele einheimische Lizenzspieler unter Vertrag (Deutschland: 12). */
  minNational?: number;
  /** Local Player unter Vertrag: [lokal ausgebildet gesamt, davon im eigenen Verein]. */
  local?: [number, number];
  /** Meldeliste der Liga: höchstens so viele Spieler (junge Spieler ggf. zusätzlich, `youngFree`). */
  listMax?: number;
  /** Pflichtplätze auf der Meldeliste: [lokal ausgebildet gesamt, davon im eigenen Verein]; fehlende verkleinern die Liste. */
  listLocal?: [number, number];
  /** Höchstens so viele Ausländer (Zählung nach `scope`) auf der Meldeliste. */
  listForeign?: number;
  /** Spieler bis zu diesem Alter zählen nicht gegen `listMax` (England/Italien/Spanien: 21). */
  youngFree?: number;
  /** Arbeitserlaubnis (vereinfacht): Spieler ohne EU-Status ('nonEU') bzw. alle Ausländer ('all') brauchen eine. */
  workPermit?: 'nonEU' | 'all';
  /** Verfahren der Arbeitserlaubnis (engine/workPermit.ts); fehlt = Mindestgehalt-Näherung. */
  permitRule?: import('../engine/workPermit').PermitRule;
  /** Weitere Nationen, die nicht als Ausländer zählen (England: Britische Inseln). */
  domestic?: string[];
  /** Ab dieser Saison haben Spieler aus AKP-Staaten (Cotonou-Abkommen) EU-Status. */
  acpFrom?: number;
  /** Höchstens so viele neue Spieler ohne EU-Status aus dem Ausland je Saison (Italien). */
  signNonEU?: number;
  text: string;
}

export const DOMESTIC_RULES: DomesticRules[] = [
  { from: 1963, matchForeign: 2, scope: 'all', assimilated: false, text: 'Höchstens zwei Ausländer dürfen in einem Pflichtspiel auf dem Spielberichtsbogen stehen.' },
  { from: 1992, matchForeign: 3, scope: 'all', assimilated: true, text: 'Drei Ausländer pro Spiel; wer seit fünf Jahren im Land spielt (davon drei in der Jugend), gilt als „Fußball-Deutscher“ und zählt nicht mit.' },
  { from: 1996, matchForeign: 3, scope: 'nonEurope', assimilated: false, text: 'Nach dem Bosman-Urteil zählen Europäer nicht mehr als Ausländer. Für Spieler von außerhalb Europas gilt: höchstens drei pro Spiel.' },
  { from: 2004, matchForeign: 3, scope: 'nonEurope', assimilated: false, contractForeign: 5, text: 'Europäer frei; höchstens fünf Nicht-Europäer unter Vertrag, drei pro Spiel.' },
  { from: 2005, matchForeign: 3, scope: 'nonEurope', assimilated: false, contractForeign: 4, text: 'Europäer frei; höchstens vier Nicht-Europäer unter Vertrag, drei pro Spiel.' },
  { from: 2006, matchForeign: null, scope: 'nonEurope', assimilated: false, minNational: 12, local: [4, 2], text: 'Ausländerbeschränkung aufgehoben. Pflicht: zwölf einheimische Lizenzspieler unter Vertrag und vier lokal ausgebildete Spieler (zwei davon aus dem eigenen Verein).' },
  { from: 2007, matchForeign: null, scope: 'nonEurope', assimilated: false, minNational: 12, local: [6, 3], text: 'Zwölf einheimische Lizenzspieler, sechs lokal ausgebildete Spieler (drei aus dem eigenen Verein).' },
  { from: 2008, matchForeign: null, scope: 'nonEurope', assimilated: false, minNational: 12, local: [8, 4], text: 'Zwölf einheimische Lizenzspieler, acht lokal ausgebildete Spieler (vier aus dem eigenen Verein).' },
];

export interface EuroRules {
  from: number;
  /** Obergrenze der Meldeliste (A-Liste); null = ganzer Kader gemeldet. */
  listMax: number | null;
  /** Homegrown-Quote auf der A-Liste: [gesamt, davon im eigenen Verein]. */
  homegrown?: [number, number];
  /** B-Liste für U21-Spieler aus dem eigenen Verein (zwei Jahre dort). */
  bList: boolean;
  /** Nachmeldungen in der Winterpause. */
  winterChanges: number;
  /** Ausländer im Spielberichtsbogen (3+2-Regel: drei + zwei assimilierte). */
  matchForeign: number | null;
  /** Mindestens so viele Torhüter auf der A-Liste. */
  minGK?: number;
  text: string;
}

export const EURO_RULES: EuroRules[] = [
  { from: 1955, listMax: null, bList: false, winterChanges: 0, matchForeign: 2, text: 'Gemeldet ist der Kader des Vereins; es gilt die Ausländerregel des eigenen Verbands.' },
  { from: 1991, listMax: null, bList: false, winterChanges: 0, matchForeign: 3, text: '3+2-Regel: drei Ausländer plus zwei „assimilierte“ Spieler (fünf Jahre im Land, davon drei in der Jugend).' },
  { from: 1996, listMax: null, bList: false, winterChanges: 0, matchForeign: null, text: 'Nach dem Bosman-Urteil keine Ausländerbeschränkung mehr in den Europapokalen.' },
  { from: 1999, listMax: 25, minGK: 2, bList: false, winterChanges: 3, matchForeign: null, text: 'Meldeliste mit höchstens 25 Spielern, davon mindestens zwei Torhüter; in der Winterpause dürfen bis zu drei Spieler nachgemeldet werden.' },
  { from: 2006, listMax: 25, minGK: 2, homegrown: [4, 2], bList: true, winterChanges: 3, matchForeign: null, text: 'A-Liste mit 25 Spielern (zwei Torhüter), davon mindestens vier lokal ausgebildet (zwei im eigenen Verein); U21-Eigengewächse zusätzlich auf der B-Liste.' },
  { from: 2007, listMax: 25, minGK: 2, homegrown: [6, 3], bList: true, winterChanges: 3, matchForeign: null, text: 'A-Liste mit 25 Spielern (zwei Torhüter), davon mindestens sechs lokal ausgebildet (drei im eigenen Verein), B-Liste für U21-Eigengewächse.' },
  { from: 2008, listMax: 25, minGK: 2, homegrown: [8, 4], bList: true, winterChanges: 3, matchForeign: null, text: 'A-Liste mit 25 Spielern (zwei Torhüter), davon mindestens acht lokal ausgebildet (vier im eigenen Verein), B-Liste für U21-Eigengewächse.' },
];

const pick = <T extends { from: number }>(rows: T[], year: number): T => [...rows].reverse().find((r) => year >= r.from) ?? rows[0];

/** Regeln der Liga eines Landes (Code aus data/world/countries.ts) in der Saison mit Startjahr `year`. */
export function domesticRulesFor(year: number, cc = 'ger'): DomesticRules {
  if (cc === 'ger') return pick(DOMESTIC_RULES, year);
  const rows = COUNTRY_RULES[cc];
  return rows ? pick(rows, year) : fallbackRules(cc, year);
}
/** Alle Epochen der Liga eines Landes (für den Verlauf auf der Seite). */
export function domesticRuleRows(cc = 'ger', years: number[] = []): DomesticRules[] {
  if (cc === 'ger') return DOMESTIC_RULES;
  if (COUNTRY_RULES[cc]) return COUNTRY_RULES[cc];
  const out: DomesticRules[] = [];
  for (const y of years) { const r = fallbackRules(cc, y); if (!out.some((x) => x.from === r.from)) out.push(r); }
  return out;
}
export function euroRulesFor(year: number): EuroRules {
  return pick(EURO_RULES, year);
}

/** Nationalitäten-Kürzel europäischer (UEFA-)Verbände. */
export const EUROPE_NATS = new Set([
  'GER', 'GDR', 'AUT', 'SUI', 'NED', 'BEL', 'LUX', 'FRA', 'ITA', 'ESP', 'POR', 'ENG', 'SCO', 'WAL', 'NIR', 'IRL', 'DEN', 'SWE', 'NOR',
  'FIN', 'ISL', 'POL', 'TCH', 'CZE', 'SVK', 'HUN', 'ROU', 'BUL', 'YUG', 'SRB', 'CRO', 'SVN', 'BIH', 'MKD', 'MNE', 'ALB', 'GRE', 'TUR',
  'CYP', 'MLT', 'URS', 'RUS', 'UKR', 'BLR', 'ISR', 'GEO', 'ARM', 'AZE', 'KAZ', 'LTU', 'LVA', 'EST', 'MDA', 'AND', 'SMR', 'LIE', 'FRO', 'GIB', 'KOS',
]);

/**
 * EU-/EWR-Status (Freizügigkeit) je Nation: erste Saison (Startjahr) und ggf. letzte.
 * EWR 1994 (Norwegen, Island, Liechtenstein), Schweiz über die bilateralen Verträge ab 2002,
 * Großbritannien bis 2020/21 (Brexit zum 31.12.2020). Die DDR gehört ab der Einheit zu Deutschland.
 */
const EU_FROM: Record<string, number> = {
  FRA: 1958, GER: 1958, GDR: 1990, ITA: 1958, NED: 1958, BEL: 1958, LUX: 1958, DEN: 1973, IRL: 1973, ENG: 1973, SCO: 1973, WAL: 1973, NIR: 1973,
  GRE: 1981, ESP: 1986, POR: 1986, NOR: 1994, ISL: 1994, LIE: 1994, AUT: 1995, SWE: 1995, FIN: 1995, SUI: 2002,
  POL: 2004, CZE: 2004, SVK: 2004, HUN: 2004, SVN: 2004, EST: 2004, LVA: 2004, LTU: 2004, CYP: 2004, MLT: 2004, ROU: 2007, BUL: 2007, CRO: 2013,
};
const EU_TO: Record<string, number> = { ENG: 2020, SCO: 2020, WAL: 2020, NIR: 2020 };
export function isEUNat(nat: string | undefined, year: number): boolean {
  if (!nat) return false;
  const f = EU_FROM[nat];
  return f != null && year >= f && (EU_TO[nat] == null || year <= EU_TO[nat]);
}
/** Staaten Afrikas, der Karibik und des Pazifiks (Cotonou-Abkommen 2000; im Spiel vorkommende Kürzel). */
export const ACP_NATS = new Set(['CMR', 'CIV', 'SEN', 'NGA', 'GHA', 'MLI', 'CPV', 'GUI', 'BFA', 'TOG', 'BEN', 'GAB', 'COD', 'CGO', 'ANG', 'MOZ', 'ZAM', 'ZIM', 'RSA', 'JAM', 'TRI', 'HAI', 'GAM', 'LBR', 'SLE', 'KEN', 'GNB', 'EQG']);
