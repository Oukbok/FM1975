// =============================================================================
// EIGENTÜMER & INVESTOREN DER WELT – historische Einstiege unterschiedlicher Größe und Einstiege
// nach 2026 (Wunsch Pascal 11/2026: „Heutzutage ist die ganze Premier League mit Investoren
// durchsetzt, oder?“ – ja: 2023/24 hatten 15 der 20 Klubs mindestens einen ausländischen
// Anteilseigner, 14 gehörten zu Mehrvereins-Gruppen, 11 mit US-Eigentümern).
// -----------------------------------------------------------------------------
// `mult` = Kaufkraft-Faktor wie in data/worldInvestors.ts. Die meisten Übernahmen bringen wenig
// frisches Geld (US-Sportgruppen, Private Equity, fremdfinanzierte Käufe: 0,95–1,2 – die
// Schulden der Übernahme trägt dann der Verein), einige deutlich mehr (Mäzene, Tycoons: 1,3–1,8),
// nur wenige sehr viel (Staatsfonds, Rohstoff-Milliardäre: 2,0–2,6 – stehen in data/worldInvestors.ts).
// Deutschland: 50+1 – nur die Ausnahmen (Werksvereine, langjährige Förderer, Getränkekonzern).
// Spanien: Real/Barcelona/Bilbao/Pamplona bleiben Mitgliedervereine.
// Quellen (abgerufen 11/2026): CIES Football Observatory „Club ownership in Europe“ (06.03.2024,
//   cies.ch: ausländische Anteilseigner 23/24 – Premier League 75 %, Ligue 1 61 %, Serie A 40 %,
//   LaLiga 40 %, Bundesliga 11 %; Mehrvereins-Gruppen PL 70 %, L1 56 %, SA 45 %, LL 45 %, BL 28 %;
//   US-Herkunft 54 % der Auslandsinvestitionen 2019–23, 77 % des Private-Equity-Geldes);
//   cityam.com „Premier League: US owners dominate over half of 20 clubs“ (Eigentümer je Klub 2025/26);
//   UEFA „The European Club Finance and Investment Landscape“ 2024/2025 (ecfil.uefa.com: 2025
//   Mehrheitsübernahmen bei 29 Erstligisten, 111 Deals, Trend zu Zweitligisten/Minderheiten);
//   en.wikipedia.org Artikel der jeweiligen Vereine/Übernahmen (Jahre). Vorbilder nur in
//   docs/research/world-investors.md; hier verfremdet.
// =============================================================================
import type { InvestorDef } from './worldInvestors';

const I = (id: string, year: number, to: number | undefined, country: string, club: string, mult: number, label: string): InvestorDef =>
  ({ id, year, ...(to != null ? { to } : {}), country, clubs: [club], mult, label });

/** Historische Übernahmen (zusätzlich zu den großen in data/worldInvestors.ts). */
export const HIST_INVESTORS: InvestorDef[] = [
  // England: Mäzene der frühen 90er, ab 2005 US-Sportgruppen und Private Equity, Asien, Mehrvereins-Gruppen
  I('eng91', 1991, 2000, 'England', 'eng-blackburn', 1.8, 'Ein Stahlunternehmer aus der Stadt steckt sein Vermögen in den Heimatverein Blackburns'),
  I('eng97', 1997, 2012, 'England', 'eng-london-suedwest', 1.4, 'Ein Kaufhausbesitzer übernimmt einen Londoner Verein'),
  I('eng01', 2001, undefined, 'England', 'eng-london-nord', 1.1, 'Eine Investmentgesellschaft übernimmt einen Londoner Traditionsverein'),
  I('eng05', 2005, undefined, 'England', 'eng-manchester-rot', 0.95, 'Eine US-Familie kauft einen Verein aus Manchester – auf Pump, die Schulden trägt der Verein'),
  I('eng06a', 2006, 2015, 'England', 'eng-birmingham-weinrot', 1.2, 'Ein US-Unternehmer übernimmt einen Verein aus Birmingham'),
  I('eng06b', 2006, 2009, 'England', 'eng-portsmouth', 1.4, 'Ein Geschäftsmann kauft den Verein aus Portsmouth und investiert kräftig'),
  I('eng07a', 2007, 2009, 'England', 'eng-liverpool-rot', 0.95, 'Zwei US-Investoren übernehmen einen Verein aus Liverpool – fremdfinanziert'),
  I('eng07b', 2007, undefined, 'England', 'eng-london-rot', 1.05, 'Ein US-Sportunternehmer steigt bei einem Londoner Verein ein'),
  I('eng09', 2009, undefined, 'England', 'eng-brighton', 1.2, 'Ein Unternehmer aus der Wettbranche übernimmt seinen Heimatverein an der Südküste'),
  I('eng10a', 2010, undefined, 'England', 'eng-liverpool-rot', 1.15, 'Eine US-Sportgruppe übernimmt einen Verein aus Liverpool'),
  I('eng10b', 2010, undefined, 'England', 'eng-leicester', 1.4, 'Ein Handelskonzern aus Südostasien übernimmt den Verein aus Leicester'),
  I('eng10c', 2010, 2020, 'England', 'eng-london-ost', 1.1, 'Zwei Geschäftsleute übernehmen einen Verein aus dem Londoner Osten'),
  I('eng11a', 2011, 2018, 'England', 'eng-london-blau-weiss', 1.4, 'Ein Luftfahrtunternehmer aus Malaysia übernimmt einen Londoner Verein'),
  I('eng11b', 2011, 2021, 'England', 'eng-bournemouth', 1.3, 'Ein Petrochemie-Unternehmer übernimmt den Verein aus Bournemouth'),
  I('eng13', 2013, undefined, 'England', 'eng-london-suedwest', 1.15, 'Ein US-Unternehmer übernimmt einen Londoner Verein'),
  I('eng16a', 2016, undefined, 'England', 'eng-wolverhampton', 1.5, 'Ein chinesischer Mischkonzern übernimmt den Verein aus Wolverhampton'),
  I('eng16b', 2016, 2023, 'England', 'eng-liverpool-blau', 1.3, 'Ein Investor übernimmt einen Verein aus Liverpool'),
  I('eng17a', 2017, undefined, 'England', 'eng-nottingham-rot', 1.3, 'Ein griechischer Reeder übernimmt einen Verein aus Nottingham'),
  I('eng17b', 2017, 2021, 'England', 'eng-southampton', 1.05, 'Ein chinesischer Investor steigt in Southampton ein'),
  I('eng18', 2018, undefined, 'England', 'eng-birmingham-weinrot', 1.4, 'Zwei Milliardäre aus Ägypten und den USA übernehmen einen Verein aus Birmingham'),
  I('eng20', 2020, undefined, 'England', 'eng-burnley', 1.05, 'Eine US-Investorengruppe übernimmt den Verein aus Burnley'),
  I('eng21b', 2021, undefined, 'England', 'eng-london-ost', 1.1, 'Ein tschechischer Energieunternehmer steigt bei einem Verein im Londoner Osten ein'),
  I('eng22a', 2022, undefined, 'England', 'eng-london-west', 1.6, 'Ein US-Finanzinvestor übernimmt einen Londoner Verein'),
  I('eng22b', 2022, undefined, 'England', 'eng-bournemouth', 1.2, 'Eine US-Mehrvereins-Gruppe übernimmt den Verein aus Bournemouth'),
  I('eng22c', 2022, undefined, 'England', 'eng-southampton', 1.1, 'Eine Mehrvereins-Gruppe übernimmt den Verein aus Southampton'),
  I('eng23', 2023, undefined, 'England', 'eng-leeds', 1.2, 'Eine US-Sportgruppe übernimmt den Verein aus Leeds'),
  I('eng24a', 2024, undefined, 'England', 'eng-manchester-rot', 1.1, 'Ein Chemie-Unternehmer steigt bei einem Verein aus Manchester ein'),
  I('eng24b', 2024, undefined, 'England', 'eng-liverpool-blau', 1.15, 'Eine US-Gruppe übernimmt einen Verein aus Liverpool'),
  // Schottland
  I('sco88', 1988, 2010, 'Schottland', 'sco-glasgow-blau', 1.6, 'Ein Stahlunternehmer übernimmt einen Verein aus Glasgow und kauft Stars aus ganz Europa'),
  I('sco05', 2005, 2012, 'Schottland', 'sco-edinburgh-weinrot', 1.4, 'Ein Bankier übernimmt einen Verein aus Edinburgh'),
  // Italien: Industriellen-Familien, Lebensmittelkonzerne, ab 2011 US-Investoren und Fonds
  I('ita90', 1990, 2003, 'Italien', 'ita-parma', 1.5, 'Ein Lebensmittelkonzern finanziert den Verein aus Parma'),
  I('ita92', 1992, 2002, 'Italien', 'ita-rom-himmelblau', 1.5, 'Ein Lebensmittelunternehmer übernimmt einen Verein aus Rom'),
  I('ita95', 1995, 2012, 'Italien', 'ita-mailand-blau-schwarz', 1.4, 'Eine Ölunternehmer-Familie übernimmt einen Mailänder Verein'),
  I('ita11', 2011, 2019, 'Italien', 'ita-rom-rot-gelb', 1.1, 'US-Investoren übernehmen einen Verein aus Rom'),
  I('ita16', 2016, 2023, 'Italien', 'ita-mailand-blau-schwarz', 1.4, 'Ein chinesischer Handelskonzern übernimmt einen Mailänder Verein'),
  I('ita18', 2018, 2021, 'Italien', 'ita-mailand-rot-schwarz', 1.1, 'Ein US-Hedgefonds übernimmt einen Mailänder Verein'),
  I('ita19', 2019, undefined, 'Italien', 'ita-florenz', 1.15, 'Ein US-Kabelunternehmer übernimmt den Verein aus Florenz'),
  I('ita20', 2020, undefined, 'Italien', 'ita-rom-rot-gelb', 1.2, 'Eine US-Unternehmensgruppe übernimmt einen Verein aus Rom'),
  I('ita22a', 2022, undefined, 'Italien', 'ita-mailand-rot-schwarz', 1.15, 'Ein US-Finanzinvestor übernimmt einen Mailänder Verein'),
  I('ita22b', 2022, undefined, 'Italien', 'ita-bergamo', 1.1, 'US-Investoren steigen beim Verein aus Bergamo ein'),
  I('ita22c', 2022, undefined, 'Italien', 'ita-como', 1.6, 'Eine Unternehmerfamilie aus Indonesien übernimmt den Verein aus Como'),
  I('ita24', 2024, undefined, 'Italien', 'ita-mailand-blau-schwarz', 1.0, 'Ein US-Fonds übernimmt einen Mailänder Verein für einen geplatzten Kredit'),
  // Frankreich
  I('fra86', 1986, 1993, 'Frankreich', 'fra-marseille', 1.6, 'Ein Geschäftsmann übernimmt den Verein aus Marseille und kauft Europas Stars'),
  I('fra91', 1991, 2005, 'Frankreich', 'fra-paris', 1.3, 'Ein Fernsehsender übernimmt den Hauptstadtverein in Paris'),
  I('fra11b', 2011, undefined, 'Frankreich', 'fra-monaco', 1.8, 'Ein Düngemittel-Milliardär übernimmt den Verein aus Monaco'),
  I('fra16', 2016, undefined, 'Frankreich', 'fra-marseille', 1.2, 'Ein US-Unternehmer übernimmt den Verein aus Marseille'),
  I('fra19', 2019, undefined, 'Frankreich', 'fra-nizza', 1.15, 'Ein Chemiekonzern übernimmt den Verein aus Nizza'),
  I('fra22', 2022, undefined, 'Frankreich', 'fra-lyon', 1.1, 'Eine US-Mehrvereins-Gruppe übernimmt den Verein aus Lyon'),
  I('fra23', 2023, undefined, 'Frankreich', 'fra-strassburg', 1.15, 'Eine Mehrvereins-Gruppe übernimmt den Verein aus Straßburg'),
  // Spanien (Kapitalgesellschaften ab 1992; die großen Mitgliedervereine bleiben ausgenommen)
  I('esp10', 2010, 2012, 'Spanien', 'esp-malaga', 1.7, 'Ein Scheich vom Golf übernimmt den Verein aus Málaga'),
  I('esp14', 2014, undefined, 'Spanien', 'esp-valencia', 1.2, 'Ein Geschäftsmann aus Singapur übernimmt den Verein aus Valencia'),
  I('esp15', 2015, 2018, 'Spanien', 'esp-madrid-rot-weiss', 1.1, 'Ein chinesischer Konzern steigt bei einem Madrider Verein ein'),
  I('esp16a', 2016, undefined, 'Spanien', 'esp-barcelona-blau-weiss', 1.15, 'Ein chinesischer Unternehmer übernimmt einen Verein aus Barcelona'),
  I('esp16b', 2016, undefined, 'Spanien', 'esp-palma', 1.1, 'US-Investoren übernehmen den Verein aus Palma'),
  I('esp17', 2017, undefined, 'Spanien', 'esp-girona', 1.2, 'Eine Mehrvereins-Gruppe übernimmt den Verein aus Girona'),
  // Deutschland: Ausnahmen von 50+1
  I('ger75', 1975, undefined, 'Deutschland', 'n_lev', 1.25, 'Ein Chemiekonzern trägt seinen Werksverein'),
  I('ger97', 1997, undefined, 'Deutschland', 'h_wob', 1.4, 'Ein Autokonzern baut seinen Werksverein zum Profiverein aus'),
  I('ger00', 2000, undefined, 'Deutschland', 'ger-hoffenheim', 1.5, 'Ein Software-Milliardär fördert den Dorfverein seiner Jugend'),
  I('ger04', 2004, undefined, 'Deutschland', 'h_ing', 1.2, 'Ein Autokonzern fördert den Verein aus Ingolstadt'),
  I('ger09', 2009, undefined, 'Deutschland', 'ger-leipzig-rot', 1.8, 'Ein Getränkekonzern gründet in Leipzig einen Verein und finanziert den Aufstieg'),
  I('ger19', 2019, 2022, 'Deutschland', 'ber', 1.3, 'Ein Investor steigt bei einem Berliner Verein ein'),
  // Russland, Ukraine, Türkei, Griechenland, Österreich
  I('ukr96', 1996, undefined, 'Ukraine', 'ukr-donezk', 1.8, 'Ein Bergbau-Milliardär übernimmt den Verein aus Donezk'),
  I('rus05', 2005, 2021, 'Russland', 'rus-sankt-petersburg', 2.0, 'Ein Gaskonzern übernimmt den Verein aus Sankt Petersburg'),
  I('rus11', 2011, 2012, 'Russland', 'rus-machatschkala', 2.2, 'Ein Milliardär macht den Verein aus Machatschkala zum Gehaltskrösus'),
  I('tur14', 2014, undefined, 'Tuerkei', 'tur-istanbul-basaksehir', 1.4, 'Ein staatsnaher Förderkreis baut einen Istanbuler Stadtteilverein auf'),
  I('gre10', 2010, undefined, 'Griechenland', 'gre-piraeus', 1.4, 'Ein Reeder übernimmt den Verein aus Piräus'),
  I('aut05', 2005, undefined, 'Oesterreich', 'aut-salzburg', 1.8, 'Ein Getränkekonzern übernimmt den Verein aus Salzburg'),
];

// -----------------------------------------------------------------------------
// Einstiege nach den echten Daten (ab 2026) – Hintergrundprozess in game/worldInvestors.ts
// -----------------------------------------------------------------------------
/** Erste Saison des Hintergrundprozesses (davor nur die Listen). */
export const GEN_FROM = 2026;

/**
 * Erwartete neue Übernahmen je Saison und Liga (Historisch/Standard). Grundlage: Deals der
 * letzten Jahre (CIES/UEFA, siehe Kopf) – England am meisten, Deutschland wegen 50+1 kaum.
 * Fehlt ein Land: `GEN_RATE_DEFAULT` × Ansehen.
 */
export const GEN_RATE: Record<string, number> = {
  England: 1.3, Italien: 0.8, Frankreich: 0.7, Spanien: 0.45, Deutschland: 0.12, Portugal: 0.3, Niederlande: 0.25,
  Belgien: 0.3, Tuerkei: 0.25, Schottland: 0.2, Daenemark: 0.15, Schweiz: 0.12, Oesterreich: 0.12, Griechenland: 0.15,
  USA: 0.4, Brasilien: 0.35, Mexiko: 0.15, Japan: 0.1,
};
export const GEN_RATE_DEFAULT = 0.04;
/** Höchstens so viel Anteil der Erstligisten einer Liga hat gleichzeitig einen neuen Investor. */
export const GEN_SHARE_MAX = 0.75;

/** Arten der neuen Investoren: Anteil, Spanne des Kaufkraft-Faktors, Laufzeit in Saisons, Text. */
export const GEN_KINDS: { w: number; mult: [number, number]; years: [number, number]; label: string }[] = [
  { w: 0.38, mult: [0.95, 1.12], years: [5, 12], label: 'Eine US-Sportgruppe übernimmt' },
  { w: 0.2, mult: [1.0, 1.15], years: [4, 10], label: 'Ein Finanzinvestor übernimmt' },
  { w: 0.2, mult: [1.05, 1.25], years: [5, 15], label: 'Eine Mehrvereins-Gruppe kauft sich ein bei' },
  { w: 0.15, mult: [1.25, 1.7], years: [4, 12], label: 'Ein Milliardär übernimmt' },
  { w: 0.07, mult: [1.8, 2.4], years: [6, 15], label: 'Ein Staatsfonds übernimmt' },
];
