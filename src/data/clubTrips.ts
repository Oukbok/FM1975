// =============================================================================
// SOMMERTOURNEE UND WEIHNACHTSFEIER – Stammdaten je Epoche (Wunsch Pascal 8.12.2026, Punkt 8 der
// Konkurrenz-Liste „wie in alten Managern“). Spielablauf: game/clubTrips.ts, Planung im Kalender
// (views/office/calendar/plans/TourPane.tsx + XmasPane.tsx), Wirkung game/calendarPlanFinish.ts.
//
// Hintergrund (allgemein bekannte Fußballgeschichte, nicht einzeln online nachgeprüft):
//  [T1] 1970er: Sommerreisen der Spitzenvereine nach Nordamerika (Profiliga mit Stars aus
//       Europa bis 1984), nach Skandinavien und zu Einladungsturnieren an der spanischen Küste
//       (Sommer-Trophäen seit den 1940er/50er Jahren, im Spiel neutral „Einladungsturnier“).
//  [T2] Ab 1978 Einladungsturniere in Japan, in den 1980ern Reisen nach Fernost (Hongkong,
//       Indonesien, Malaysia) – lange Flüge, Hitze, hohe Antrittsgelder.
//  [T3] Kleinere Vereine: Sportwochen und Jubiläumsspiele bei Amateurvereinen der Region,
//       Antrittsgeld je Spiel, oft schlechte Plätze („Holperplatz“).
//  [T4] Nach der WM 1994 USA-Reisen, ab etwa 2010 große Asien- und Amerika-Touren der
//       Topklubs zur Vermarktung; Asienreise eines deutschen Spitzenklubs 2017: 12 Tage,
//       ≈ 10 Mio. € Erlös, Kritik aus dem eigenen Verein („grenzwertig“) – siehe [C6] in
//       data/campDestinations.ts. Turniere am Golf ab etwa 2008, ab 2015 Kritik von Fans.
//  [T5] Weihnachtsfeiern: früher Vereinsheim/Gasthaus mit Familien, später Restaurant mit
//       Programm, heute Eventlocation; Ausrutscher landen früher in der Lokalzeitung, später
//       in der Boulevardpresse, ab etwa 2008 als Handyvideo, ab etwa 2014 in sozialen Medien.
//       Feiern mit den Fans (Weihnachtssingen im Stadion) gibt es seit den 2000ern.
//
// Geld: Antrittsgelder als Anteil am Umsatz des Vereins (passt in jeder Epoche und Liga),
// Kosten der Weihnachtsfeier in 1975-Basis (× economyScale beim Planen).
// =============================================================================

export type TripOpp = 'amateur' | 'mixed' | 'top';

export interface TourDef {
  id: string;
  /** Name je Jahr (Epoche). */
  name: (year: number) => string;
  /** Wohin, kurz (Pick-Zeile). */
  where: (year: number) => string;
  from: number;
  to?: number;
  days: number;
  games: number;
  opp: TripOpp;
  /** Antrittsgeld als Anteil am Umsatz der Vorsaison (vor Zugkraft-Faktor). */
  share: number;
  /** Mindest-Ruf des Vereins, sonst lädt niemand ein. */
  minRep: number;
  /** Verletzungsgefahr je Spiel (1 = normales Testspiel). */
  inj: number;
  /** Hitze 0–1 (Frische, Zwischenfall „Hitze“). */
  heat: number;
  /** Lange Reise / Zeitverschiebung 0–1 (Frische, Familienmenschen). */
  jet: number;
  /** Markenwirkung (regional, national, international). */
  brand: [number, number, number];
  /** Fan-Stimmung daheim (positiv: nah bei den Fans; negativ: Kommerzreise in der Kritik). */
  fans: (year: number) => number;
  /** Foto (assets/camp/<key>.webp) oder 'stadium' = kleines Stadion der Epoche. */
  photo: string;
  /** Länder (Kürzel wie `homeCountry`), aus denen die Reise keine Auslandsreise wäre. */
  notFrom?: string[];
}

const NORDIC = ['swe', 'nor', 'den', 'fin', 'isl', 'fro'];

export const TOURS: TourDef[] = [
  {
    id: 'provinz', from: 1975, days: 6, games: 4, opp: 'amateur', share: 0.004, minRep: 0, inj: 1.4, heat: 0, jet: 0,
    name: (y) => (y < 1990 ? 'Provinztour' : y < 2005 ? 'Tour durch die Region' : 'Fan-Tour durch die Region'),
    where: (y) => (y < 1990 ? 'Sportwochen und Jubiläen bei Amateurvereinen' : y < 2005 ? 'Testspiele bei Amateurvereinen der Region' : 'Testspiele bei Partnervereinen, Autogrammstunden'),
    brand: [3, 0, 0], fans: () => 3, photo: 'stadium',
  },
  {
    id: 'nachbarland', from: 1975, days: 5, games: 2, opp: 'mixed', share: 0.007, minRep: 52, inj: 1, heat: 0.1, jet: 0.05,
    name: () => 'Turnier im Nachbarland',
    where: () => 'Vierer-Turnier mit Erst- und Zweitligisten aus dem Nachbarland',
    brand: [0, 1, 1], fans: () => 0, photo: 'salzburgerland',
  },
  {
    id: 'skandinavien', from: 1975, to: 1999, days: 8, games: 3, opp: 'mixed', share: 0.01, minRep: 58, inj: 1, heat: 0, jet: 0.15,
    name: () => 'Nordlandreise',
    where: () => 'Drei Spiele in Skandinavien, lange Abende, kühle Plätze',
    brand: [0, 1, 2], fans: () => 0, photo: 'norderney', notFrom: NORDIC,
  },
  {
    id: 'kuestenturnier', from: 1975, days: 4, games: 2, opp: 'top', share: 0.014, minRep: 68, inj: 1.25, heat: 0.6, jet: 0.2,
    name: (y) => (y < 2000 ? 'Einladungsturnier an der Küste' : 'Sommer-Trophäe im Süden'),
    where: () => 'Halbfinale und Finale gegen Spitzenvereine, Pokal für den Sieger',
    brand: [0, 2, 3], fans: () => 1, photo: 'spanien',
  },
  {
    id: 'amerika70', from: 1975, to: 1984, days: 12, games: 4, opp: 'mixed', share: 0.035, minRep: 74, inj: 1.1, heat: 0.5, jet: 0.7,
    name: () => 'Amerika-Reise',
    where: () => 'Vier Spiele gegen Profiklubs in Nordamerika, Stars aus Europa in den Gegnern',
    brand: [0, 1, 5], fans: () => -1, photo: 'usatour', notFrom: ['usa', 'can'],
  },
  {
    id: 'fernost', from: 1978, to: 1994, days: 11, games: 3, opp: 'mixed', share: 0.03, minRep: 72, inj: 1.15, heat: 0.8, jet: 0.85,
    name: () => 'Fernost-Reise',
    where: () => 'Einladungsturnier in Japan und Spiele in Südostasien',
    brand: [0, 1, 5], fans: () => -1, photo: 'asien', notFrom: ['jpn', 'kor', 'chn', 'idn', 'mas', 'hkg', 'tha', 'sin'],
  },
  {
    id: 'usa', from: 1994, days: 10, games: 3, opp: 'top', share: 0.012, minRep: 72, inj: 1.15, heat: 0.6, jet: 0.7,
    name: (y) => (y < 2010 ? 'USA-Tour' : 'Amerika-Tour'),
    where: (y) => (y < 2010 ? 'Drei Spiele in amerikanischen Football-Stadien' : 'Großer Sommer-Cup in den USA, volle Arenen, Sponsorentermine'),
    brand: [0, 1, 6], fans: (y) => (y < 2010 ? -1 : -3), photo: 'usatour', notFrom: ['usa', 'can'],
  },
  {
    id: 'asien', from: 1995, days: 10, games: 3, opp: 'mixed', share: 0.015, minRep: 75, inj: 1.15, heat: 0.9, jet: 0.9,
    name: (y) => (y < 2010 ? 'Asienreise' : 'Asien-Tour'),
    where: (y) => (y < 2010 ? 'Spiele in Japan, China und Südostasien' : 'Spiele in China, Japan und Singapur, Fanfeste, Termine der Sponsoren'),
    brand: [0, 0, 8], fans: (y) => (y < 2010 ? -1 : -4), photo: 'asien', notFrom: ['jpn', 'kor', 'chn', 'idn', 'mas', 'hkg', 'tha', 'sin'],
  },
  {
    id: 'golf', from: 2008, days: 5, games: 2, opp: 'top', share: 0.013, minRep: 70, inj: 1.1, heat: 1, jet: 0.4,
    name: () => 'Turnier am Golf',
    where: () => 'Gipfelpokal-Turnier in einer neuen Arena am Persischen Golf',
    brand: [0, 0, 4], fans: (y) => (y < 2015 ? -1 : -5), photo: 'katar', notFrom: ['qat', 'uae', 'ksa', 'bhr', 'kuw', 'oma'],
  },
];

export type XmasGuest = 'family' | 'sponsors';

export interface XmasDef {
  id: string;
  label: string;
  text: string;
  /** Kosten in 1975-Basis. */
  costBase: number;
  /** Teamstimmung und Zusammenhalt. */
  mood: number;
  coh: number;
  /** Grundgefahr eines Ausrutschers (0–1). */
  risk: number;
  /** Fan-Stimmung und Erlös (Anteil am Umsatz) bei der Feier mit den Fans. */
  fans?: number;
  gate?: number;
  /** Familien sind immer dabei. */
  family?: boolean;
}

/** Orte der Weihnachtsfeier je Epoche; die Feier mit den Fans gibt es in jeder Epoche. */
export function xmasDefs(year: number): XmasDef[] {
  const fans: XmasDef = year < 1990
    ? { id: 'fans', label: 'Mit den Fanclubs im Festzelt', text: 'Spieler schenken Glühwein aus, Fanclubs bringen Kuchen', costBase: 3500, mood: 2, coh: 3, risk: 0.04, fans: 5, gate: 0.0015 }
    : year < 2003
      ? { id: 'fans', label: 'Fan-Weihnachtsfeier in der Halle', text: 'Bühne, Verlosung, Autogramme bis Mitternacht', costBase: 6000, mood: 2, coh: 3, risk: 0.04, fans: 5, gate: 0.0012 }
      : { id: 'fans', label: 'Weihnachtssingen im Stadion', text: 'Mannschaft und Fans singen gemeinsam, Kerzen auf den Rängen', costBase: 9000, mood: 3, coh: 3, risk: 0.03, fans: 7, gate: 0.0008 };
  if (year < 1990) return [
    { id: 'vereinsheim', label: 'Im Vereinsheim mit Familien', text: 'Gänsebraten, Nikolaus für die Kinder, früh zu Hause', costBase: 2000, mood: 4, coh: 5, risk: 0.03, family: true },
    { id: 'gasthaus', label: 'Festessen im Gasthaus mit Kegelbahn', text: 'Kegeln, Skat, die Neuen halten eine Rede', costBase: 5000, mood: 6, coh: 7, risk: 0.09 },
    { id: 'nacht', label: 'Feier im Nachtlokal', text: 'Tanz bis in den Morgen – die Mannschaft liebt es', costBase: 9000, mood: 8, coh: 8, risk: 0.22 },
    fans,
  ];
  if (year < 2005) return [
    { id: 'vereinsheim', label: 'Familienfeier im Vereinsheim', text: 'Buffet, Bescherung für die Kinder, ruhig und herzlich', costBase: 3000, mood: 4, coh: 5, risk: 0.03, family: true },
    { id: 'restaurant', label: 'Festessen mit Kabarett', text: 'Gutes Essen, ein Kabarettist nimmt die Mannschaft aufs Korn', costBase: 8000, mood: 6, coh: 7, risk: 0.08 },
    { id: 'disko', label: 'Party in der Diskothek', text: 'Eigener Bereich, offene Bar – die Presse ist nicht weit', costBase: 12000, mood: 8, coh: 8, risk: 0.22 },
    fans,
  ];
  return [
    { id: 'loge', label: 'Familienfeier in der Stadionloge', text: 'Kinderprogramm, Weihnachtsmann, Fotos mit der Familie', costBase: 5000, mood: 4, coh: 5, risk: 0.03, family: true },
    { id: 'show', label: 'Eventlocation mit Showprogramm', text: 'Dinner, Show, Spiele in Teams – gut für den Zusammenhalt', costBase: 14000, mood: 6, coh: 8, risk: 0.07 },
    { id: 'club', label: 'Party mit DJ im Club', text: 'Abgetrennter Bereich, Handys sind trotzdem überall', costBase: 18000, mood: 8, coh: 8, risk: 0.2 },
    fans,
  ];
}

/** Was nach einem Ausrutscher in der Zeitung steht (je Epoche). `n` = Nachname. */
export function scandalText(year: number, n: string, trip: boolean): { head: string; body: string; source: string } {
  const where = trip ? 'auf der Reise' : 'nach der Weihnachtsfeier';
  if (year < 1990) return { head: `${n} randaliert ${where}`, body: `${n} ist ${where} in einer Kneipe mit Gästen aneinandergeraten. Die Lokalzeitung berichtet, der Wirt verlangt Schadenersatz.`, source: 'Lokalzeitung' };
  if (year < 2008) return { head: `Fotos von ${n} um fünf Uhr früh`, body: `Die Boulevardzeitung druckt Fotos von ${n}, der ${where} bis in den Morgen in der Diskothek war – mit Zigarette und Glas in der Hand.`, source: 'Boulevardzeitung' };
  if (year < 2014) return { head: `Handyvideo zeigt ${n}`, body: `Ein Handyvideo macht die Runde: ${n} tanzt ${where} betrunken auf dem Tisch. Die Sportseiten haben ihr Thema.`, source: 'Handyvideo' };
  return { head: `${n} postet Videos ${where}`, body: `${n} hat nachts Videos ${where} in den sozialen Medien geteilt – mit peinlichen Szenen der Mitspieler. Die Clips gehen durchs Netz.`, source: 'soziale Medien' };
}
