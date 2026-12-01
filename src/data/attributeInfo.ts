// =============================================================================
// Was beeinflusst ein Attribut? – Texte für die i-Hilfe hinter jedem Attribut
// =============================================================================
// Abgeleitet aus der tatsächlichen Nutzung im Code (Stand: Match-Engine
// engine/match/team.ts + actions.ts + sim.ts + finish.ts, Form/Frische
// engine/form.ts, Kabine engine/dressingRoom.ts, Standardschützen
// engine/lineupAI.ts, Halle engine/indoor.ts, Abbau engine/development.ts).
// Prozentangaben = Anteil am jeweiligen Teilwert in der Engine.
// Positionsstärke (engine/positions.ts `weightsFor`) und Trainingsbausteine
// (engine/weeklyTraining.ts) werden in der Anzeige LIVE ergänzt – hier nicht pflegen.
// Ändert der Chancen-Strang die Engine, diese Liste mitziehen.
// =============================================================================
import type { PlayerAttributes } from '../types';

export type AttrInfoKey = keyof PlayerAttributes;

export interface AttrInfo {
  /** 1–2 Sätze: was der Wert beschreibt. */
  text: string;
  /** Spielsituationen, in denen der Wert direkt gerechnet wird. Leer = nur über die Positionsstärke. */
  uses: string[];
}

/** Körperliche Werte, die bei Abbau im Alter zuerst sinken (engine/development.ts). */
export const ATTR_PHYSICAL: AttrInfoKey[] = ['speed', 'acceleration', 'stamina', 'agility', 'jumping', 'strength', 'balance'];

const GK = 'Zählt für die Torwartstärke – und die steht jedem Schuss des Gegners gegenüber.';

export const ATTR_INFO: Record<AttrInfoKey, AttrInfo> = {
  fitness: { text: 'Grundkondition. Geht als Faktor in die Tagesstärke ein: Fitness 100 = volle Stärke, 0 = rund 10 % weniger.', uses: ['Tagesstärke in jedem Spiel', 'sinkt durch Einsätze, baut sich im Training wieder auf', 'hartes Training bei niedriger Fitness drückt die Form'] },
  stamina: { text: 'Wie lange ein Spieler durchhält.', uses: ['Energieverlust im Spiel, Minute für Minute', 'Wirkung eines hohen Pressings', 'Frische- und Fitnessverlust nach dem Spiel', 'schnellere Erholung der Frische', 'Laufleistung in der Spielstatistik', 'Wirkung eines hohen Pressings'] },
  speed: { text: 'Grundschnelligkeit über längere Wege.', uses: ['Verteidiger: wie gut eine hohe Abwehrlinie hält'] },
  acceleration: { text: 'Antritt auf den ersten Metern.', uses: ['Hallenfußball (Technikwert)', 'Verteidiger: wie gut eine hohe Abwehrlinie hält', 'Angreifer: Dribblings bei hohem Tempo'] },
  strength: { text: 'Kraft und Wucht im Duell.', uses: ['Kopfballduelle (15 % des Luftwerts)', 'Zweikämpfe (25 % des Zweikampfwerts)', 'Kopfball-Abschluss (15 %)', 'gewonnene Zweikämpfe in der Statistik'] },
  jumping: { text: 'Sprungkraft für hohe Bälle.', uses: ['Kopfballduelle (30 % des Luftwerts)', 'Kopfball-Abschluss (25 %)'] },
  agility: { text: 'Wendigkeit auf engem Raum.', uses: ['Hallenfußball (Technikwert)', 'Feldspieler im Tor: Ersatz-Torwartwert'] },
  balance: { text: 'Standfestigkeit im Körperkontakt.', uses: ['Zweikämpfe (10 % des Zweikampfwerts)'] },
  technique: { text: 'Saubere Ausführung am Ball.', uses: ['Torschüsse aus dem Spiel (15 %)', 'Fernschüsse (10 %)', 'direkte Freistöße (10 %)', 'Hallenfußball (Technikwert)'] },
  firstTouch: { text: 'Wie gut ein Ball verarbeitet wird.', uses: ['Torschüsse aus dem Spiel (15 %)', 'Passspiel der Mannschaft (20 % des Passwerts)', 'Hallenfußball (Technikwert)'] },
  shooting: { text: 'Abschlussqualität im Strafraum.', uses: ['Torschüsse aus dem Spiel (45 % der Abschlussqualität)', 'wer zum Abschluss kommt', 'Hallenfußball (Technikwert)'] },
  shotPower: { text: 'Wucht hinter dem Schuss.', uses: ['Fernschüsse (30 %)', 'direkte Freistöße (15 %)'] },
  longShots: { text: 'Abschluss aus der Distanz.', uses: ['Fernschüsse (60 %)', 'wer aus der Distanz abzieht'] },
  passing: { text: 'Genauigkeit im Kurzpassspiel.', uses: ['Passquote der Mannschaft (60 % des Passwerts)', 'wie viel riskanter Aufbau (Tempo, langer Ball) bringt oder kostet', 'Vorlagen bei Kurz- und Steilpässen', 'Passquote in der Spielstatistik'] },
  longPassing: { text: 'Lange Bälle und Spielverlagerungen.', uses: ['Vorlagen nach langen Bällen'] },
  crossing: { text: 'Flanken von außen.', uses: ['wie viel Flügelspiel bringt', 'wie oft über Flanken angegriffen wird (Flügel, Außenverteidiger, OM)', 'Vorlagen nach Flanken', 'ohne festen Eckenschützen: wer die Ecke tritt'] },
  dribbling: { text: 'Am Gegner vorbeigehen.', uses: ['wie viel hohes Tempo und offensive Ausrichtung bringen', 'zieht Fouls des Gegners auf sich', 'Hallenfußball (Technikwert)'] },
  ballControl: { text: 'Seit 12/2026 in Ballannahme und Dribbling aufgegangen (wird nicht mehr angezeigt).', uses: [] },
  heading: { text: 'Kopfballspiel in beiden Strafräumen.', uses: ['Kopfballduelle bei Flanken und Ecken (55 % des Luftwerts)', 'Kopfball-Abschluss (60 %)', 'wer zum Kopfball kommt', 'Stürmer: ob hohe Flanken und lange Bälle sich lohnen'] },
  tackling: { text: 'Sauberes Tackling.', uses: ['Zweikämpfe (35 % des Zweikampfwerts)', 'Balleroberungen', 'gewonnene Zweikämpfe in der Statistik'] },
  marking: { text: 'Gegenspieler eng decken – Mann gegen Mann wie im Raum.', uses: ['Zweikämpfe (20 % des Zweikampfwerts)'] },
  positioning: { text: 'Defensiv richtig stehen: Räume zulaufen, Schüsse blocken (Verteidiger, Sechser, Torwart).', uses: ['Laufduelle des Verteidigers (30 %)', 'Schüsse blocken (45 %)'] },
  interceptions: { text: 'Spielgespür: das Spiel lesen, ahnen, wohin der Ball kommt – Pässe abfangen, Abpraller erlaufen.', uses: ['Pässe abfangen (40 % der Antizipation)', 'Balleroberungen (zusammen mit Tackling)'] },
  experience: { text: 'Erfahrung aus der Laufbahn – wächst mit Pflichtspielen (jung und im Europapokal schneller), Länderspielen und Titeln.', uses: ['Konstanz: weniger Schwankung der Tagesform', 'wichtige Spiele (Derby, Pokal, Europapokal, enge Schlussphase): bis etwa ±1,5 % Leistung', 'dämpft das Kartenrisiko in hitzigen Spielen', 'seltener Patzer im Spielaufbau'] },
  vision: { text: 'Übersicht: den freien Mitspieler sehen.', uses: ['Passspiel der Mannschaft (20 % des Passwerts)', 'Vorlagen bei Kurz- und Steilpässen', 'wie viel riskanter Aufbau bringt oder kostet'] },
  composure: { text: 'Ruhe unter Druck.', uses: ['Torschüsse aus dem Spiel (25 %)', 'Elfmeter (30 %)', 'seltener Patzer im Spielaufbau', 'dämpft das Kartenrisiko', 'Reihenfolge im Elfmeterschießen'] },
  concentration: { text: 'Aufmerksamkeit über 90 Minuten.', uses: [] },
  decisions: { text: 'Die richtige Entscheidung im richtigen Moment.', uses: [] },
  leadership: { text: 'Ausstrahlung auf die Mitspieler.', uses: ['als Kapitän: Wirkung deiner Zurufe im Spiel', 'Einfluss in der Kabine und Zusammenhalt der Mannschaft', 'Vorschlag für die Kapitänsbinde', 'mit viel Erfahrung: Teambonus Bronze/Silber/Gold (+0,5 bis +2 %) aus der Bewertungsrunde'] },
  workRate: { text: 'Bereitschaft, viel zu laufen – weitgehend angeboren, bei Stars und großen Talenten meist hoch; treibt die Entwicklung mit an.', uses: ['Laufleistung in der Spielstatistik', 'Wirkung eines hohen Pressings'] },
  aggression: { text: 'Härte im Zweikampf – auch über die Grenze.', uses: ['wer foult', 'Karten: Hitzköpfe sehen eher Gelb und Rot', 'Zweikämpfe (10 % des Zweikampfwerts)', 'Auswechselvorschlag bei Gelb'] },
  teamwork: { text: 'Mannschaftsdienliches Spiel.', uses: [] },
  flair: { text: 'Kreativität: das Unerwartete, der Trick, der Pass, mit dem keiner rechnet.', uses: ['Dribblings (10 %)'] },
  offTheBall: { text: 'Laufwege: sich freilaufen, im richtigen Moment in den Rücken der Abwehr starten, den Strafraum besetzen.', uses: ['Timing gegen die Abseitslinie', 'wer sich im Strafraum freiläuft (flache Hereingabe, Abpraller)'] },
  reflexes: { text: 'Reaktion auf der Linie. ' + GK, uses: [] },
  handling: { text: 'Bälle sicher festhalten. ' + GK, uses: [] },
  kicking: { text: 'Spieleröffnung: Abschlag, Abwurf und Spiel mit dem Fuß. ' + GK, uses: [] },
  aerialReach: { text: 'Hohe Bälle: Flanken und Ecken abfangen. ' + GK, uses: [] },
  oneOnOnes: { text: 'Duelle allein gegen den Stürmer. ' + GK, uses: [] },
  communication: { text: 'Die Abwehr dirigieren. ' + GK, uses: [] },
  rushingOut: { text: 'Ablaufen: weit herauskommen und Steilpässe vor dem Stürmer erreichen – der mitspielende Torwart. ' + GK, uses: ['Eins gegen eins (15 %)'] },
  penalties: { text: 'Sicherheit vom Punkt.', uses: ['Elfmeter (70 %)', 'Elfmeterschütze, wenn keiner festgelegt ist', 'Reihenfolge im Elfmeterschießen'] },
  freeKicks: { text: 'Direkte Freistöße.', uses: ['direkte Freistöße (75 %)', 'Freistoßschütze, wenn keiner festgelegt ist'] },
  corners: { text: 'Eckbälle treten.', uses: ['Vorschlag für den Eckenschützen'] },
};

/**
 * Attribute ohne eigene Wirkung im Spiel (weder direkt gerechnet noch in einer
 * Positionsgewichtung): nur Anzeige/Bericht. Wird in der i-Hilfe so genannt.
 */
export const ATTR_NO_EFFECT: AttrInfoKey[] = [];
