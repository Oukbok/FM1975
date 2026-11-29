// =============================================================================
// KAUFKRAFT DER LIGEN & INVESTOREN IM AUSLAND (Wunsch Pascal 11/2026: „das Ausland soll sich
// realistisch verhalten“ – Starspieler verteilen sich nach Geld, nicht nach reiner Stärke)
// -----------------------------------------------------------------------------
// 1) `LEAGUE_ECON`: Kaufkraft je Liga (Spielwert, 1,0 = übliche Spitzenliga der Zeit) –
//    was die Vereine eines Landes an Ablöse und Gehalt im Weltvergleich zahlen können.
//    Grob aus TV-Verträgen, Umsätzen und Transferbilanzen (Deloitte Football Money League ab
//    1996/97, Premier League ab 1992, Bosman 1995, Serie A der 80er/90er, Russland 2005–2014);
//    die Geldschübe einzelner Vereine/Staaten stehen NICHT hier, sondern unten als Investoren.
// 2) `INVESTORS`: historische Übernahmen/Geldschübe (verfremdet). Option „Historische Entwicklung
//    der Vereine“ Historisch/Streng: der Investor kommt zum Jahr an seinen Verein (fehlt der im
//    Spiel oder ist es dein Verein: attraktivster Verein seines Landes). „Frei“: zum Jahr sucht er
//    sich den attraktivsten Verein der Welt (Ligaruf × Kaufkraft × Größe × Zufall) – das kann
//    ein anderes Land oder ein KI-Verein deiner Liga sein; staatliche Ligaprogramme (China,
//    Saudi-Arabien) bleiben dort nur mit `homeStay` im eigenen Land.
// Quellen (abgerufen 11/2026): aljazeera.com 08.06.2023 („Why has Saudi sovereign fund taken over
//   kingdom’s football clubs?“ – PIF übernimmt 75 % von vier Vereinen); thenationalnews.com
//   05.06.2023; espn.com „Saudi Pro League transfer spending summer PIF gamble“; espn.com „How the
//   Chinese Super League bubble burst“; axios.com 30.03.2021 (Gehaltsdeckel, Jiangsu aufgelöst);
//   en.wikipedia.org „Designated Player Rule“ (MLS 2007), „North American Soccer League (1968–84)“,
//   „J.League“ (Start 1993), „Chelsea F.C. ownership“ (2003–2022), „City Football Group“ (2008),
//   „Qatar Sports Investments“ (PSG 2011), „Newcastle United takeover“ (Okt. 2021),
//   „Silvio Berlusconi“ (AC Mailand 1986–2017). Vorbilder nur in docs/research/overseas-leagues.md.
// =============================================================================

export type Curve = [year: number, value: number][];

/** Kaufkraft je Hintergrund-Schlüssel (fehlt = `ECON_DEFAULT`). */
export const LEAGUE_ECON: Record<string, Curve> = {
  England: [[1975, 1.0], [1985, 0.8], [1992, 1.1], [1997, 1.3], [2005, 1.6], [2013, 1.9], [2016, 2.2], [2025, 2.4]],
  Italien: [[1975, 0.85], [1980, 1.05], [1986, 1.4], [1995, 1.5], [2002, 1.3], [2010, 1.0], [2025, 1.0]],
  Spanien: [[1975, 1.1], [1985, 1.0], [1995, 1.2], [2005, 1.4], [2015, 1.6], [2025, 1.5]],
  Deutschland: [[1975, 1.1], [1985, 1.0], [1995, 1.0], [2005, 1.1], [2015, 1.3], [2025, 1.4]],
  Frankreich: [[1975, 0.7], [1988, 0.9], [1995, 0.8], [2005, 0.9], [2025, 1.0]],
  Niederlande: [[1975, 0.9], [1985, 0.7], [1995, 0.7], [2000, 0.6], [2025, 0.5]],
  Belgien: [[1975, 0.8], [1990, 0.6], [2025, 0.5]],
  Portugal: [[1975, 0.6], [2025, 0.6]],
  Schottland: [[1975, 0.7], [1988, 0.85], [2000, 0.6], [2025, 0.45]],
  Tuerkei: [[1975, 0.45], [2000, 0.8], [2025, 0.85]],
  Russland: [[1992, 0.4], [2005, 0.9], [2013, 1.1], [2022, 0.5]],
  Ukraine: [[1992, 0.35], [2005, 0.7], [2014, 0.4]],
  Griechenland: [[1975, 0.55], [2025, 0.55]],
  // Ostblock vor der Öffnung: kaum Devisen.
  Sowjetunion: [[1975, 0.3]], Polen: [[1975, 0.3], [1990, 0.35]], Ungarn: [[1975, 0.3], [1990, 0.35]],
  Tschechoslowakei: [[1975, 0.3]], Rumaenien: [[1975, 0.3], [1990, 0.35]], Bulgarien: [[1975, 0.3]], DDR: [[1975, 0.25]],
  // Übersee (ohne die Ligaprogramme unten)
  Brasilien: [[1975, 0.55], [1990, 0.45], [2000, 0.45], [2010, 0.6], [2025, 0.65]],
  Argentinien: [[1975, 0.5], [1990, 0.4], [2025, 0.35]],
  Mexiko: [[1975, 0.45], [2000, 0.55], [2010, 0.6], [2025, 0.65]],
  USA: [[1975, 0.75], [1980, 0.8], [1984, 0.4], [1996, 0.4], [2007, 0.6], [2015, 0.8], [2025, 0.95]],
  Japan: [[1975, 0.2], [1992, 0.3], [1993, 0.9], [1996, 0.8], [2000, 0.55], [2025, 0.6]],
  China: [[1975, 0.15], [1994, 0.35], [2010, 0.5], [2021, 0.35], [2025, 0.35]],
  'Saudi-Arabien': [[1975, 0.35], [1990, 0.5], [2010, 0.6], [2025, 0.7]],
};
export const ECON_DEFAULT = 0.45;

export function curveAt(cv: Curve | undefined, year: number, fallback: number): number {
  if (!cv?.length) return fallback;
  if (year <= cv[0][0]) return cv[0][1];
  for (let i = 1; i < cv.length; i++) {
    const [y1, v1] = cv[i];
    if (year <= y1) { const [y0, v0] = cv[i - 1]; return v0 + ((v1 - v0) * (year - y0)) / (y1 - y0); }
  }
  return cv[cv.length - 1][1];
}
/** Kaufkraft einer Liga im Jahr (ohne Investoren). */
export const leagueEconAt = (key: string, year: number): number => curveAt(LEAGUE_ECON[key], year, ECON_DEFAULT);

export interface InvestorDef {
  id: string;
  /** Jahr des Einstiegs (Saison-Startjahr). */
  year: number;
  /** Letzte Saison (fehlt = bleibt). */
  to?: number;
  /** Land des historischen Vereins (Hintergrund-Schlüssel). */
  country: string;
  /** Historische Vereine: Weltdaten-ID ohne `w_` (z. B. 'eng-london-west') bzw. Kontinentalverein `w_ct_…`. */
  clubs: string[];
  /** Kaufkraft-Faktor des Vereins (2 = doppelt so viel Geld wie ein Spitzenverein seiner Liga). */
  mult: number;
  /** Staatliches Ligaprogramm: hebt zusätzlich Kaufkraft/Ansehen der ganzen Liga des Landes. */
  league?: { econ: number; rep: number };
  /** Option „Frei“: Wahrscheinlichkeit, dass der Investor im eigenen Land bleibt (sonst sucht er weltweit). */
  homeStay?: number;
  /** Kurzbeschreibung für Nachrichten/Wiki (verfremdet). */
  label: string;
}

export const INVESTORS: InvestorDef[] = [
  { id: 'nasl75', year: 1975, to: 1984, country: 'USA', clubs: ['w_ct_usa_nyc'], mult: 2.2, homeStay: 0.9, label: 'Ein Medienkonzern finanziert Weltstars in der nordamerikanischen Profiliga' },
  { id: 'ita86', year: 1986, to: 2016, country: 'Italien', clubs: ['ita-mailand-rot-schwarz'], mult: 1.6, label: 'Ein Medienunternehmer übernimmt einen Mailänder Traditionsverein' },
  { id: 'jpn93', year: 1993, to: 1999, country: 'Japan', clubs: ['w_ct_jpn_ver', 'w_ct_jpn_kas'], mult: 1.8, homeStay: 0.85, label: 'Japans neue Profiliga lockt mit Konzerngeld Weltstars am Karriereende' },
  { id: 'eng03', year: 2003, to: 2021, country: 'England', clubs: ['eng-london-west'], mult: 2.0, label: 'Ein Rohstoff-Milliardär kauft einen Londoner Verein' },
  { id: 'eng08', year: 2008, country: 'England', clubs: ['eng-manchester-blau'], mult: 2.5, label: 'Eine Investorengruppe vom Golf übernimmt einen Verein aus Manchester' },
  { id: 'fra11', year: 2011, country: 'Frankreich', clubs: ['fra-paris'], mult: 2.5, label: 'Ein Staatsfonds vom Golf übernimmt den Hauptstadtverein in Paris' },
  { id: 'chn15', year: 2015, to: 2020, country: 'China', clubs: ['w_ct_chn_gua', 'w_ct_chn_sip', 'w_ct_chn_jsu', 'w_ct_chn_heb', 'w_ct_chn_tjt'], mult: 2.0, league: { econ: 1.1, rep: 14 }, homeStay: 0.7, label: 'Chinas Konzerne pumpen Milliarden in die heimische Liga' },
  { id: 'eng21', year: 2021, country: 'England', clubs: ['eng-newcastle'], mult: 2.0, label: 'Ein Staatsfonds übernimmt einen Traditionsverein aus dem Nordosten Englands' },
  { id: 'ksa23', year: 2023, country: 'Saudi-Arabien', clubs: ['w_ct_ksa_hil', 'w_ct_ksa_nas', 'w_ct_ksa_itt', 'w_ct_ksa_ahl'], mult: 2.6, league: { econ: 1.3, rep: 18 }, homeStay: 0.75, label: 'Ein Staatsfonds übernimmt die vier größten Vereine Saudi-Arabiens' },
];

/**
 * Was eine Übersee-Liga im Transferfenster sucht (Alter/Anzahl je Jahr bei Kaufkraft 1): NASL,
 * Japan 1993–98, MLS und Saudi-Arabien kaufen Stars am Karriereende, China 2016/17 auch im besten
 * Alter. `n` = erwartete Zugänge über Stärke 80 je Sommer und Kaufkraftpunkt über 0,6.
 */
export const OVERSEAS_MARKET: Record<string, { age: [number, number]; n: number }> = {
  USA: { age: [29, 35], n: 1.5 },
  Japan: { age: [28, 34], n: 1.2 },
  China: { age: [24, 31], n: 1.6 },
  'Saudi-Arabien': { age: [26, 34], n: 2.4 },
  Brasilien: { age: [28, 33], n: 0.6 },
  Argentinien: { age: [29, 33], n: 0.3 },
  Mexiko: { age: [27, 33], n: 0.6 },
};
