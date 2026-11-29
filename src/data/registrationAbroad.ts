// =============================================================================
// AUSLÄNDER- UND MELDEREGELN DER ANDEREN HEIMATLÄNDER (Wunsch Pascal: „für jede Liga“)
// -----------------------------------------------------------------------------
// Je Land (Code aus data/world/countries.ts) die Epochen der 1. Liga, gerundet und
// vereinfacht. Kurzfassung mit Quellen und offenen Unsicherheiten:
// docs/research/registration-abroad.md. Wichtigste Quellen:
//  [W1] Wikipedia „EU status (football)“ – Stand 2008: Spanien 3, Italien 5, Frankreich 4,
//       Schweiz 5, Griechenland 5 Nicht-EU-Spieler; Bosman 1995, Kolpak 2003, Cotonou.
//  [W2] Wikipedia „Homegrown Player Rule (England)“ – 25er-Kader, höchstens 17 nicht
//       Homegrown, U21 frei; Brexit 31.12.2020 → Arbeitserlaubnis (GBE) auch für EU-Bürger.
//  [S1] Sky Sport Italia: Grenzen 1966 geschlossen, 9.5.1980 ein Ausländer, 1982 der zweite.
//  [L1] RFEF/LaLiga Reglamento Art. 22 – drei Nicht-EU-Plätze in der Primera División.
//  [F1] LFP-Reglement – vier Nicht-EU-Spieler (Ligue 1).
// Unbekanntes Land: `fallbackRules` je Epoche (Ostblock bis 1989 ohne Ausländer, sonst
// zwei, 1991–95 drei + Assimilierte, nach Bosman Nicht-EU drei bzw. außerhalb der EU fünf).
// =============================================================================
import type { DomesticRules } from './registrationRules';

/** Spieler von den Britischen Inseln (auch Irland) zählen in britischen Ligen nicht als Ausländer. */
const BRITISH = ['ENG', 'SCO', 'WAL', 'NIR', 'IRL'];

const ENGLAND: DomesticRules[] = [
  { from: 1963, matchForeign: 0, scope: 'all', assimilated: false, domestic: BRITISH, text: 'Profis von außerhalb der Britischen Inseln sind praktisch ausgeschlossen (zwei Jahre Wohnsitz Pflicht). Engländer, Schotten, Waliser, Nord- und Iren zählen nicht als Ausländer.' },
  { from: 1978, matchForeign: null, scope: 'nonEU', assimilated: false, domestic: BRITISH, workPermit: 'nonEU', permitRule: 'uk78', text: 'Seit 1978 dürfen Ausländer spielen: Spieler aus der EG frei, alle anderen brauchen eine Arbeitserlaubnis – nur für etablierte Nationalspieler („established international reputation“).' },
  { from: 1999, matchForeign: null, scope: 'nonEU', assimilated: false, domestic: BRITISH, workPermit: 'nonEU', permitRule: 'uk99', text: 'Arbeitserlaubnis für Spieler ohne EU-Pass nur mit mindestens 75 % der Pflichtländerspiele der letzten zwei Jahre und einem Land unter den Top 70 der Weltrangliste; sonst entscheidet ein Panel (Ablöse, Gehalt, Klasse).' },
  { from: 2010, matchForeign: null, scope: 'nonEU', assimilated: false, domestic: BRITISH, workPermit: 'nonEU', permitRule: 'uk99', listMax: 25, listLocal: [8, 0], youngFree: 21, text: 'Meldeliste mit höchstens 25 Spielern, davon mindestens acht Homegrown (drei Jahre vor dem 21. Geburtstag in England oder Wales ausgebildet); U21-Spieler zusätzlich. Arbeitserlaubnis für Spieler ohne EU-Pass (75 % der Pflichtländerspiele, Top 70).' },
  { from: 2015, matchForeign: null, scope: 'nonEU', assimilated: false, domestic: BRITISH, workPermit: 'nonEU', permitRule: 'fa15', listMax: 25, listLocal: [8, 0], youngFree: 21, text: 'Meldeliste 25, davon acht Homegrown, U21 zusätzlich. Neue Arbeitserlaubnis der FA: nötiger Anteil der Pflichtländerspiele je nach Weltranglistenplatz (Top 10: 30 %, bis 20: 45 %, bis 30: 60 %, bis 50: 75 %), sonst Exceptions Panel.' },
  { from: 2021, matchForeign: null, scope: 'nonEU', assimilated: false, domestic: BRITISH, workPermit: 'all', permitRule: 'gbe21', listMax: 25, listLocal: [8, 0], youngFree: 21, text: 'Nach dem Brexit brauchen alle Ausländer – auch aus der EU – eine Arbeitserlaubnis nach Punktesystem (15 Punkte; 10–14 Exceptions Panel; ab 2023 ESC-Plätze). Meldeliste 25, davon acht Homegrown, U21 zusätzlich.' },
];

const SCOTLAND: DomesticRules[] = [
  { from: 1963, matchForeign: null, scope: 'nonEU', assimilated: false, domestic: BRITISH, workPermit: 'all', permitRule: 'uk78', text: 'Keine Ausländergrenze; Spieler von außerhalb der Britischen Inseln brauchen eine Arbeitserlaubnis (nur etablierte Nationalspieler).' },
  { from: 1978, matchForeign: null, scope: 'nonEU', assimilated: false, domestic: BRITISH, workPermit: 'nonEU', permitRule: 'uk78', text: 'Keine Ausländergrenze; EG-Bürger frei, alle anderen brauchen eine Arbeitserlaubnis (etablierte Nationalspieler).' },
  { from: 1999, matchForeign: null, scope: 'nonEU', assimilated: false, domestic: BRITISH, workPermit: 'nonEU', permitRule: 'uk99', text: 'Keine Ausländergrenze; Spieler ohne EU-Pass brauchen eine Arbeitserlaubnis: 75 % der Pflichtländerspiele der letzten zwei Jahre, Land unter den Top 70, sonst Panel.' },
  { from: 2021, matchForeign: null, scope: 'nonEU', assimilated: false, domestic: BRITISH, workPermit: 'all', permitRule: 'sfa21', text: 'Nach dem Brexit brauchen alle Ausländer eine Arbeitserlaubnis nach dem Punktesystem der SFA (15 Punkte, sonst Ermessens-Panel).' },
];

const SPAIN: DomesticRules[] = [
  { from: 1962, matchForeign: 0, scope: 'all', assimilated: false, text: 'Ausländer sind seit 1962 gesperrt, nur Spieler spanischer Abstammung (Oriundos) sind erlaubt.' },
  { from: 1973, matchForeign: 2, scope: 'all', assimilated: false, listForeign: 2, text: 'Seit 1973 wieder zwei Ausländer je Verein – gemeldet und auf dem Platz.' },
  { from: 1991, matchForeign: 3, scope: 'all', assimilated: false, listForeign: 4, text: 'Vier Ausländer dürfen gemeldet sein, drei gleichzeitig spielen.' },
  { from: 1996, matchForeign: 3, scope: 'nonEU', assimilated: false, listForeign: 4, text: 'Nach dem Bosman-Urteil zählen EU-Bürger nicht mehr; höchstens vier Nicht-EU-Spieler gemeldet, drei auf dem Platz.' },
  { from: 2003, matchForeign: 3, scope: 'nonEU', assimilated: false, listForeign: 3, listMax: 25, youngFree: 21, text: 'Höchstens drei Nicht-EU-Spieler (Plätze für Extracomunitarios); Meldeliste der ersten Mannschaft mit 25 Spielern, Spieler bis 21 zusätzlich (Reserve, vereinfacht).' },
  { from: 2007, matchForeign: 3, scope: 'nonEU', assimilated: false, listForeign: 3, listMax: 25, youngFree: 21, acpFrom: 2007, text: 'Drei Nicht-EU-Plätze; Spieler aus Afrika, der Karibik und dem Pazifik (Cotonou-Abkommen) zählen wie EU-Bürger. Meldeliste 25.' },
];

const ITALY: DomesticRules[] = [
  { from: 1966, matchForeign: 0, scope: 'all', assimilated: false, text: 'Nach der WM 1966 hat der Verband die Grenzen geschlossen – keine neuen Ausländer.' },
  { from: 1980, matchForeign: 1, scope: 'all', assimilated: false, listForeign: 1, text: 'Seit 1980/81 darf jeder Verein wieder einen Ausländer verpflichten.' },
  { from: 1982, matchForeign: 2, scope: 'all', assimilated: false, listForeign: 2, text: 'Seit 1982/83 zwei Ausländer je Verein.' },
  { from: 1988, matchForeign: 3, scope: 'all', assimilated: false, listForeign: 3, text: 'Seit 1988/89 drei Ausländer je Verein.' },
  { from: 1992, matchForeign: 3, scope: 'all', assimilated: false, text: 'Beliebig viele Ausländer unter Vertrag, aber höchstens drei auf dem Spielberichtsbogen.' },
  { from: 1996, matchForeign: 3, scope: 'nonEU', assimilated: false, listForeign: 5, text: 'Nach Bosman sind EU-Bürger frei; höchstens fünf Nicht-EU-Spieler gemeldet, drei auf dem Platz.' },
  { from: 2003, matchForeign: null, scope: 'nonEU', assimilated: false, listForeign: 5, signNonEU: 2, text: 'Kontingent: höchstens zwei neue Nicht-EU-Spieler aus dem Ausland je Saison, insgesamt fünf gemeldet; auf dem Platz frei.' },
  { from: 2015, matchForeign: null, scope: 'nonEU', assimilated: false, listForeign: 5, signNonEU: 2, listMax: 25, listLocal: [8, 4], youngFree: 21, text: 'Meldeliste mit 25 Spielern, davon acht lokal ausgebildet (vier im eigenen Verein), U21 zusätzlich; je Saison höchstens zwei neue Nicht-EU-Spieler aus dem Ausland.' },
];

const FRANCE: DomesticRules[] = [
  { from: 1963, matchForeign: 2, scope: 'all', assimilated: true, listForeign: 2, text: 'Zwei Ausländer je Verein; wer lange in Frankreich spielt („assimilé“), zählt nicht mit.' },
  { from: 1990, matchForeign: 3, scope: 'all', assimilated: true, listForeign: 3, text: 'Drei Ausländer je Verein, Assimilierte zählen nicht mit.' },
  { from: 1996, matchForeign: null, scope: 'nonEU', assimilated: false, listForeign: 4, text: 'Nach Bosman sind EU-Bürger frei; höchstens vier Nicht-EU-Spieler unter Vertrag gemeldet.' },
  { from: 2001, matchForeign: null, scope: 'nonEU', assimilated: false, listForeign: 4, acpFrom: 2001, text: 'Vier Nicht-EU-Plätze; Spieler aus Afrika, der Karibik und dem Pazifik (Cotonou-Abkommen) zählen wie EU-Bürger.' },
];

const NETHERLANDS: DomesticRules[] = [
  { from: 1963, matchForeign: 3, scope: 'all', assimilated: false, text: 'Höchstens drei Ausländer pro Spiel (Näherung).' },
  { from: 1996, matchForeign: null, scope: 'nonEU', assimilated: false, workPermit: 'nonEU', permitRule: 'wageNL', text: 'Keine Ausländergrenze; Spieler ohne EU-Pass brauchen eine Arbeitserlaubnis mit Mindestgehalt: 150 % des Durchschnittsgehalts der Liga (19/20 Jahre die Hälfte).' },
];

const PORTUGAL: DomesticRules[] = [
  { from: 1963, matchForeign: 2, scope: 'all', assimilated: false, text: 'Zwei Ausländer pro Spiel; Spieler aus den ehemaligen Kolonien gelten teils als Einheimische (vereinfacht nicht abgebildet).' },
  { from: 1991, matchForeign: 3, scope: 'all', assimilated: true, text: 'Drei Ausländer pro Spiel, Assimilierte zählen nicht mit.' },
  { from: 1996, matchForeign: null, scope: 'nonEU', assimilated: false, text: 'Nach Bosman keine Beschränkung mehr – auch nicht für Spieler ohne EU-Pass.' },
];

const BELGIUM: DomesticRules[] = [
  { from: 1963, matchForeign: 3, scope: 'all', assimilated: true, text: 'Drei Ausländer pro Spiel; wer lange in Belgien spielt, zählt als Einheimischer.' },
  { from: 1996, matchForeign: null, scope: 'nonEU', assimilated: false, workPermit: 'nonEU', permitRule: 'wageBE', text: 'Nach Bosman keine Ausländergrenze; Spieler ohne EU-Pass brauchen eine Arbeitserlaubnis mit Mindestgehalt.' },
];

const AUSTRIA: DomesticRules[] = [
  { from: 1963, matchForeign: 2, scope: 'all', assimilated: false, text: 'Höchstens zwei Ausländer pro Spiel.' },
  { from: 1991, matchForeign: 3, scope: 'all', assimilated: true, text: 'Drei Ausländer pro Spiel, Assimilierte zählen nicht mit.' },
  { from: 1996, matchForeign: 3, scope: 'nonEU', assimilated: false, text: 'EU-Bürger frei (Beitritt 1995), höchstens drei Spieler ohne EU-Pass pro Spiel.' },
];

const SWITZERLAND: DomesticRules[] = [
  { from: 1963, matchForeign: 2, scope: 'all', assimilated: false, text: 'Höchstens zwei Ausländer pro Spiel.' },
  { from: 1988, matchForeign: 3, scope: 'all', assimilated: true, text: 'Drei Ausländer pro Spiel, Assimilierte zählen nicht mit.' },
  { from: 1996, matchForeign: 3, scope: 'all', assimilated: true, text: 'Die Schweiz ist nicht in der EU: das Bosman-Urteil gilt noch nicht, weiter drei Ausländer pro Spiel.' },
  { from: 2002, matchForeign: null, scope: 'nonEU', assimilated: false, listForeign: 5, text: 'Freizügigkeit mit der EU seit 2002: EU-Bürger frei, höchstens fünf Spieler ohne EU-Pass gemeldet.' },
];

/** DDR: keine Ausländer (Staatsamateure, Vereine nur mit DDR-Bürgern). */
const GDR: DomesticRules[] = [
  { from: 1963, matchForeign: 0, scope: 'all', assimilated: false, text: 'In der DDR spielen nur DDR-Bürger – Ausländer sind nicht zugelassen.' },
];

export const COUNTRY_RULES: Record<string, DomesticRules[]> = {
  eng: ENGLAND, wal: ENGLAND, nir: SCOTLAND, sco: SCOTLAND, esp: SPAIN, ita: ITALY, fra: FRANCE, ned: NETHERLANDS, por: PORTUGAL,
  bel: BELGIUM, aut: AUSTRIA, sui: SWITZERLAND, gdr: GDR,
};

/** Staaten des Ostblocks: bis 1989 keine Ausländer in den Ligen. */
const EAST = new Set(['urs', 'tch', 'pol', 'hun', 'rou', 'bul', 'alb', 'gdr', 'yug']);
/** EU-/EWR-Beitritt der Heimatländer (Saison-Startjahr; Bosman ab 1996). */
const EU_JOIN: Record<string, number> = {
  lux: 1958, den: 1973, irl: 1973, gre: 1981, swe: 1995, fin: 1995, nor: 1994, isl: 1994,
  pol: 2004, cze: 2004, svk: 2004, hun: 2004, cyp: 2004, mlt: 2004, rou: 2007, bul: 2007, cro: 2013,
};

/** Rückfallregel je Epoche für Länder ohne eigene Tabelle. */
export function fallbackRules(cc: string, year: number): DomesticRules {
  if (EAST.has(cc) && year < 1990) return { from: 1963, matchForeign: 0, scope: 'all', assimilated: false, text: 'Im Ostblock spielen nur Einheimische – Ausländer sind nicht zugelassen.' };
  if (year < 1991) return { from: EAST.has(cc) ? 1990 : 1963, matchForeign: 2, scope: 'all', assimilated: false, text: 'Höchstens zwei Ausländer pro Spiel (übliche Regel der Zeit).' };
  const eu = EU_JOIN[cc];
  const inEU = eu != null && year >= Math.max(1996, eu);
  if (year < 1996 || (!inEU && year < 2000)) return { from: 1991, matchForeign: 3, scope: 'all', assimilated: true, text: 'Drei Ausländer pro Spiel; Assimilierte (fünf Jahre im Land) zählen nicht mit.' };
  if (inEU) return { from: Math.max(1996, eu), matchForeign: 3, scope: 'nonEU', assimilated: false, text: 'EU-Bürger frei (Bosman-Urteil), höchstens drei Spieler ohne EU-Pass pro Spiel.' };
  return { from: 2000, matchForeign: 5, scope: 'all', assimilated: false, text: 'Kein EU-Mitglied: höchstens fünf Ausländer pro Spiel.' };
}
