// =============================================================================
// Texte der begleiteten ersten Saison (game/coachGuide.ts, shell/CoachGuideCard.tsx).
// Alle Sätze an einer Stelle, damit die Sprachschicht sie später je Sprache tauschen kann.
// Platzhalter in geschweiften Klammern ({name}, {date} …) füllt `guideText`.
// Ton (Wunsch Pascal): knapp, sachlich, ein bis zwei Sätze, wie ein Co-Trainer am Spielfeldrand.
// =============================================================================

/** Hinweise, die zu einem Zeitpunkt oder einer Lage im Spiel gehören. */
export const GUIDE_TIME_TEXT: Record<string, string> = {
  welcome: 'Ich bin {name}, dein Co-Trainer. In den ersten Wochen sage ich dir kurz, was gerade ansteht. Mit „Weiter“ oben rechts läuft die Zeit.',
  squad: 'Verschaff dir zuerst einen Überblick über den Kader: Wer trägt die Mannschaft, wer ist verletzt, wessen Vertrag läuft aus?',
  training: 'Der Trainingsplan wirkt jede Woche direkt auf die Werte. Schau einmal drüber, bevor die Vorbereitung beginnt.',
  friendlies: 'Bis zum ersten Pflichtspiel sind es noch {days} Tage. Testspiele und ein Trainingslager planst du im Kalender.',
  firstMatch: 'Am {date} geht es gegen {opp} los. Prüf vorher Aufstellung und Taktik.',
  firstWin: 'Guter Start. Im Spielplan findest du zu jedem Spiel den Bericht mit den Noten.',
  firstDraw: 'Ein Punkt zum Auftakt. Im Spielbericht siehst du, wer überzeugt hat und wer nicht.',
  firstLoss: 'Eine Niederlage zum Auftakt ist kein Beinbruch. Im Spielbericht siehst du, wo es gehakt hat.',
  injury: '{player} ist verletzt. Er fällt aus, bis der Arzt ihn freigibt. Ersatz stellst du in der Aufstellung.',
  window: 'Das Transferfenster schließt am {date}. Wer noch jemanden braucht, muss jetzt handeln.',
  losingRun: 'Drei Niederlagen in Folge. Prüf Aufstellung und Taktik und schau in der Kabine nach der Stimmung.',
  tableGood: 'Nach {n} Spielen stehen wir auf Platz {pos}. Ziel des Vorstands: {goal}. Das passt bisher.',
  tableBad: 'Nach {n} Spielen stehen wir auf Platz {pos}. Ziel des Vorstands: {goal}. Da müssen wir zulegen.',
  minus: 'Das Konto ist im Minus. Behalte die Finanzen im Blick, sonst wird der Vorstand unruhig.',
  coaches: 'Für einen Verein unserer Größe fehlt uns ein Co-Trainer. Das kostet Trainingsqualität.',
  youth: 'Wirf einen Blick auf die Jugend. Eigene Talente kosten keine Ablöse und binden die Fans.',
  contracts: 'Bei {n} Spielern läuft der Vertrag im Sommer aus. Verlängern oder ziehen lassen, das solltest du bald entscheiden.',
  winter: 'Winterpause. Ein Trainingslager im Januar bringt Fitness und Zusammenhalt für die Rückrunde.',
  end: 'Das war die erste Saison. Ab jetzt halte ich mich zurück. In den Einstellungen kannst du meine Hinweise wieder einschalten.',
};

/** Hinweise beim ersten Besuch einer Seite (Schlüssel = Seite aus shell/navigation.tsx). */
export const GUIDE_PAGE_TEXT: Record<string, string> = {
  lineup: 'Hier stellst du die Elf für das nächste Spiel auf. Frische und Form zählen so viel wie die Stärke.',
  tactics: 'Die Taktik legt fest, wie die Mannschaft spielt. Auf dem Feld markiere ich, was zu den Spielern passt und was nicht.',
  'cat-spieltag': 'Der Gegnerbericht zeigt Stärken und Schwächen des nächsten Gegners. Lies ihn vor wichtigen Spielen.',
  squad: 'Ein Klick auf einen Spieler öffnet sein Profil, ein Rechtsklick die Aktionen wie Gespräch oder Vertrag.',
  vertraege: 'Hier siehst du, wessen Vertrag wann ausläuft. Wer zu lange wartet, verliert Spieler ablösefrei.',
  kabine: 'Die Kabine zeigt die Stimmung im Team. Unzufriedene Spieler sprichst du am besten früh an.',
  training: 'Je Wochentag ein Schwerpunkt. Zu viel Härte kostet Frische, zu wenig bremst die Entwicklung.',
  trainerteam: 'Gute Trainer lassen die Spieler schneller wachsen. Fehlt jemand, findest du neue Leute unter Verein › Mitarbeiter.',
  youth: 'Die Jugend wächst über Jahre. Wer reif ist, kann bei den Profis mittrainieren oder einen Vertrag bekommen.',
  transfers: 'Fremde Spieler kennst du nur ungefähr. Je länger ein Scout hinschaut, desto genauer werden die Werte.',
  finances: 'Das Konto zeigt jede Buchung. Rutscht es ins Minus, wird der Vorstand unruhig.',
  budget: 'Das Budget teilt das Geld der Saison auf Gehälter und Transfers auf. Halte es ein, dann bleibt der Vorstand ruhig.',
  sponsoring: 'Sponsoren zahlen je nach Ruf des Vereins. Lange Verträge sind sicher, kurze lassen später mehr Spielraum.',
  calendar: 'Im Kalender stehen alle Termine. Rechts planst du Testspiele, Trainingslager und andere Termine.',
  table: 'Die Tabelle deiner Liga. Was der Vorstand erwartet, steht im Saison-Briefing unter Zentrale.',
};

/** Beschriftungen der Karte. */
export const GUIDE_UI = {
  role: 'Co-Trainer',
  go: 'Hinführen',
  ok: 'Verstanden',
  off: 'Hinweise aus',
  offTip: 'Keine Hinweise mehr in dieser Saison. In den Einstellungen wieder einschaltbar.',
  fallbackName: 'Dein Co-Trainer',
};

/** Füllt die Platzhalter eines Textes. */
export function guideText(t: string, vars: Record<string, string | number> = {}): string {
  return t.replace(/\{(\w+)\}/g, (m, k: string) => (vars[k] != null ? String(vars[k]) : m));
}
