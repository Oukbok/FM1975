// =============================================================================
// JUGEND DER WELTVEREINE – feste Regeln (Wunsch Pascal: echte, aber speicher-
// schonende Jugendmannschaften bei Vereinen ohne vollen Kader, game/worldYouth.ts)
// -----------------------------------------------------------------------------
// Mannschaften (Jahrgang 1. Juli, Alter = Saisonjahr − Geburtsjahr):
//   U17 (B-Jugend) 15–16 Jahre, U19 (A-Jugend) 17–18 Jahre; mit 19 rückt ein
//   Spieler in den Profikader auf oder verlässt den Verein.
// Größe nach Liga-Ebene (1. Liga 12 + 10, 2. Liga 10 + 8, darunter nur U19 mit 8).
//
// Ausbildungstradition je Land und Epoche (grobe Einordnung, Wirkung −1 … +1 auf
// Jugendqualität): Niederlande (Ajax-Schule seit den 1970ern), Frankreich (INF
// Clairefontaine 1988, Pflicht-Leistungszentren der Profivereine), Portugal und
// Spanien (Akademien ab den 1990ern/2000ern), Belgien (Reform der Ausbildung
// nach 2000), Jugoslawien/Serbien/Kroatien (Talentschmieden), England schwach bis
// zum Elite Player Performance Plan 2012, Deutschland ab der NLZ-Pflicht 2001.
// Quellen: allgemeine Fußballgeschichte (Vereins- und Verbandschroniken); bewusst
// grob – es geht um Unterschiede, nicht um Zahlen.
//
// FIFA-Minderjährigenschutz (Reglement Status und Transfer, Art. 19, ab 2001/02):
// internationale Wechsel erst ab 18, innerhalb von EU/EWR ab 16 (data/youthCampSites.ts
// `FIFA_MINOR_RULE`). Beitrittsjahre EU bzw. EWR/Freizügigkeit unten. Ein Profi-
// vertrag (und damit ein Wechsel) ist überall erst ab 16 möglich.
// =============================================================================

/** Größe der U19/U17 nach Liga-Ebene des Vereins. */
export function youthTeamSizes(level: number): { u19: number; u17: number } {
  if (level <= 1) return { u19: 12, u17: 10 };
  if (level === 2) return { u19: 10, u17: 8 };
  return { u19: 8, u17: 0 };
}

/** Ausbildungstradition eines Landes im Jahr (−1 … +1). */
export function youthTradition(country: string, year: number): number {
  const after = (y: number, v: number) => (year >= y ? v : 0);
  switch (country) {
    case 'Niederlande': return 0.7 + after(1995, 0.1);
    case 'Frankreich': return 0.1 + after(1988, 0.5);
    case 'Portugal': return 0.1 + after(1995, 0.4);
    case 'Spanien': return 0.1 + after(2000, 0.5);
    case 'Belgien': return after(2003, 0.6);
    case 'Jugoslawien': case 'Serbien': case 'Kroatien': return 0.5;
    case 'Tschechoslowakei': case 'Tschechien': case 'Slowakei': case 'Ungarn': return 0.2;
    case 'DDR': return 0.4;
    case 'Sowjetunion': case 'Ukraine': return 0.3;
    case 'Deutschland': return after(2001, 0.5);
    case 'England': return -0.3 + after(2012, 0.6);
    case 'Schottland': case 'Wales': case 'Nordirland': return -0.2;
    case 'Italien': return 0.1;
    case 'Daenemark': case 'Schweden': case 'Norwegen': return after(1990, 0.2);
    case 'Island': return after(2005, 0.3);
    case 'Malta': case 'Luxemburg': case 'Zypern': case 'Albanien': return -0.4;
    default: return 0;
  }
}

/** Beitritt zur EU bzw. EWR/Freizügigkeit (Schweiz 2002); Austritt Großbritanniens Ende 2020. */
const EU_FROM: Record<string, number> = {
  Deutschland: 1958, DDR: 1990, Frankreich: 1958, Italien: 1958, Niederlande: 1958, Belgien: 1958, Luxemburg: 1958,
  England: 1973, Schottland: 1973, Wales: 1973, Nordirland: 1973, Irland: 1973, Daenemark: 1973,
  Griechenland: 1981, Spanien: 1986, Portugal: 1986, Oesterreich: 1995, Finnland: 1995, Schweden: 1995,
  Norwegen: 1994, Island: 1994, Schweiz: 2002,
  Polen: 2004, Ungarn: 2004, Tschechien: 2004, Slowakei: 2004, Zypern: 2004, Malta: 2004,
  Rumaenien: 2007, Bulgarien: 2007, Kroatien: 2013,
};
const EU_UNTIL: Record<string, number> = { England: 2020, Schottland: 2020, Wales: 2020, Nordirland: 2020 };

/** Gehört das Land im (Saison-)Jahr zu EU/EWR? */
export function inEu(country: string, year: number): boolean {
  const from = EU_FROM[country];
  return from != null && year >= from && year <= (EU_UNTIL[country] ?? 9999);
}

/** Ab der Saison gilt der FIFA-Minderjährigenschutz. */
export const MINOR_RULE_FROM = 2001;
/** Jünger darf niemand einen Vertrag unterschreiben. */
export const MIN_SIGN_AGE = 16;

/** Mindestalter für einen Wechsel von `from` nach `to` in der Saison `year` (Saisonjahr). */
export function minTransferAge(from: string, to: string, year: number): number {
  if (from === to || year < MINOR_RULE_FROM) return MIN_SIGN_AGE;
  return inEu(from, year) && inEu(to, year) ? 16 : 18;
}
