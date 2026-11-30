// =============================================================================
// ARBEITSERLAUBNIS FÜR AUSLÄNDISCHE SPIELER (Wunsch Pascal: „Setze die Regel korrekt um“)
// -----------------------------------------------------------------------------
// Reine Rechnung ohne Spielstand: aus den Fakten eines Spielers (Länderspiele im
// Bezugszeitraum, Weltranglistenplatz, abgebender Verein, Marktwert/Gehalt gegen die
// eigene 1. Liga) die Entscheidung nach dem Verfahren der Epoche. Die Fakten sammelt
// game/workPermitFacts.ts; Quellen und Vereinfachungen: docs/research/registration-abroad.md.
//
//  uk78  1978–1998 (England, Schottland ab 1963): Department of Employment nach Rücksprache
//        mit FA/PFA – nur „players of established international reputation“ mit „distinctive
//        contribution“ (Hansard 27.3.1979). Im Spiel: Stammspieler der Nationalelf (≥ 50 % der
//        Pflichtländerspiele der letzten zwei Jahre) oder ≥ 25 Länderspiele mit Einsatz in den
//        letzten zwei Jahren; Ausnahme: Spitzentransfer (Marktwert im obersten Zehntel) mit Einsatz.
//  uk99  1999/2000–2014/15 (Schottland bis 2020/21): ≥ 75 % der Pflichtländerspiele in den zwei
//        Jahren vor dem Antrag, Land im Schnitt der zwei Jahre unter den Top 70 der FIFA-Liste;
//        sonst Prüfung durch ein Panel („highest calibre“) – im Spiel nach den Punkten, die die
//        FA 2015 dafür festgeschrieben hat (Ablöse/Gehalt im oberen Viertel/über dem Median der
//        Liga 3/2, Stammspieler einer Spitzenliga 1, Europapokal-Gruppenphase 1; ab 4 Punkten).
//  fa15  2015/16–2020/21: Prozentsatz je Ranggruppe (Top 10: 30 %, 11–20: 45 %, 21–30: 60 %,
//        31–50: 75 %), unter 21 Jahren Bezugszeitraum 12 Monate; sonst Exceptions Panel wie oben.
//  gbe21 ab 2021/22 (Brexit, auch EU-Bürger): FA-Punktesystem Tabellen 1–6 (Länderspiele,
//        Ligaminuten, Europapokal-Minuten, Abschlussplatz, Europapokal-Fortschritt, Ligaband);
//        Auto-Pass über die Länderspiele, ≥ 15 Punkte Erlaubnis, 10–14 Exceptions Panel nur noch im
//        Sommerfenster 2021 („will not be available after the summer 2021 transfer window“, FA-Kriterien
//        Sommer 2021, Abs. 24/45), danach ohne Ausnahme; ab 2023/24 ESC-Plätze (Elite Significant
//        Contribution) für Spieler unter 15 Punkten. Tabellen 1–6 geprüft gegen die FA-Fassung 2021/22.
//  sfa21 Schottland ab 2021/22: gleiche Tabellen, Auto-Pass 30/30/60/70 %, Panel für alle
//        unter 15 Punkten (die SFA behielt ihr Ermessens-Panel).
//  wageNL/wageBE  Niederlande/Belgien: Mindestgehalt für Spieler ohne EU-Pass (NL 150 % des
//        Durchschnittsgehalts der Eredivisie, 19/20 Jahre die Hälfte davon; BE Näherung).
//
// Weltrangliste im Spiel = 71 Nationen (kleinere Länder fehlen). Die FIFA-Grenzen gelten
// deshalb umgerechnet: Platz 10/20/29/44/54 im Spiel ≈ Platz 10/20/30/50/70 der FIFA-Liste.
// =============================================================================

export type PermitRule = 'uk78' | 'uk99' | 'fa15' | 'gbe21' | 'sfa21' | 'wageNL' | 'wageBE';

/** Grenzen der Weltrangliste im Spiel, die den FIFA-Plätzen 10/20/30/50/70 entsprechen. */
export const RANK_EQ = { 10: 10, 20: 20, 30: 29, 50: 44, 70: 54 } as const;
/** FIFA-Platz (gerundet), dem ein Platz der Weltrangliste im Spiel etwa entspricht. */
export function fifaEquivalent(r: number): number {
  if (r <= 28) return Math.round(r);
  if (r <= 44) return Math.round(28 + (r - 28) * 1.375);
  return Math.round(50 + (r - 44) * 2);
}

export interface PermitFacts {
  /** Nationalmannschaft des Spielers im Jahr (Kürzel); null = keine im Spiel. */
  nat: string | null;
  /** Ø Platz der Weltrangliste der letzten zwei Jahre; null = nicht gelistet. */
  rank: number | null;
  /** Pflichtländerspiele der Nation im Bezugszeitraum und davon mit dem Spieler. */
  comp: number;
  apps: number;
  /** Bezugszeitraum in Monaten (24, unter 21 Jahren ab 2015 12). */
  months: number;
  /** Länderspiele teilweise geschätzt (Aufzeichnung kürzer als der Bezugszeitraum). */
  est: boolean;
  /** Länderspiele gesamt (soweit bekannt). */
  caps: number;
  age: number;
  /** Abgebender bzw. letzter Verein (Name, '' = vereinslos). */
  club: string;
  /** Ligaband 1–6 (FA-Liste) des Vereins; null = vereinslos. */
  band: number | null;
  /** Anteil der Ligaminuten 0..1 (geschätzt aus dem Platz im Kader). */
  minutes: number;
  /** Europapokal des Vereins: 0 keiner, 1 Landesmeister/Champions League, 2 UEFA-Pokal/Europa League, 3 dritter Wettbewerb. */
  cc: 0 | 1 | 2 | 3;
  /** Weitester Fortschritt: 5 Gruppe/Ligaphase, 6 Sechzehntelfinale, 7 Achtel-, 8 Viertel-, 9 Halbfinale, 10 Finale; 0 = nur Qualifikation/keiner. */
  ccStage: number;
  /** Abschluss der letzten Saison. */
  finish: 'title' | 'cc1g' | 'cc1q' | 'cc2g' | 'cc2q' | 'mid' | 'rel' | 'promo' | null;
  /** Anteil der Spieler der eigenen 1. Liga mit kleinerem Marktwert bzw. Gehalt (0..1). */
  feePct: number;
  wagePct: number;
  /** Gehalt (Marktgehalt) gegen den Schnitt der eigenen 1. Liga. */
  wageRatio: number;
  /** ESC-Plätze des kaufenden Vereins: belegt / höchstens (ab 2023). */
  escUsed: number;
  escMax: number;
}

export type PermitRoute = 'free' | 'held' | 'auto' | 'points' | 'panel' | 'esc' | 'none';
export interface PermitResult {
  /** Braucht der Spieler überhaupt eine Erlaubnis? */
  needed: boolean;
  ok: boolean;
  route: PermitRoute;
  /** Kurzfassung für Listen/Verhandlung („12 von 16 Pflichtländerspielen, Platz 24 – Erlaubnis“). */
  short: string;
  /** Aufschlüsselung für den Tooltip. */
  lines: string[];
  points?: number;
  /** Sehr kurz für enge Zeilen („12/16 Pflichtspiele, Platz 24“, „17 Punkte“). */
  brief?: string;
}

const pct = (f: PermitFacts) => (f.comp > 0 ? f.apps / f.comp : 0);
const pctTxt = (f: PermitFacts) => `${Math.round(pct(f) * 100)} %`;
const intlTxt = (f: PermitFacts) => (f.comp > 0 ? `${f.est ? 'ca. ' : ''}${f.apps} von ${f.comp} Pflichtländerspielen` : 'keine Pflichtländerspiele im Bezugszeitraum');
const rankTxt = (f: PermitFacts) => (f.rank == null ? 'nicht in der Weltrangliste' : `Platz ${Math.round(f.rank)} der Weltrangliste`);
const verdict = (ok: boolean) => (ok ? 'Erlaubnis' : 'keine Erlaubnis');

/** Benötigter Anteil der Pflichtländerspiele je Ranggruppe (fa15); null = keine automatische Erlaubnis. */
export function fa15Need(rank: number | null): number | null {
  if (rank == null) return null;
  if (rank <= RANK_EQ[10]) return 0.3;
  if (rank <= RANK_EQ[20]) return 0.45;
  if (rank <= RANK_EQ[30]) return 0.6;
  if (rank <= RANK_EQ[50]) return 0.75;
  return null;
}

/** Panel-Punkte (FA 2015, Primary Review): Ablöse, Gehalt, Spitzenliga, Europapokal-Gruppenphase. */
export function panelPoints(f: PermitFacts): { pts: number; lines: string[] } {
  const lines: string[] = [];
  let pts = 0;
  const step = (label: string, v: number) => {
    const p = v > 0.75 ? 3 : v >= 0.5 ? 2 : 0;
    if (p) { pts += p; lines.push(`${label} ${v > 0.75 ? 'im oberen Viertel' : 'über dem Median'} der Liga: ${p}`); }
  };
  step('Ablöse (Marktwert)', f.feePct);
  step('Gehalt', f.wagePct);
  if (f.band != null && f.band <= 2 && f.minutes >= 0.3) { pts++; lines.push('Stammspieler einer Spitzenliga: 1'); }
  if (f.cc > 0 && f.ccStage >= 5 && f.minutes >= 0.3) { pts++; lines.push('Europapokal-Gruppenphase mit seinem Verein: 1'); }
  return { pts, lines };
}

// ----------------------------------------------------------------------------- Punktesystem ab 2021
type Cell = number | 'AP';
/** Tabelle 1: Zeilen 90/80/…/10/1 %, Spalten Ranggruppe 1–10, 11–20, 21–30, 31–50, 51+. */
const T1: Cell[][] = [
  ['AP', 'AP', 'AP', 'AP', 2], ['AP', 'AP', 'AP', 'AP', 1], ['AP', 'AP', 'AP', 'AP', 0], ['AP', 'AP', 'AP', 10, 0], ['AP', 'AP', 10, 8, 0],
  ['AP', 'AP', 9, 7, 0], ['AP', 10, 8, 6, 0], [10, 9, 7, 0, 0], [9, 8, 0, 0, 0], [8, 7, 0, 0, 0],
];
/** Tabelle 2: Ligaminuten 90…30 % × Band 1–6. */
const T2 = [[12, 10, 8, 6, 4, 2], [11, 9, 7, 5, 3, 1], [10, 8, 6, 4, 2, 0], [9, 7, 5, 3, 1, 0], [8, 6, 4, 2, 0, 0], [7, 5, 3, 1, 0, 0], [6, 4, 2, 0, 0, 0]];
/** Tabelle 3: Europapokal-Minuten 90…30 % × Wettbewerb 1–3. */
const T3 = [[10, 5, 2], [9, 4, 1], [8, 3, 0], [7, 2, 0], [6, 1, 0], [5, 0, 0], [4, 0, 0]];
/** Tabelle 4: Abschluss × Band. */
const T4: Record<string, number[]> = {
  title: [6, 5, 4, 3, 2, 1], cc1g: [5, 4, 3, 2, 1, 0], cc1q: [4, 3, 2, 1, 0, 0], cc2g: [3, 2, 1, 0, 0, 0],
  cc2q: [2, 1, 0, 0, 0, 0], mid: [1, 0, 0, 0, 0, 0], rel: [0, 0, 0, 0, 0, 0], promo: [0, 1, 1, 1, 1, 1],
};
/** Tabelle 5: Fortschritt (Finale … Gruppe) × Wettbewerb. */
const T5: Record<number, number[]> = { 10: [10, 7, 2], 9: [9, 6, 1], 8: [8, 5, 0], 7: [7, 4, 0], 6: [6, 3, 0], 5: [5, 2, 0] };
/** Tabelle 6: Ligaband des Vereins. */
const T6 = [12, 10, 8, 6, 4, 2];
const FINISH_TXT: Record<string, string> = { title: 'Meister', cc1g: 'Meisterliga-Platz', cc1q: 'Meisterliga-Qualifikation', cc2g: 'Kontinental-Liga-Platz', cc2q: 'Kontinental-Liga-Qualifikation', mid: 'Mittelfeld', rel: 'Abstieg', promo: 'Aufstieg' };
const STAGE_TXT: Record<number, string> = { 10: 'Finale', 9: 'Halbfinale', 8: 'Viertelfinale', 7: 'Achtelfinale', 6: 'Sechzehntelfinale', 5: 'Gruppenphase' };

const rowOf = (share: number, rows: number[]) => rows.findIndex((x) => share >= x);
const bandCol = (rank: number | null) => (rank == null ? 4 : rank <= RANK_EQ[10] ? 0 : rank <= RANK_EQ[20] ? 1 : rank <= RANK_EQ[30] ? 2 : rank <= RANK_EQ[50] ? 3 : 4);

export interface GbePoints { auto: boolean; pts: number; lines: string[] }
/** Punkte nach den FA-Tabellen 1–6 (2020/21-Fassung); `scot` = Auto-Pass der SFA (30/30/60/70 %). */
export function gbePoints(f: PermitFacts, scot = false): GbePoints {
  const lines: string[] = [];
  const share = pct(f);
  const col = bandCol(f.rank);
  let auto = false;
  let pts = 0;
  if (f.apps > 0) {
    if (scot) auto = col < 4 && share >= [0.3, 0.3, 0.6, 0.7][col];
    const r = rowOf(share, [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1, 0.0001]);
    const c = r >= 0 ? T1[r][col] : 0;
    if (!scot && c === 'AP') auto = true;
    const p = c === 'AP' ? 0 : c;
    if (p) pts += p;
    lines.push(`Länderspiele: ${intlTxt(f)} (${pctTxt(f)}), ${rankTxt(f)} – ${auto ? 'automatisch' : `${p} Punkte`}`);
  } else lines.push(`Länderspiele: ${intlTxt(f)} – 0 Punkte`);
  if (f.band != null) {
    const r = rowOf(f.minutes, [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3]);
    const p2 = r >= 0 ? T2[r][f.band - 1] : 0;
    pts += p2;
    lines.push(`Ligaminuten bei ${f.club}: ca. ${Math.round(f.minutes * 100)} % (Band ${f.band}) – ${p2}`);
    if (f.cc) {
      const r3 = rowOf(f.minutes, [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3]);
      const p3 = r3 >= 0 ? T3[r3][f.cc - 1] : 0;
      pts += p3;
      lines.push(`Europapokal-Minuten (Wettbewerb ${f.cc}) – ${p3}`);
    }
    const p4 = f.finish ? T4[f.finish][f.band - 1] : 0;
    pts += p4;
    if (f.finish) lines.push(`Abschluss des Vereins (${FINISH_TXT[f.finish]}) – ${p4}`);
    const p5 = f.cc && T5[f.ccStage] ? T5[f.ccStage][f.cc - 1] : 0;
    pts += p5;
    if (f.cc && f.ccStage >= 5) lines.push(`Europapokal bis ${STAGE_TXT[f.ccStage]} – ${p5}`);
    pts += T6[f.band - 1];
    lines.push(`Ligaqualität Band ${f.band} – ${T6[f.band - 1]}`);
  } else lines.push('Vereinslos: keine Vereinspunkte');
  return { auto, pts, lines };
}

/** Erfüllt der Spieler die Mindestbedingungen eines ESC-Platzes (FA, ab 14.6.2023)? */
export function escEligible(f: PermitFacts): boolean {
  if (f.apps >= 5 || (f.apps >= 1 && f.rank != null && f.rank <= RANK_EQ[50])) return true;
  if (f.cc > 0 && f.minutes >= 0.06) return true;
  return f.band != null && f.band <= 5 && f.minutes >= 0.15;
}

/** Entscheidung nach dem Verfahren der Epoche (nur für Spieler, die eine Erlaubnis brauchen). */
export function decidePermit(rule: PermitRule, f: PermitFacts, year: number): PermitResult {
  const intlBrief = f.comp ? `${f.apps} von ${f.comp}` : 'keine Länderspiele';
  const brief = (route: PermitRoute, points?: number) => rule === 'wageNL' || rule === 'wageBE' ? 'Mindestgehalt'
    : route === 'esc' ? `ESC-Platz, ${points} Punkte` : route === 'panel' ? (points != null ? `Panel, ${points} Punkte` : 'Ausnahme')
    : (rule === 'gbe21' || rule === 'sfa21') && route !== 'auto' ? `${points} Punkte`
    : `${intlBrief}${f.rank != null && rule !== 'uk78' ? `, Platz ${Math.round(f.rank)}` : ''}`;
  const res = (ok: boolean, route: PermitRoute, short: string, lines: string[], points?: number): PermitResult => ({ needed: true, ok, route, short, lines, points, brief: brief(route, points) });
  const base = [`Länderspiele (${f.months} Monate): ${intlTxt(f)}${f.comp ? ` (${pctTxt(f)})` : ''}`, `Land: ${rankTxt(f)}${f.rank != null ? ` (≈ FIFA-Platz ${fifaEquivalent(f.rank)})` : ''}`];
  if (f.est) base.push('Länderspiele teilweise geschätzt (noch keine zwei Jahre im Spiel aufgezeichnet).');
  switch (rule) {
    case 'uk78': {
      const regular = f.comp > 0 && pct(f) >= 0.5;
      const known = f.caps >= 25 && f.apps > 0;
      if (regular || known) return res(true, 'auto', `${regular ? `Nationalspieler: ${intlTxt(f)}` : `${f.caps} Länderspiele`} – Erlaubnis`, [...base, 'Etablierter Nationalspieler („established international reputation“).']);
      if (f.feePct >= 0.9 && f.apps > 0) return res(true, 'panel', 'Spitzenspieler mit Länderspielen – Erlaubnis', [...base, 'Ausnahme: Marktwert im obersten Zehntel der Liga, aktueller Nationalspieler.']);
      return res(false, 'none', `kein etablierter Nationalspieler (${f.apps ? intlTxt(f) : 'keine Länderspiele'}) – keine Erlaubnis`, [...base, 'Nötig: Stammspieler der Nationalelf (die Hälfte der Pflichtspiele) oder 25 Länderspiele.']);
    }
    case 'uk99':
    case 'fa15': {
      const need = rule === 'uk99' ? (f.rank != null && f.rank <= RANK_EQ[70] ? 0.75 : null) : fa15Need(f.rank);
      const needTxt = need == null ? (rule === 'uk99' ? 'Land nicht unter den Top 70' : 'Land nicht unter den Top 50') : `nötig ${Math.round(need * 100)} %`;
      if (need != null && f.comp > 0 && pct(f) >= need) return res(true, 'auto', `${intlTxt(f)}, ${rankTxt(f)} – Erlaubnis`, [...base, `Automatisch: ${needTxt} erreicht.`]);
      const pp = panelPoints(f);
      const lines = [...base, `Kriterium verfehlt (${needTxt}).`, `${rule === 'uk99' ? 'Prüfung durch das Panel' : 'Exceptions Panel'}: ${pp.pts} Punkte (ab 4 Erlaubnis)`, ...pp.lines.map((l) => `· ${l}`)];
      if (pp.pts >= 4) return res(true, 'panel', `Ausnahmeprüfung: ${pp.pts} Punkte – Erlaubnis`, lines, pp.pts);
      return res(false, 'none', `${f.comp ? `${intlTxt(f)} (${pctTxt(f)})` : 'keine Pflichtländerspiele'}, ${needTxt} – keine Erlaubnis`, lines, pp.pts);
    }
    case 'gbe21':
    case 'sfa21': {
      const scot = rule === 'sfa21';
      const gp = gbePoints(f, scot);
      const lines = [...gp.lines.map((l) => `· ${l}`), `Summe ${gp.pts} Punkte (15 = Erlaubnis${scot ? ', darunter Ermessens-Panel' : year <= 2021 ? ', 10–14 Exceptions Panel' : ', keine Ausnahmeprüfung mehr'})`];
      if (f.est) lines.push('Länderspiele teilweise geschätzt.');
      if (gp.auto) return res(true, 'auto', `${intlTxt(f)}, ${rankTxt(f)} – Erlaubnis`, ['Automatisch über die Länderspiele.', ...lines], gp.pts);
      if (gp.pts >= 15) return res(true, 'points', `Punkte ${gp.pts} – Erlaubnis`, lines, gp.pts);
      const panelOk = scot ? gp.pts >= 10 || (gp.pts >= 6 && f.feePct >= 0.75) : (gp.pts >= 12 && f.feePct >= 0.5) || (gp.pts >= 10 && f.feePct >= 0.75);
      // England: Exceptions Panel nur bis zum Sommerfenster 2021 (danach abgeschafft, ab 2023 ESC).
      if ((scot || (gp.pts >= 10 && year <= 2021)) && panelOk) return res(true, 'panel', `Punkte ${gp.pts} – Panel: Erlaubnis`, [...lines, 'Panel: besondere Umstände anerkannt (vereinfacht: Marktwert hoch genug).'], gp.pts);
      if (!scot && year >= 2023 && escEligible(f)) {
        if (f.escUsed < f.escMax) return res(true, 'esc', `Punkte ${gp.pts} – ESC-Platz (${f.escMax - f.escUsed} von ${f.escMax} frei) – Erlaubnis`, [...lines, `ESC-Platz (Elite Significant Contribution): ${f.escUsed} von ${f.escMax} belegt.`], gp.pts);
        lines.push(`Alle ${f.escMax} ESC-Plätze belegt.`);
      }
      return res(false, 'none', `Punkte ${gp.pts} – keine Erlaubnis`, lines, gp.pts);
    }
    case 'wageNL':
    case 'wageBE': {
      const nl = rule === 'wageNL';
      const need = nl ? (f.age >= 21 ? 1.5 : f.age >= 19 ? 0.75 : Infinity) : 0.35;
      const lines = [`Gehalt (Marktgehalt) ≈ ${Math.round(f.wageRatio * 100)} % des Ligaschnitts`, nl ? 'Mindestgehalt: 150 % des Durchschnitts der niederländischen 1. Liga (19/20 Jahre: die Hälfte)' : 'Mindestgehalt für Spieler ohne EU-Pass (Näherung: ein gutes Drittel des Ligaschnitts)'];
      const ok = f.wageRatio >= need;
      return res(ok, ok ? 'auto' : 'none', `${ok ? 'Gehalt über' : 'Gehalt unter'} dem Mindestgehalt – ${verdict(ok)}`, lines);
    }
  }
}

/** Regeltext der Arbeitserlaubnis für Fenster und Seiten. */
export function permitRuleText(rule: PermitRule | undefined): string {
  switch (rule) {
    case 'uk99': return 'Arbeitserlaubnis: mindestens 75 % der Pflichtländerspiele der letzten zwei Jahre, Land unter den Top 70 der Weltrangliste (im Spiel Platz 54); sonst Panel nach Ablöse, Gehalt und Klasse.';
    case 'fa15': return 'Arbeitserlaubnis (FA 2015): Anteil der Pflichtländerspiele je nach Weltranglistenplatz – Top 10: 30 %, bis 20: 45 %, bis 30: 60 %, bis 50: 75 % (unter 21 Jahren zwölf Monate); sonst Exceptions Panel (ab 4 Punkten).';
    case 'gbe21': return 'Arbeitserlaubnis nach Punkten (FA): Länderspiele, Ligaminuten, Europapokal, Abschlussplatz und Ligaband des abgebenden Vereins – 15 Punkte = Erlaubnis (10–14 Exceptions Panel nur bis Sommer 2021), ab 2023 bis zu vier ESC-Plätze für Spieler darunter.';
    case 'sfa21': return 'Arbeitserlaubnis nach Punkten (SFA): wie in England, Auto-Pass über die Länderspiele (30/30/60/70 %), unter 15 Punkten Ermessens-Panel.';
    case 'wageNL': return 'Arbeitserlaubnis für Spieler ohne EU-Pass: Gehalt mindestens 150 % des Durchschnittsgehalts der Liga (19/20 Jahre die Hälfte).';
    case 'wageBE': return 'Arbeitserlaubnis für Spieler ohne EU-Pass: Mindestgehalt (Näherung: ein gutes Drittel des Ligaschnitts).';
    default: return 'Arbeitserlaubnis nur für etablierte Nationalspieler: Stammspieler der Nationalelf (die Hälfte der Pflichtländerspiele der letzten zwei Jahre) oder 25 Länderspiele.';
  }
}
