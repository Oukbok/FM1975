// =============================================================================
// VERLETZUNGSKATALOG – echte Diagnosen mit Häufigkeit, Ausfallzeit, Rückfallquote
// und Behandlung je Epoche (Wunsch Pascal 12/2026: „realistisch, mit Quellen“).
//
// Quellen (Zahlen nicht geschätzt, wo nicht ausdrücklich vermerkt):
//  [E19] Ekstrand u. a., „Time before return to play for the most common injuries
//        in professional football: a 16-year follow-up of the UEFA Elite Club
//        Injury Study“, Br J Sports Med 2020;54:421–426 – 494 Vereinssaisons
//        2001–2017, 22 942 Verletzungen. Je Diagnose: Anzahl n, Median/Mittel der
//        Ausfalltage, Anteil Rückfälle in % (Spalten n/med/mean/re unten).
//  [E11] Ekstrand/Hägglund/Waldén, „Injury incidence and injury patterns in
//        professional football“, BJSM 2011;45:553 – 8,0 Verletzungen je 1000 h,
//        Spiel 27,5, Training 4,1; 2,0 Verletzungen je Spieler und Saison.
//  [E14] UEFA Elite Club Injury Study, Saisonbericht 2013/14 – Schweregrade
//        (1–3 Tage 17 %, 4–7 Tage 26 %, 8–28 Tage 38 %, über 28 Tage 18 %).
//  [E23] Ekstrand u. a., Hamstring-Verletzungen 2001/02–2021/22, BJSM 2023 –
//        Anteil an allen Verletzungen von 12 % auf 24 % gestiegen (+4 %/Jahr),
//        66 % im Spiel, 69 % der Rückfälle binnen zwei Monaten nach der Rückkehr.
//  [W16] Waldén u. a., Kreuzbandrisse im Profifußball 2001–2015, BJSM 2016;50:744 –
//        0,43 je Verein und Saison, im Spiel 20-mal häufiger als im Training,
//        Median 225 Tage bis zum Spiel, 98,6 % operiert, nach drei Jahren 87 %
//        noch aktiv, 65 % auf gleichem Niveau.
//  [L16] Larsson u. a., Knochenbrüche im Profifußball, BJSM 2016;50:759 –
//        0,27 je 1000 h, 1–2 je Verein und Saison, Median 30 Tage (1–278),
//        Ermüdungsbrüche Median 65 Tage, junge Spieler 11-fach gefährdet.
//  [E13] Ekstrand/van Dijk, Brüche des 5. Mittelfußknochens, BJSM 2013 –
//        0,5 % aller Verletzungen, 80 Tage operiert / 74 Tage Gips, 33 % erneute Brüche.
//  [G22] Achillessehnenrisse in den fünf großen Ligen 1999–2018 (132 Spieler):
//        Rückkehr nach Ø 5,1 Monaten, 22 % kehren nie zurück, 9 % reißen erneut.
//  [CC]  Cleveland Clinic, „Lessons from 50 years of ACL surgery“: 1970er Naht + Gips,
//        nach fünf Jahren 94 % instabil, Rückkehr in den Sport wurde abgeraten.
//  [ME]  Meniskus: offene (Total-)Entfernung war Standard bis zur Arthroskopie
//        (Jorgensen: 89 % Arthrose nach 14,5 Jahren, 46 % geben den Sport auf/reduzieren).
//  Gehirnerschütterung: Pause-Regel im Profifußball erst ab 2014 (Drei-Minuten-
//  Regel des Europaverbands), vorher spielten Betroffene meist weiter.
//
// Epochen-Werte vor 2001 gibt es nicht als Studie mit gleicher Methode: Dort
// stehen die Behandlungen der Zeit (Gips, offene Operation, Arthroskopie …) und
// daraus abgeleitete Ausfallzeiten – im Feld `est` als Schätzung markiert.
// =============================================================================
import type { InjuryType } from '../types';

export type BodyPart = 'kopf' | 'schulter' | 'rumpf' | 'ruecken' | 'leiste' | 'oberschenkel' | 'knie' | 'unterschenkel' | 'sprunggelenk' | 'fuss';

/** Eine Behandlung. Die erste Behandlung einer Epoche ist die Empfehlung des Arztes. */
export interface Treatment {
  id: string;
  name: string;
  /** Ein Satz für Nachricht/Profil: was gemacht wird. */
  text: string;
  /** Ausfalltage [Median, Mittel]; fehlt = Werte der Diagnose. */
  days?: [number, number];
  /** Anteil, mit dem die Karriere endet (ältere) bzw. bleibender Schaden (jüngere). */
  careerEnd?: number;
  /** Bleibender Verlust an Schnelligkeit/Antritt/Beweglichkeit [min, max] Punkte. */
  loss?: [number, number];
  /** Rückfallquote in % (fehlt = Wert der Diagnose). */
  re?: number;
  /** Werte geschätzt (keine Studie mit gleicher Methode für die Epoche). */
  est?: boolean;
}

export interface EraCare { from: number; opts: Treatment[] }

export interface InjuryDef {
  id: string;
  /** Diagnose, wie der Arzt sie nennt. */
  name: string;
  type: InjuryType;
  part: BodyPart;
  /** Anzahl in [E19] (bzw. umgerechnet aus der genannten Quelle) – Gewicht der Häufigkeit. */
  n: number;
  /** Ausfalltage [Median, Mittel] ab 2001 [E19]. */
  days: [number, number];
  /** Anteil Rückfälle in % [E19]. */
  re: number;
  /** Anteil im Spiel (Rest Training). Wo die Quelle nichts sagt: Schätzung nach Hergang. */
  match: number;
  /** Wodurch passiert es – ein kurzer Satz. */
  cause: string;
  /** Behandlung je Epoche (aufsteigend nach `from`); fehlt = `care` der Art. */
  eras?: EraCare[];
  /** Quelle der Zahlen (Kürzel oben). */
  src: string;
}

const T = (id: string, name: string, text: string, x: Partial<Treatment> = {}): Treatment => ({ id, name, text, ...x });

/** Übliche Behandlung je Art, wenn eine Diagnose keine eigene Epochen-Liste hat. */
export const DEFAULT_CARE: Record<InjuryType, Treatment> = {
  bruise: T('kuehlen', 'Kühlen und Schonen', 'Eis, Kompression, ein paar Tage Pause.'),
  muscle: T('reha', 'Muskel-Reha', 'Schonung, dann stufenweiser Aufbau bis zum Sprinttraining.'),
  ligament: T('reha', 'Bandage und Reha', 'Stabilisieren, Bandage, dann Koordinations- und Krafttraining.'),
  bone: T('gips', 'Ruhigstellen', 'Schiene oder Gips, bis der Knochen verheilt ist.'),
  concussion: T('ruhe', 'Ruhe', 'Reizarme Ruhe, dann stufenweise Belastung.'),
  fatigue: T('schonen', 'Belastung senken', 'Weniger Umfang, Physiotherapie, langsam wieder steigern.'),
  illness: T('bett', 'Bettruhe', 'Ruhe, Flüssigkeit, erst fieberfrei zurück ins Training.'),
};

export const INJURY_DEFS: InjuryDef[] = [
  // --- Prellungen [E19] -------------------------------------------------------
  { id: 'prell_ob', name: 'Oberschenkelprellung', type: 'bruise', part: 'oberschenkel', n: 651, days: [4, 6.4], re: 1.4, match: 0.85, cause: 'Knie des Gegners im Zweikampf („Pferdekuss“).', src: 'E19' },
  { id: 'prell_fuss', name: 'Fußprellung', type: 'bruise', part: 'fuss', n: 537, days: [4, 6.8], re: 4.1, match: 0.75, cause: 'Tritt auf den Fuß oder Schuss gegen den Gegner.', src: 'E19' },
  { id: 'prell_knie', name: 'Knieprellung', type: 'bruise', part: 'knie', n: 465, days: [4, 6.1], re: 2.8, match: 0.75, cause: 'Zusammenprall Knie an Knie.', src: 'E19' },
  { id: 'prell_sg', name: 'Sprunggelenksprellung', type: 'bruise', part: 'sprunggelenk', n: 385, days: [4, 5.9], re: 2.6, match: 0.75, cause: 'Tritt gegen den Knöchel.', src: 'E19' },
  { id: 'prell_wade', name: 'Wadenprellung', type: 'bruise', part: 'unterschenkel', n: 314, days: [4, 6.2], re: 1.3, match: 0.8, cause: 'Tritt von hinten in die Wade.', src: 'E19' },
  { id: 'prell_schien', name: 'Schienbeinprellung', type: 'bruise', part: 'unterschenkel', n: 200, days: [4, 6.1], re: 2.0, match: 0.8, cause: 'Tritt gegen das Schienbein.', src: 'E19' },
  // --- Muskeln [E19, E23] -------------------------------------------------------
  { id: 'ham_f', name: 'Muskelverhärtung hinterer Oberschenkel', type: 'muscle', part: 'oberschenkel', n: 709, days: [5, 5.9], re: 16.1, match: 0.6, cause: 'Sprint bei müder Muskulatur.', src: 'E19' },
  { id: 'ham', name: 'Muskelfaserriss hinterer Oberschenkel', type: 'muscle', part: 'oberschenkel', n: 2379, days: [13, 18.0], re: 17.5, match: 0.66, cause: 'Antritt oder Sprint mit voller Geschwindigkeit – die häufigste Verletzung im Profifußball.', src: 'E19, E23' },
  { id: 'quad_f', name: 'Muskelverhärtung vorderer Oberschenkel', type: 'muscle', part: 'oberschenkel', n: 218, days: [4, 4.9], re: 13.8, match: 0.5, cause: 'Viele Schüsse und Antritte.', src: 'E19' },
  { id: 'quad', name: 'Muskelfaserriss vorderer Oberschenkel', type: 'muscle', part: 'oberschenkel', n: 914, days: [13, 19.5], re: 15.6, match: 0.5, cause: 'Schuss mit voller Wucht oder abruptes Abstoppen.', src: 'E19' },
  { id: 'wade_f', name: 'Muskelverhärtung Wade', type: 'muscle', part: 'unterschenkel', n: 215, days: [4, 5.6], re: 15.3, match: 0.45, cause: 'Hohe Laufumfänge, oft bei älteren Spielern.', src: 'E19' },
  { id: 'wade', name: 'Muskelfaserriss Wade', type: 'muscle', part: 'unterschenkel', n: 818, days: [13, 17.4], re: 14.4, match: 0.45, cause: 'Antritt aus dem Stand.', src: 'E19' },
  { id: 'add', name: 'Adduktorenzerrung', type: 'muscle', part: 'leiste', n: 1754, days: [8, 13.5], re: 17.7, match: 0.45, cause: 'Spreizschritt, Grätsche, lange Pässe.', src: 'E19' },
  { id: 'hueft', name: 'Hüftbeugerzerrung', type: 'muscle', part: 'leiste', n: 264, days: [8, 13.8], re: 13.3, match: 0.45, cause: 'Weite Schüsse und Antritte.', src: 'E19' },
  { id: 'leiste_seh', name: 'Sehnenreizung in der Leiste', type: 'fatigue', part: 'leiste', n: 216, days: [7, 13.4], re: 6.9, match: 0.4, cause: 'Überlastung durch viele Richtungswechsel.', src: 'E19' },
  { id: 'leiste', name: 'Leistenschmerzen', type: 'fatigue', part: 'leiste', n: 256, days: [5, 13.5], re: 32.4, match: 0.4, cause: 'Dauerbelastung – kommt oft wieder.', src: 'E19',
    eras: [
      { from: 1975, opts: [T('konservativ', 'Physiotherapie', 'Schonung, Massage, Kräftigung der Bauch- und Leistenmuskulatur.')] },
      { from: 1990, opts: [
        T('konservativ', 'Physiotherapie', 'Schonung und Kräftigung – meist ausreichend, aber Rückfälle sind häufig.'),
        T('op', 'Operation „weiche Leiste“', 'Die Bauchwand wird verstärkt; länger raus, dafür selten Rückfälle.', { days: [42, 50], re: 8, est: true }),
      ] },
    ] },
  // --- Gelenke, Bänder, Sehnen [E19] --------------------------------------------
  { id: 'kapsel_sg', name: 'Kapselverletzung Sprunggelenk', type: 'ligament', part: 'sprunggelenk', n: 287, days: [4, 8.3], re: 10.8, match: 0.6, cause: 'Umknicken.', src: 'E19' },
  { id: 'reiz_sg', name: 'Gelenkentzündung Sprunggelenk', type: 'fatigue', part: 'sprunggelenk', n: 128, days: [5, 10.8], re: 38.3, match: 0.4, cause: 'Folge alter Bänderverletzungen, kommt oft wieder.', src: 'E19' },
  { id: 'innen_sg', name: 'Innenbandverletzung Sprunggelenk', type: 'ligament', part: 'sprunggelenk', n: 196, days: [7, 13.4], re: 13.3, match: 0.6, cause: 'Umknicken nach außen.', src: 'E19' },
  { id: 'aussen_sg', name: 'Außenbandverletzung Sprunggelenk', type: 'ligament', part: 'sprunggelenk', n: 1260, days: [8, 14.9], re: 13.7, match: 0.6, cause: 'Umknicken – vor allem bei Landungen und Zweikämpfen.', src: 'E19' },
  { id: 'achilles_r', name: 'Achillessehnenreizung', type: 'fatigue', part: 'unterschenkel', n: 370, days: [6, 18.4], re: 38.4, match: 0.35, cause: 'Überlastung, harter Boden, ältere Spieler.', src: 'E19' },
  { id: 'reiz_knie', name: 'Gelenkentzündung Knie', type: 'fatigue', part: 'knie', n: 279, days: [6, 11.6], re: 48.0, match: 0.4, cause: 'Reizung nach Schlägen oder alten Schäden – fast jeder Zweite hat sie erneut.', src: 'E19' },
  { id: 'kapsel_knie', name: 'Kapselverletzung Knie', type: 'ligament', part: 'knie', n: 143, days: [6, 12.8], re: 10.5, match: 0.6, cause: 'Verdrehen im Zweikampf.', src: 'E19' },
  { id: 'patella', name: 'Patellasehnenreizung („Springerknie“)', type: 'fatigue', part: 'knie', n: 231, days: [7, 17.9], re: 33.3, match: 0.3, cause: 'Viele Sprünge und Abstopps.', src: 'E19' },
  { id: 'ruecken', name: 'Rückenschmerzen', type: 'fatigue', part: 'ruecken', n: 405, days: [4, 8.3], re: 18.8, match: 0.3, cause: 'Verspannung, Überlastung, harte Landung.', src: 'E19' },
  { id: 'aussen_knie', name: 'Außenbandriss Knie', type: 'ligament', part: 'knie', n: 146, days: [13, 23.8], re: 10.3, match: 0.7, cause: 'Schlag gegen die Innenseite des Knies.', src: 'E19' },
  { id: 'innen_knie', name: 'Innenbandriss Knie', type: 'ligament', part: 'knie', n: 760, days: [16, 24.6], re: 10.3, match: 0.7, cause: 'Grätsche oder Schlag gegen die Außenseite des Knies.', src: 'E19' },
  { id: 'knorpel', name: 'Knorpelschaden Knie', type: 'ligament', part: 'knie', n: 223, days: [22, 48.7], re: 36.3, match: 0.4, cause: 'Verschleiß oder Schlag aufs Knie.', src: 'E19',
    eras: [
      { from: 1975, opts: [T('schonen', 'Gelenkspülung und Schonung', 'Ohne Knorpeltherapie bleibt nur Schonen – oft der Anfang vom Ende.', { days: [45, 90], careerEnd: 0.12, loss: [1, 4], est: true })] },
      { from: 1995, opts: [T('mikro', 'Arthroskopische Knorpelbehandlung', 'Der Knorpel wird angeregt nachzuwachsen (Mikrofrakturierung), danach lange Reha.', { careerEnd: 0.04, loss: [0, 2], est: true })] },
    ] },
  { id: 'meniskus', name: 'Meniskusriss', type: 'ligament', part: 'knie', n: 128, days: [36, 50.1], re: 23.4, match: 0.6, cause: 'Verdrehen des belasteten Knies.', src: 'E19, ME',
    eras: [
      { from: 1975, opts: [T('offen', 'Offene Meniskusentfernung', 'Der Meniskus wird über einen Schnitt entfernt – lange raus, das Knie verschleißt schneller.', { days: [60, 75], loss: [0, 2], est: true })] },
      { from: 1985, opts: [T('teil', 'Arthroskopische Teilentfernung', 'Nur der gerissene Teil wird durch eine Spiegelung entfernt.')] },
      { from: 2005, opts: [
        T('teil', 'Arthroskopische Teilentfernung', 'Schnell zurück, aber das Knie verliert Dämpfung.'),
        T('naht', 'Meniskusnaht', 'Der Meniskus wird genäht und bleibt erhalten – deutlich länger raus, seltener Rückfälle.', { days: [120, 135], re: 12, est: true }),
      ] },
    ] },
  { id: 'kreuzband', name: 'Kreuzbandriss', type: 'ligament', part: 'knie', n: 183, days: [205, 210.2], re: 6.6, match: 0.78, cause: 'Landung oder Richtungswechsel, oft ohne Gegnerkontakt.', src: 'E19, W16, CC',
    eras: [
      { from: 1975, opts: [T('naht', 'Offene Bandnaht und Gips', 'Das Band wird genäht, wochenlang Gips. Danach bleibt das Knie oft instabil.', { days: [300, 330], careerEnd: 0.35, loss: [3, 8], re: 15, est: true })] },
      { from: 1985, opts: [T('plastik_offen', 'Offene Kreuzbandplastik', 'Ersatz aus der Kniescheibensehne über einen großen Schnitt.', { days: [270, 290], careerEnd: 0.15, loss: [2, 5], re: 10, est: true })] },
      { from: 1995, opts: [T('plastik', 'Arthroskopische Kreuzbandplastik', 'Ersatzband durch eine Gelenkspiegelung, schnellere Reha.', { days: [225, 235], careerEnd: 0.10, loss: [1, 3], est: true })] },
      { from: 2010, opts: [T('plastik', 'Arthroskopische Kreuzbandplastik', 'Ersatzband, Reha mit Kraftmessung – zurück nach etwa sieben Monaten.', { careerEnd: 0.08, loss: [0, 2] })] },
    ] },
  // --- Kopf [E19] ---------------------------------------------------------------
  { id: 'gehirn', name: 'Gehirnerschütterung', type: 'concussion', part: 'kopf', n: 235, days: [5, 8.7], re: 5.5, match: 0.9, cause: 'Kopfballduell oder Ellbogen.', src: 'E19',
    eras: [
      { from: 1975, opts: [T('weiter', 'Kurz durchatmen', 'Es gibt keine Pause-Regel – nach ein, zwei Tagen spielt er wieder.', { days: [2, 2.5], re: 12, est: true })] },
      { from: 2014, opts: [T('protokoll', 'Pause nach Protokoll', 'Feste Stufen von Ruhe bis Vollbelastung, erst dann zurück.')] },
    ] },
  // --- Knochen [L16, E13] -------------------------------------------------------
  { id: 'nase', name: 'Nasenbeinbruch', type: 'bone', part: 'kopf', n: 160, days: [10, 14], re: 3, match: 0.95, cause: 'Ellbogen oder Kopf des Gegners.', src: 'L16 (Anteil geschätzt)',
    eras: [
      { from: 1975, opts: [T('richten', 'Richten und Schonen', 'Die Nase wird gerichtet, ohne Schutz drei Wochen kein Kopfball.', { days: [18, 21], est: true })] },
      { from: 2000, opts: [T('maske', 'Spielen mit Gesichtsmaske', 'Nach dem Richten spielt er mit einer Schutzmaske.')] },
    ] },
  { id: 'rippe', name: 'Rippenbruch', type: 'bone', part: 'rumpf', n: 70, days: [21, 25], re: 2, match: 0.9, cause: 'Sturz oder Knie in die Seite.', src: 'L16 (Anteil geschätzt)' },
  { id: 'schluessel', name: 'Schlüsselbeinbruch', type: 'bone', part: 'schulter', n: 40, days: [42, 50], re: 3, match: 0.9, cause: 'Sturz auf die Schulter.', src: 'L16 (Anteil geschätzt)' },
  { id: 'schulter', name: 'Schulterluxation', type: 'ligament', part: 'schulter', n: 110, days: [21, 30], re: 15, match: 0.85, cause: 'Sturz auf den ausgestreckten Arm – Torhüter häufiger.', src: 'E14 (Anteil Ausrenkungen 1,4 %)' },
  { id: 'sg_bruch', name: 'Sprunggelenksbruch', type: 'bone', part: 'sprunggelenk', n: 60, days: [80, 95], re: 3, match: 0.85, cause: 'Grätsche von der Seite.', src: 'L16 (Spanne bis 278 Tage)' },
  { id: 'bein_bruch', name: 'Schien- und Wadenbeinbruch', type: 'bone', part: 'unterschenkel', n: 25, days: [150, 175], re: 3, match: 0.95, cause: 'Brutales Foul oder Zusammenprall.', src: 'L16 (Spanne bis 278 Tage)',
    eras: [
      { from: 1975, opts: [T('gips', 'Gips', 'Monatelang Gips, danach mühsamer Muskelaufbau.', { days: [200, 230], careerEnd: 0.12, loss: [2, 5], est: true })] },
      { from: 1990, opts: [T('nagel', 'Marknagel', 'Ein Nagel im Knochen erlaubt frühe Belastung.', { careerEnd: 0.05, loss: [0, 3] })] },
    ] },
  { id: 'mittelfuss', name: 'Bruch des fünften Mittelfußknochens', type: 'bone', part: 'fuss', n: 112, days: [72, 78], re: 33, match: 0.45, cause: 'Ermüdungsbruch nach Dauerbelastung, junge Spieler deutlich häufiger.', src: 'E13, L16',
    eras: [
      { from: 1975, opts: [T('gips', 'Gips', 'Acht bis zwölf Wochen Gips, der Knochen heilt oft schlecht.', { days: [74, 80], re: 40, est: true })] },
      { from: 1990, opts: [
        T('schraube', 'Schraube', 'Eine Schraube stabilisiert den Knochen – er heilt sicherer.', { days: [80, 84], re: 25 }),
        T('gips', 'Gips', 'Ohne Operation, ähnlich lange raus, aber der Bruch heilt seltener aus.', { days: [74, 80], re: 40 }),
      ] },
    ] },
  // --- Achillessehne [G22] ------------------------------------------------------
  { id: 'achilles', name: 'Achillessehnenriss', type: 'ligament', part: 'unterschenkel', n: 33, days: [150, 154], re: 9, match: 0.6, cause: 'Abdruck beim Antritt, meist bei Spielern über 28.', src: 'G22',
    eras: [
      { from: 1975, opts: [T('naht', 'Sehnennaht und Gips', 'Wochenlang Gips, danach schwacher Abdruck.', { days: [270, 300], careerEnd: 0.35, loss: [3, 7], est: true })] },
      { from: 1990, opts: [T('naht', 'Sehnennaht und Spezialschuh', 'Früheres Belasten im Spezialschuh.', { days: [200, 215], careerEnd: 0.25, loss: [2, 5], est: true })] },
      { from: 2010, opts: [T('naht', 'Sehnennaht und Spezialschuh', 'Frühe Belastung, zurück nach etwa fünf Monaten.', { careerEnd: 0.22, loss: [1, 4] })] },
    ] },
];

export const INJURY_BY_ID: Record<string, InjuryDef> = Object.fromEntries(INJURY_DEFS.map((d) => [d.id, d]));

/** Behandlungen einer Diagnose im Jahr (erste = Empfehlung des Arztes). */
export function careOptions(def: InjuryDef, year: number): Treatment[] {
  const era = [...(def.eras ?? [])].reverse().find((e) => year >= e.from);
  return era?.opts ?? [DEFAULT_CARE[def.type]];
}

/**
 * Häufigkeit im Jahr relativ zu 2001–2017 [E19]: Hamstring-Verletzungen nehmen seit
 * 2001 um 4 % je Jahr zu [E23] (davor gleichbleibend angenommen); Gehirnerschütterungen
 * wurden vor 2014 seltener erkannt (geschätzt halb so oft gemeldet).
 */
export function eraFrequency(def: InjuryDef, year: number): number {
  if (def.id === 'ham' || def.id === 'ham_f') return Math.pow(1.04, Math.min(2022, Math.max(2001, year)) - 2009);
  if (def.id === 'gehirn') return year < 2014 ? 0.5 : 1;
  return 1;
}

export const BODY_PART_LABEL: Record<BodyPart, string> = {
  kopf: 'Kopf', schulter: 'Schulter', rumpf: 'Rumpf', ruecken: 'Rücken', leiste: 'Leiste/Hüfte', oberschenkel: 'Oberschenkel',
  knie: 'Knie', unterschenkel: 'Unterschenkel/Wade', sprunggelenk: 'Sprunggelenk', fuss: 'Fuß',
};
