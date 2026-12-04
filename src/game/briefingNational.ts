// =============================================================================
// SAISON-BRIEFING — „Neu im Spiel“ der Länderturniere (Wunsch Pascal 12/2026:
// „solche Veränderungen wären ja auch etwas für das Briefing“). Moduswechsel
// von WM, EM, Kontinentalturnieren und Nationenliga in der Saison, in der das
// Turnier (bzw. die Ligaphase) stattfindet. Spielt so, wie es die Engine spielt
// (game/national/tournament.ts, bracket.ts, qualification.ts).
// Saison = 1.7. des Startjahres bis 30.6. danach (Sommer-Turniere gehören zur
// Saison davor).
// =============================================================================
import type { GameChange } from './briefingChanges';

type Row = { y: number; title: string; text: string; where: string; major?: boolean };
const WM = 'Wettbewerbe › WM', EM = 'Wettbewerbe › EM', KT = 'Wettbewerbe › Kontinentalturniere', WT = 'Wettbewerbe › Weitere Turniere';

const ROWS: Row[] = [
  { y: 1979, where: EM, title: 'Europameisterschaft mit acht Mannschaften', text: 'Erstmals eine Endrunde mit acht Teams in zwei Vierergruppen, der Gastgeber ist gesetzt. Die Gruppensieger bestreiten das Finale, die Zweiten spielen um Platz 3.' },
  { y: 1981, where: WM, major: true, title: 'Weltmeisterschaft mit 24 Mannschaften', text: 'Sechs Vorrundengruppen, danach eine Zwischenrunde in vier Dreiergruppen. Nur die Gruppensieger erreichen das Halbfinale.' },
  { y: 1983, where: EM, title: 'Europameisterschaft mit Halbfinale', text: 'Die beiden Ersten jeder Gruppe spielen über Kreuz im Halbfinale. Ein Spiel um Platz 3 gibt es bei der EM nicht mehr.' },
  { y: 1985, where: WM, title: 'Weltmeisterschaft mit Achtelfinale', text: 'Statt der Zwischenrunde geht es nach der Vorrunde im K.-o. weiter: die zwei Ersten jeder Gruppe und die vier besten Dritten bilden das Achtelfinale.' },
  { y: 1992, where: KT, title: 'Neu: Turnier der Kontinentalmeister', text: 'Die Meister der Kontinente treffen sich in einem eigenen Turnier, anfangs in Saudi-Arabien, später meist im Land der nächsten WM.' },
  { y: 1993, where: WM, title: 'Drei Punkte für einen Sieg bei der WM', text: 'Ab der Weltmeisterschaft 1994 zählt ein Sieg in der Gruppe drei Punkte statt zwei.' },
  { y: 1995, where: EM, major: true, title: 'EM mit 16 Mannschaften und Golden Goal', text: 'Vier Vierergruppen, danach Viertelfinale. Wer in der Verlängerung das erste Tor schießt, hat sofort gewonnen (Golden Goal).' },
  { y: 1997, where: WM, major: true, title: 'Weltmeisterschaft mit 32 Mannschaften', text: 'Acht Gruppen, die beiden Ersten erreichen das Achtelfinale – über Kreuz nach festem Turnierbaum (1A gegen 2B …). Auch hier entscheidet das Golden Goal.' },
  { y: 2003, where: EM, title: 'Silver Goal statt Golden Goal', text: 'Bei der EM 2004 ist die Verlängerung nach der ersten Hälfte beendet, wenn eine Mannschaft dann führt (Silver Goal).' },
  { y: 2004, where: WM, title: 'Titelverteidiger muss in die Qualifikation', text: 'Ab der WM 2006 ist nur noch der Gastgeber gesetzt – der Weltmeister muss sich wie alle anderen qualifizieren.' },
  { y: 2005, where: WM, title: 'Wieder volle Verlängerung', text: 'Golden und Silver Goal sind abgeschafft: Steht es nach 90 Minuten unentschieden, werden zweimal 15 Minuten gespielt, danach Elfmeterschießen.' },
  { y: 2015, where: EM, major: true, title: 'Europameisterschaft mit 24 Mannschaften', text: 'Sechs Gruppen, die beiden Ersten und die vier besten Dritten erreichen das Achtelfinale.' },
  { y: 2017, where: KT, title: 'Vorbei: Turnier der Kontinentalmeister', text: 'Das Turnier der Kontinentalmeister findet nicht mehr statt.' },
  { y: 2018, where: KT, major: true, title: 'Neu: die Nationenliga', text: 'Statt vieler Freundschaftsspiele spielen Europas Nationalteams im Herbst in den Ligen A bis D mit Auf- und Abstieg. Die vier Gruppensieger der Liga A ermitteln im Sommer danach den Sieger.' },
  { y: 2018, where: KT, title: 'Afrika- und Asienmeisterschaft mit 24 Teams', text: 'Beide Kontinentalturniere wachsen auf sechs Gruppen, danach Achtelfinale. Die Afrikameisterschaft zieht in den Sommer.' },
  { y: 2019, where: KT, title: 'Nationenliga in Nord- und Mittelamerika', text: 'Auch Nord- und Mittelamerika spielt eine Nationenliga mit drei Ligen und einer Endrunde der besten vier.' },
  { y: 2020, where: EM, title: 'Europameisterschaft quer durch Europa', text: 'Die EM wird in elf Ländern ausgetragen – kein Gastgeber ist gesetzt. Die ersten zwei jeder Qualifikationsgruppe sind dabei, die übrigen Plätze gehen an die besten Verfolger.' },
  { y: 2022, where: WM, title: 'Weltmeisterschaft im Winter', text: 'Die WM in Katar liegt im November und Dezember. Die Nationalspieler fehlen dafür mitten in der Hinrunde.' },
  { y: 2025, where: WM, major: true, title: 'Weltmeisterschaft mit 48 Mannschaften', text: 'Zwölf Vierergruppen, die beiden Ersten und die acht besten Dritten erreichen das Sechzehntelfinale. Gespielt wird in drei Ländern Nordamerikas.' },
  // Weitere Turniere (data/moreCups.ts): Olympia, Jugend-WM/-EM, Regionalturniere, Goldpokal.
  { y: 1976, where: WT, title: 'Neu: Junioren-Weltmeisterschaft', text: 'Im Sommer 1977 treffen sich erstmals 16 Auswahlteams unter 20 Jahren in Tunesien. Gespielt wird mit eigenen Jahrgangsaufgeboten, die Spieler bleiben ihren Vereinen erhalten.' },
  { y: 1977, where: WT, title: 'Neu: U21-Europameisterschaft', text: 'Europas Auswahlteams unter 21 Jahren spielen einen eigenen Titel aus – acht Mannschaften, Viertelfinale bis Finale mit Hin- und Rückspielen.' },
  { y: 1980, where: WT, title: 'Goldpokal der Weltmeister', text: 'Zum Jahreswechsel 1980/81 lädt Uruguay die bisherigen Weltmeister zu einem Turnier in Montevideo ein – zwei Dreiergruppen, die Sieger spielen das Finale.' },
  { y: 1985, where: WT, title: 'Neu: U17-Weltmeisterschaft', text: 'Erstmals spielen 16 Auswahlteams unter 17 Jahren um einen Weltmeistertitel, das erste Turnier findet in China statt.' },
  { y: 1991, where: WT, major: true, title: 'Olympisches Turnier nur noch für Spieler unter 23', text: 'Ab Barcelona 1992 schicken die Länder Auswahlteams unter 23 Jahren statt ihrer A-Mannschaften. Der Vorteil der Staatsamateure des Ostens ist damit vorbei.' },
  { y: 1995, where: WT, title: 'Drei ältere Spieler bei Olympia erlaubt', text: 'Ab Atlanta 1996 darf jede Olympiaauswahl bis zu drei Spieler über 23 Jahren mitnehmen.' },
  { y: 1996, where: WT, title: 'Neu: Südostasienmeisterschaft', text: 'Die Länder Südostasiens spielen ein eigenes Turnier, die erste Ausgabe findet in Singapur statt.' },
  { y: 1996, where: WT, title: 'Junioren-Weltmeisterschaft mit 24 Mannschaften', text: 'Ab 1997 spielen sechs Gruppen, die beiden Ersten und die vier besten Dritten erreichen das Achtelfinale.' },
  { y: 2003, where: WT, title: 'Neu: Ostasienmeisterschaft', text: 'Japan, Südkorea, China und ein vierter Teilnehmer spielen jeder gegen jeden um den Titel in Ostasien.' },
  { y: 2004, where: WT, title: 'Golfpokal mit Gruppen und Halbfinale', text: 'Statt jeder gegen jeden spielen die acht Länder am Golf ab Ende 2004 zwei Vierergruppen, danach Halbfinale und Finale.' },
  { y: 2007, where: WT, title: 'U17-Weltmeisterschaft mit 24 Mannschaften', text: 'Sechs Gruppen, die beiden Ersten und die vier besten Dritten erreichen das Achtelfinale.' },
  { y: 2020, where: WT, title: 'U21-Europameisterschaft mit 16 Mannschaften', text: 'Vier Vierergruppen, danach Viertelfinale, Halbfinale und Finale.' },
  { y: 2025, where: WT, title: 'U17-Weltmeisterschaft jedes Jahr mit 48 Mannschaften', text: 'Das Turnier wird jährlich ausgetragen, zunächst fest in Katar, mit zwölf Vierergruppen und einem Sechzehntelfinale.' },
];

/** Moduswechsel der Länderturniere in der Saison mit Startjahr `y` (Spielbeginn: keine). */
export function nationalChanges(y: number, first: boolean): GameChange[] {
  if (first) return [];
  return ROWS.filter((r) => r.y === y).map((r) => ({ kind: 'wettbewerb', icon: 'trophy', source: 'Länderturniere', where: r.where, title: r.title, text: r.text, major: r.major }));
}
