// =============================================================================
// STARTSCHULDEN (Wunsch Pascal: „Schulden wie im echten Leben“) – Vereine der
// 1./2. Ebene, die zu einem Startjahr nachweislich hoch verschuldet waren.
// Beim Spielstart bekommt der Verein (eigener wie KI) einen Kredit „Altschulden“
// in dieser Höhe (game/startDebtsGame.ts → `Club.loans`, Zins + Tilgung monatlich wie
// jeder Kredit, engine/clubBusiness.ts `serviceLoans`). Nur beim Anlegen eines
// neuen Spiels, nie rückwirkend für laufende Spielstände.
// Verfremdete Namen: Zuordnung über die bestehenden Vereins-IDs (data/world/clubs/<land>.ts).
// Beträge in Mio. (DM bis 2001, € ab 2002 – Fremdwährungen zum damaligen Kurs in € bzw.
// DM umgerechnet), gerundet; Quellen und Lücken: docs/research/schulden.md.
// =============================================================================

export interface StartDebt {
  /** Vereins-ID im Spiel (Weltdaten). */
  id: string;
  /** Land (Weltdaten-Kürzel), nur zur Übersicht/Prüfung. */
  cc: string;
  /** Gilt für Startjahre von … bis … (Saisonbeginn). */
  from: number;
  to: number;
  /** Schulden in Mio. (DM bis 2001, € ab 2002). */
  mio: number;
  /** Laufzeit des Altschulden-Kredits in Jahren. */
  years: number;
  /** Kurze Begründung (Anzeige im Kredit, Recherche-Verweis). */
  note: string;
}

export const START_DEBTS: StartDebt[] = [
  // --- Deutschland -------------------------------------------------------------
  { id: 'muc', cc: 'ger', from: 1975, to: 1978, mio: 4, years: 6, note: 'Steuerschulden und Defizite der Meisterjahre (1977: ≈ 2,3 Mio. DM Körperschaftsteuer)' },
  { id: 'muc', cc: 'ger', from: 1979, to: 1981, mio: 7.5, years: 6, note: 'Schuldenberg beim Amtsantritt des Managers 1979 (≈ 7–8 Mio. DM)' },
  { id: 'n_dor', cc: 'ger', from: 1983, to: 1987, mio: 8, years: 8, note: 'Drohende Insolvenz 1984 (über 4 Mio. € = ≈ 8 Mio. DM), Notvorstand' },
  { id: 'n_dor', cc: 'ger', from: 2003, to: 2007, mio: 130, years: 15, note: 'Beinahe-Insolvenz 2005, Nettoverschuldung 2006 ≈ 150 Mio. €' },
  { id: 'n_dor', cc: 'ger', from: 2008, to: 2011, mio: 75, years: 10, note: 'Nettoverschuldung 2010 ≈ 73 Mio. €' },
  { id: 'gel', cc: 'ger', from: 2007, to: 2012, mio: 250, years: 20, note: 'Gesamtschulden 2009 ≈ 280 Mio. € (davon 136,5 Mio. € verbrieft)' },
  { id: 'gel', cc: 'ger', from: 2019, to: 2021, mio: 200, years: 15, note: 'Verbindlichkeiten 2020 ≈ 217 Mio. €, 2021 ≈ 184 Mio. €' },
  { id: 'gel', cc: 'ger', from: 2022, to: 2025, mio: 110, years: 12, note: 'Verbindlichkeiten 30.6.2025 ≈ 111 Mio. €' },
  { id: 'gel', cc: 'ger', from: 2026, to: 2027, mio: 98, years: 12, note: 'Verbindlichkeiten 30.6.2026 ≈ 98 Mio. €' },
  // --- England (Pfund zum damaligen Kurs in €) -------------------------------------
  { id: 'eng-leeds', cc: 'eng', from: 2002, to: 2004, mio: 155, years: 12, note: 'Schulden nach dem Ausgabenrausch ≈ 100–119 Mio. £ („Doing a Leeds“)' },
  { id: 'eng-manchester-rot', cc: 'eng', from: 2005, to: 2012, mio: 950, years: 25, note: 'Fremdfinanzierte Übernahme 2005: ≈ 650 Mio. £ Kredite und Anleihen' },
  { id: 'eng-manchester-rot', cc: 'eng', from: 2013, to: 2027, mio: 560, years: 20, note: 'Nettoverschuldung 2016 (Europaverband): 561 Mio. €' },
  { id: 'eng-liverpool-rot', cc: 'eng', from: 2014, to: 2017, mio: 270, years: 15, note: 'Nettoverschuldung 2016 (Europaverband): 272 Mio. €' },
  { id: 'eng-newcastle', cc: 'eng', from: 2014, to: 2017, mio: 180, years: 15, note: 'Nettoverschuldung 2016 (Europaverband): 179 Mio. €' },
  { id: 'eng-sunderland', cc: 'eng', from: 2014, to: 2017, mio: 180, years: 15, note: 'Nettoverschuldung 2016 (Europaverband): 180 Mio. €' },
  // --- Spanien ---------------------------------------------------------------------
  { id: 'esp-valencia', cc: 'esp', from: 2007, to: 2009, mio: 500, years: 20, note: 'Schulden Juni 2008 ≈ 502 Mio. € (Stadionneubau)' },
  { id: 'esp-valencia', cc: 'esp', from: 2010, to: 2012, mio: 360, years: 20, note: 'Schulden 2011/12 ≈ 500 Mio. US-$ (≈ 360 Mio. €)' },
  { id: 'esp-valencia', cc: 'esp', from: 2014, to: 2017, mio: 240, years: 15, note: 'Nettoverschuldung 2016 (Europaverband): 242 Mio. €' },
  { id: 'esp-madrid-rot-weiss', cc: 'esp', from: 2010, to: 2012, mio: 490, years: 20, note: 'Schulden 2011/12 ≈ 675 Mio. US-$ (≈ 490 Mio. €, inkl. Steuerschulden)' },
  { id: 'esp-madrid-rot-weiss', cc: 'esp', from: 2014, to: 2017, mio: 270, years: 15, note: 'Nettoverschuldung 2016 (Europaverband): 271 Mio. €' },
  { id: 'esp-madrid-weiss', cc: 'esp', from: 2010, to: 2012, mio: 560, years: 20, note: 'Schulden 2011/12 ≈ 773 Mio. US-$ (≈ 560 Mio. €)' },
  { id: 'esp-barcelona', cc: 'esp', from: 2010, to: 2012, mio: 550, years: 20, note: 'Schulden 2011/12 ≈ 756 Mio. US-$ (≈ 550 Mio. €)' },
  { id: 'esp-barcelona', cc: 'esp', from: 2021, to: 2024, mio: 1350, years: 25, note: 'Schulden und Verpflichtungen März 2021: 1,35 Mrd. € (Nettofinanzschulden 673 Mio. €)' },
  // --- Italien ---------------------------------------------------------------------
  { id: 'ita-rom-himmelblau', cc: 'ita', from: 2003, to: 2003, mio: 470, years: 23, note: 'Schulden 30.6.2003 ≈ 471 Mio. € (Zusammenbruch des Mutterkonzerns)' },
  { id: 'ita-rom-himmelblau', cc: 'ita', from: 2004, to: 2006, mio: 350, years: 23, note: 'Schulden 30.6.2004 ≈ 350 Mio. €, Steuerschuld in 23 Jahresraten' },
  { id: 'ita-mailand-blau-schwarz', cc: 'ita', from: 2014, to: 2017, mio: 300, years: 15, note: 'Nettoverschuldung 2016 (Europaverband): 303 Mio. €' },
  { id: 'ita-turin-schwarz-weiss', cc: 'ita', from: 2014, to: 2017, mio: 280, years: 15, note: 'Nettoverschuldung 2016 (Europaverband): 283 Mio. € (Stadionneubau)' },
  { id: 'ita-rom-rot-gelb', cc: 'ita', from: 2014, to: 2017, mio: 255, years: 15, note: 'Nettoverschuldung 2016 (Europaverband): 255 Mio. €' },
  { id: 'ita-mailand-rot-schwarz', cc: 'ita', from: 2014, to: 2017, mio: 210, years: 15, note: 'Nettoverschuldung 2016 (Europaverband): 210 Mio. €' },
  // --- Frankreich ------------------------------------------------------------------
  { id: 'fra-lyon', cc: 'fra', from: 2014, to: 2017, mio: 255, years: 20, note: 'Nettoverschuldung 2016 (Europaverband): 254 Mio. € (Stadionneubau)' },
  { id: 'fra-paris', cc: 'fra', from: 2014, to: 2017, mio: 165, years: 10, note: 'Nettoverschuldung 2016 (Europaverband): 167 Mio. €' },
];

/** Eintrag eines Vereins für ein Startjahr (oder undefined). */
export function startDebtFor(id: string, year: number): StartDebt | undefined {
  return START_DEBTS.find((d) => d.id === id && year >= d.from && year <= d.to);
}
