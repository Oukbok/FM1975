// =============================================================================
// Eigentumsregeln je Land (Wunsch Pascal: Anteile/Aktien verkaufen mit den Folgen
// der jeweiligen Regeln). Schlüssel = Ländercode des Spiels (`homeCountryOf`).
// -----------------------------------------------------------------------------
// companyFrom = ab wann der Profibetrieb als Kapitalgesellschaft geführt werden darf,
// ipoFrom     = ab wann ein Börsengang realistisch ist (erster Börsengang im Land),
// maxExternal = höchstens so viel Prozent dürfen Dritte halten (50+1 → 49).
// Quellen (Stand Recherche 11/2026, Zusammenfassung docs/research/credit.md):
//  - Deutschland: DFB-Bundestag Okt. 1998 erlaubt Kapitalgesellschaften mit 50+1
//    (Mutterverein hält 50 % + 1 Stimme); Börsengang Borussia Dortmund KGaA Okt. 2000
//    (bis heute einziger deutscher Verein an der Börse); Ausnahmen nach 20 Jahren
//    Förderung (Leverkusen, Wolfsburg, Hoffenheim) spielen im Spiel keine Rolle.
//  - Schweden: 51-Prozent-Regel (wie 50+1), AIK Fotboll AB an der Börse 1999.
//  - England/Schottland: Vereine sind seit jeher Kapitalgesellschaften (Ltd); erster
//    Börsengang Tottenham 1983, Manchester United 1991, Celtic 1995; keine Obergrenze.
//  - Italien: Aktiengesellschaften (S.p.A.) seit 1966/1981, Gewinnziel ab 1996;
//    Lazio 1998, Roma 2000, Juventus 2001 an der Börse.
//  - Niederlande: Ajax 1998 an der Börse. Portugal: SAD-Gesetz 1997, Porto/Sporting 1998.
//  - Dänemark: Brøndby IF 1987 an der Börse. Türkei: Beşiktaş/Galatasaray 2002.
//  - Frankreich: SASP ab 1999, Börsengang erst nach dem Gesetz von 2006 (Lyon 2007).
//  - Spanien: SAD-Pflicht 1992, aber kein Börsengang eines Erstligisten.
// Länder ohne Eintrag: Kapitalgesellschaft ab 1998, kein Börsengang, keine 50+1-Grenze
// (höchstens 90 %, ein Rest bleibt beim Verein).
// =============================================================================

export interface OwnershipRule {
  companyFrom: number;
  /** Erstes Jahr eines Börsengangs; null = im Land unüblich. */
  ipoFrom: number | null;
  /** Höchster Anteil Dritter in Prozent. */
  maxExternal: number;
  /** Name der Mehrheitsregel für Texte (leer = keine). */
  rule: string;
}

const DEFAULT: OwnershipRule = { companyFrom: 1998, ipoFrom: null, maxExternal: 90, rule: '' };

export const OWNERSHIP_RULES: Record<string, OwnershipRule> = {
  ger: { companyFrom: 1998, ipoFrom: 1998, maxExternal: 49, rule: '50+1' },
  swe: { companyFrom: 1999, ipoFrom: 1999, maxExternal: 49, rule: '51-Prozent-Regel' },
  eng: { companyFrom: 1975, ipoFrom: 1983, maxExternal: 90, rule: '' },
  sco: { companyFrom: 1975, ipoFrom: 1995, maxExternal: 90, rule: '' },
  wal: { companyFrom: 1975, ipoFrom: 1995, maxExternal: 90, rule: '' },
  ita: { companyFrom: 1981, ipoFrom: 1998, maxExternal: 90, rule: '' },
  ned: { companyFrom: 1996, ipoFrom: 1998, maxExternal: 90, rule: '' },
  por: { companyFrom: 1997, ipoFrom: 1998, maxExternal: 90, rule: '' },
  den: { companyFrom: 1985, ipoFrom: 1987, maxExternal: 90, rule: '' },
  tur: { companyFrom: 1990, ipoFrom: 2002, maxExternal: 90, rule: '' },
  fra: { companyFrom: 1999, ipoFrom: 2007, maxExternal: 90, rule: '' },
  esp: { companyFrom: 1992, ipoFrom: null, maxExternal: 90, rule: '' },
};

export function ownershipRule(cc: string | undefined): OwnershipRule {
  return OWNERSHIP_RULES[cc ?? 'ger'] ?? DEFAULT;
}
