// =============================================================================
// Kurze Erklärungen im Spielerprofil (Wunsch Pascal 12/2026): erscheinen, wenn die
// Maus eine Sekunde über einer Zeile verharrt (ui/RestTip.tsx), statt der kleinen
// „i“. Ein kurzer Text: was der Wert im Spiel beeinflusst – bewusst ohne Prozente
// und Zahlen. Ausführliche Formeln stehen weiter in data/attributeInfo.ts und im Wiki.
// Bei Engine-Änderungen mitziehen (Quelle der Wirkung: data/attributeInfo.ts).
// =============================================================================
import type { PlayerAttributes } from '../types';

type AttrKey = keyof PlayerAttributes;

const GK = 'Zählt für die Torwartstärke, die jedem Schuss des Gegners gegenübersteht.';

/** Ein bis zwei Sätze je Attribut. */
export const ATTR_TIP: Record<AttrKey, string> = {
  fitness: 'Grundkondition. Ein fitter Spieler bringt seine volle Stärke auf den Platz und verkraftet hartes Training besser.',
  stamina: 'Wie lange er durchhält. Er verliert im Spiel weniger Kraft, presst länger und ist nach dem Spiel schneller wieder frisch.',
  speed: 'Grundschnelligkeit über längere Wege. Hilft Verteidigern, eine hohe Abwehrlinie zu halten, und Angreifern im Laufduell.',
  acceleration: 'Antritt auf den ersten Metern. Wichtig für Dribblings bei hohem Tempo und für Verteidiger hinter einer hohen Linie.',
  strength: 'Kraft und Wucht im Körperkontakt. Gewinnt Zweikämpfe und Kopfballduelle und setzt sich beim Kopfball durch.',
  jumping: 'Sprungkraft für hohe Bälle. Entscheidet mit über Kopfballduelle bei Flanken und Ecken und über Kopfballtore.',
  agility: 'Wendigkeit auf engem Raum. Zählt in der Halle und wenn ein Feldspieler ins Tor muss.',
  balance: 'Standfestigkeit im Körperkontakt. Er bleibt im Zweikampf eher auf den Beinen.',
  technique: 'Saubere Ausführung am Ball. Macht Torschüsse, Fernschüsse und Freistöße genauer.',
  firstTouch: 'Wie gut er einen Ball verarbeitet. Verbessert das Passspiel der Mannschaft und die eigenen Abschlüsse.',
  shooting: 'Abschlussqualität im Strafraum. Der wichtigste Wert dafür, ob aus einer Chance ein Tor wird.',
  shotPower: 'Wucht hinter dem Schuss. Macht Fernschüsse und Freistöße gefährlicher und für den Torwart schwerer zu halten.',
  longShots: 'Abschluss aus der Distanz. Bestimmt, wie oft und wie gefährlich er aus der zweiten Reihe abzieht.',
  passing: 'Genauigkeit im Kurzpassspiel. Trägt das Passspiel der Mannschaft und macht riskanten Aufbau lohnender.',
  longPassing: 'Lange Bälle und Spielverlagerungen. Bringt Vorlagen nach langen Bällen.',
  crossing: 'Flanken von außen. Macht Flügelspiel lohnend und entscheidet, wer Ecken tritt, wenn keiner festgelegt ist.',
  dribbling: 'Am Gegner vorbeigehen. Lohnt sich bei hohem Tempo und offensiver Ausrichtung und zieht Fouls auf sich.',
  ballControl: 'In Ballannahme und Dribbling aufgegangen.',
  heading: 'Kopfballspiel in beiden Strafräumen. Gewinnt Luftduelle und macht Tore nach Flanken und Ecken.',
  tackling: 'Sauberes Tackling. Gewinnt Zweikämpfe und erobert Bälle.',
  marking: 'Gegenspieler eng decken. Hilft in jedem Zweikampf gegen den direkten Gegner.',
  positioning: 'Defensiv richtig stehen. Läuft Räume zu und blockt Schüsse.',
  interceptions: 'Das Spiel lesen und ahnen, wohin der Ball kommt. Fängt Pässe ab und erläuft Abpraller.',
  experience: 'Erfahrung aus der Laufbahn. Macht ihn beständiger, hilft in wichtigen Spielen und schützt vor Patzern und unnötigen Karten.',
  vision: 'Übersicht: den freien Mitspieler sehen. Verbessert das Passspiel und bringt Vorlagen.',
  composure: 'Ruhe am Ball unter Druck. Hilft beim Abschluss, beim Elfmeter und gegen Patzer im Aufbau.',
  concentration: 'Aufmerksamkeit über das ganze Spiel. Zählt für die Stärke auf den Positionen, für die sie wichtig ist.',
  decisions: 'Die richtige Entscheidung im richtigen Moment. Zählt für die Stärke auf den Positionen, für die sie wichtig ist.',
  leadership: 'Ausstrahlung auf die Mitspieler. Wirkt als Kapitän, in der Kabine und auf den Zusammenhalt der Mannschaft.',
  workRate: 'Bereitschaft, viel zu laufen. Macht Pressing wirksamer und treibt die eigene Entwicklung mit an.',
  aggression: 'Härte im Zweikampf, auch über die Grenze. Gewinnt Duelle, sieht aber eher Karten.',
  teamwork: 'Mannschaftsdienliches Spiel. Zählt für die Stärke auf den Positionen, für die es wichtig ist.',
  flair: 'Kreativität: der Trick, mit dem keiner rechnet. Macht Dribblings erfolgreicher.',
  offTheBall: 'Laufwege: sich freilaufen und im richtigen Moment starten. Hilft gegen die Abseitsfalle und im Strafraum.',
  reflexes: 'Reaktion auf der Linie. ' + GK,
  handling: 'Bälle sicher festhalten. ' + GK,
  kicking: 'Spieleröffnung mit Abschlag, Abwurf und Fuß. ' + GK,
  aerialReach: 'Flanken und Ecken abfangen. ' + GK,
  oneOnOnes: 'Duelle allein gegen den Stürmer. ' + GK,
  communication: 'Die Abwehr dirigieren. ' + GK,
  rushingOut: 'Weit herauskommen und Steilpässe vor dem Stürmer erreichen. ' + GK,
  penalties: 'Sicherheit vom Punkt. Entscheidet über Elfmeter und den Schützen, wenn keiner festgelegt ist.',
  freeKicks: 'Direkte Freistöße. Entscheidet über Freistoßtore und den Schützen, wenn keiner festgelegt ist.',
  corners: 'Eckbälle treten. Der beste Eckenschütze wird für Ecken vorgeschlagen.',
};

/** Persönlichkeit (acht Werte, Reiter Allgemein). */
export const PERSONALITY_TIP = {
  professionalism: 'Wie ernst er Training und Lebenswandel nimmt. Treibt die Entwicklung an, bremst im Alter den Abbau und sorgt für Ruhe in der Kabine.',
  ambition: 'Wie sehr er nach oben will. Beschleunigt die Entwicklung, macht ihn aber teurer und für größere Vereine leichter zu locken.',
  adaptability: 'Wie schnell er sich in neuer Umgebung zurechtfindet. Lernt die Sprache schneller und findet eher Anschluss.',
  consistency: 'Wie gleichmäßig er spielt. Konstante Spieler liefern Woche für Woche, unbeständige haben öfter schwache Tage.',
  bigMatchTemperament: 'Wie er mit Druck umgeht. Wirkt in Derbys, Pokal- und Europapokalspielen, engen Schlussphasen und im Elfmeterschießen.',
  leadership: 'Ausstrahlung auf die Mitspieler. Wirkt als Kapitän, in der Kabine und auf den Zusammenhalt der Mannschaft.',
  workRate: 'Bereitschaft, viel zu laufen. Macht Pressing wirksamer und treibt die eigene Entwicklung mit an.',
  aggression: 'Härte im Zweikampf, auch über die Grenze. Gewinnt Duelle, sieht aber eher Karten.',
} as const;

/** Kopf, Kacheln und Zeilen im Profil. */
export const PROFILE_TIP = {
  staerke: { title: 'Stärke', text: 'Gesamtwert auf seiner Stammposition aus den dafür wichtigen Fähigkeiten. Auf fremden Positionen ist er schwächer. Bei fremden Spielern schätzt dein Stab eine Spanne.' },
  potenzial: { title: 'Potenzial', text: 'Wie gut er einmal werden kann, als Sterne. Deine Scouts schätzen es; je besser sie ihn kennen, desto enger die Spanne.' },
  charakter: { title: 'Charakter', text: 'Seine prägenden Antriebe aus der verdeckten Persönlichkeit, der stärkste zuerst. Bestimmen, was er sich wünscht und wohin er wechseln möchte. Ausgeglichen heißt: kein Antrieb sticht heraus.' },
  teambonus: { title: 'Teambonus', text: 'Ein seltener Führungsspieler reißt seinen Mannschaftsteil mit, solange er auf dem Platz steht.' },
  marktwert: { title: 'Marktwert', text: 'Was der Spieler auf dem Transfermarkt etwa wert ist. Richtet sich nach Stärke, Alter, Potenzial und Vertrag.' },
  erfahrung: { title: 'Erfahrung', text: 'Wächst mit jedem Pflichtspiel, wichtige Wettbewerbe zählen mehr. Macht ihn beständiger und hilft in großen Spielen.' },
  spiele: { title: 'Spiele', text: 'Alle Einsätze als Profi in seiner Karriere, über alle Vereine. Spiele in Jugendmannschaften zählen nicht mit.' },
  fitness: { title: 'Fitness', text: 'Grundkondition. Baut sich im Training auf, sinkt durch Einsätze und wirkt leicht auf die Tagesstärke.' },
  frische: { title: 'Frische', text: 'Wie ausgeruht er ist. Wer müde ins Spiel geht, hat weniger Kraft und verletzt sich leichter.' },
  form: { title: 'Form', text: 'Wie gut er gerade im System zurechtkommt. Gute Spiele und sinnvolles Training heben sie, sie wirkt leicht auf die Leistung.' },
  moral: { title: 'Moral', text: 'Wie zufrieden er gerade ist. Wirkt leicht auf Leistung und Entwicklung und auf Vertragsgespräche.' },
  zufriedenheit: { title: 'Zufriedenheit', text: 'Wie wohl er sich mit Vertrag, Einsatzzeit und Verein fühlt. Ist er unzufrieden, denkt er an einen Wechsel.' },
  sprachen: { title: 'Gesprochene Sprachen', text: 'Wer die Landessprache noch nicht spricht, findet schwerer Anschluss in der Kabine und versteht sich auf dem Platz schlechter. Ein Sprachkurs lässt ihn schneller lernen.' },
  karrierephase: { title: 'Karrierephase', text: 'Wo er in seiner Laufbahn steht. Bestimmt, was ihm bei einem Verein wichtig ist.' },
  disziplin: { title: 'Disziplin', text: 'Wie oft er bisher durch Karten und Sperren aufgefallen ist.' },
  laenderspiele: { title: 'Länderspiele', text: 'Einsätze für sein Land. Bringen Erfahrung und Ansehen.' },
  halle: { title: 'Halle', text: 'Bilanz bei Hallenturnieren. Wer dort oft trifft, gilt als Hallenspezialist.' },
  mentor: { title: 'Mentor', text: 'Junge Spieler schauen sich vom Mentor seinen Charakter ab, im Guten wie im Schlechten. Je jünger, desto stärker die Prägung.' },
  persoenlichkeit: { title: 'Persönlichkeit', text: 'Acht Eigenschaften in fünf Stufen. Deine eigenen Spieler kennt das Trainerteam genau, fremde nur so gut, wie deine Scouts sie kennen.' },
} as const;
