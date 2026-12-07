// =============================================================================
// Wiki-Artikel „Seitenlinie im Textmodus“ (Wunsch Pascal: Regeln der Zurufe,
// Halbzeitansprache, Einzelgespräche und Aufwärmen mit Wirkung in Prozent).
// Die Zahlen der Zurufe kommen direkt aus engine/match/shouts.ts; die übrigen
// stehen so in engine/match/sim.ts (`teamTalk`) und engine/match/sideline.ts.
// =============================================================================
import type { WikiArticle } from './wiki';
import {
  SHOUT_LATE_MINUTE, SHOUT_LIST, SHOUT_MINUTES, SHOUT_MIN_POWER, SHOUT_REPEAT_MALUS, SHOUT_REPEAT_WINDOW, SHOUTS_PER_HALF, shoutFxText,
} from '../engine/match/shouts';

const pct = (v: number) => `${Math.round(v * 100)} %`;

const LOCK: Record<string, string> = { zeit: ' Nur bei Führung.', kopfhoch: ' Nur bei Rückstand.', allesvorn: ` Nur bei Rückstand, ab der ${SHOUT_LATE_MINUTE}. Minute.` };
const shoutLines = SHOUT_LIST.map(([id, label]) => `- **${label}** – ${shoutFxText(id)}.${LOCK[id] ?? ''}`).join('\n');

export const SIDELINE_WIKI: WikiArticle = {
  id: 'match-sideline',
  category: 'match',
  title: 'Seitenlinie: Zurufe, Ansprache, Gespräche, Aufwärmen',
  keywords: ['zuruf', 'zurufe', 'seitenlinie', 'kontingent', 'wiederholung', 'kapitän', 'halbzeitansprache', 'ansprache', 'kabinenpredigt', 'einzelgespräch', 'spielergespräch', 'aufwärmen', 'textmodus'],
  body: `Alles hier gibt es nur im **Textmodus** und nur für deine Mannschaft. KI-Trainer nutzen keine Zurufe, Ansprachen oder Gespräche – simulierte Spiele rechnen ohne sie.

## Zurufe: Kontingent und Dauer
- Je Halbzeit hast du **${SHOUTS_PER_HALF} Zurufe** (eine Verlängerung zählt als eine Halbzeit). Nicht genutzte verfallen.
- Ein Zuruf wirkt **${SHOUT_MINUTES} Spielminuten** (Nachspielzeit zählt nicht mit). Es gibt keine Pause: Ein neuer Zuruf **ersetzt** den laufenden sofort.
- Die Box **Seitenlinie** oben rechts zeigt alle Zurufe. Das Feld rechts je Zeile: **blau** = wählbar, **grün** = aktiv (mit Restminuten), **rot** = gesperrt (keine Zurufe mehr oder die Lage passt nicht), **rosa** = wählbar, aber schwächer (Wiederholung). Fährst du mit der Maus über eine Zeile, erklärt die Box Vor- und Nachteile in Worten. Auf der **Zeitleiste** markiert ein grünes Band die Spanne jedes Zurufs.
- Auch in der Halbzeitpause darfst du rufen; der Zuruf zählt dann zur zweiten Hälfte und wirkt ab ihrem Beginn.
- Kluger Einsatz bringt im Schnitt etwa **1–2 Punkte je Saison**. Wer immer dasselbe ruft oder wahllos ruft, verliert eher Punkte: Druck, Pressing und „Alles nach vorn!“ kosten viel Kraft und öffnen Räume für Konter, harte Zweikämpfe bringen Karten.

## Wirkung der Zurufe (bei normaler Stärke)
Die Prozente verändern die Mannschaftswerte, mit denen die Engine jede Szene rechnet.
${shoutLines}

## Wie stark ein Zuruf ankommt
- **Kapitän:** Seine Führungsqualität verstärkt oder dämpft jeden Zuruf – Führung 50 = normale Stärke, 25 = −10 %, 75 = +10 %, 100 = +20 %. Steht kein Kapitän auf dem Platz, zählt Führung 55.
- **Tagesform der Mannschaft:** Jeder Zuruf schwankt zufällig um ±15 %. Kommt er stärker an als normal, meldet der Ticker „Das kommt an!“.
- **Wiederholung:** War derselbe Zuruf schon unter deinen letzten **${SHOUT_REPEAT_WINDOW}** Zurufen, wirkt er je Wiederholung **${pct(SHOUT_REPEAT_MALUS)} schwächer** (einmal wiederholt −35 %, zweimal −70 %), nie aber unter **${pct(SHOUT_MIN_POWER)}** der normalen Stärke. Das rosa Feld zeigt den Abschlag schon vor dem Klick („Wirkung 65 %“), ab der zweiten Wiederholung nicken die Spieler im Ticker nur noch müde. Wechselst du ab, wirkt jeder Zuruf wieder voll.
- Der Spielstand und dein Ansehen spielen für Zurufe keine Rolle.

## Halbzeitansprache
Nur in der Pause, wirkt die ganze zweite Hälfte (und eine Verlängerung) auf **Angriff, Abwehr und Spielkontrolle**, dazu ein Zufall von ±1 %:
- **Loben:** bei Führung +2 %, bei Unentschieden +1 %, bei Rückstand −1,5 %.
- **Ruhig analysieren:** immer +1,2 %.
- **Kabinenpredigt:** bei Rückstand +3,5 %, bei Unentschieden +1 %, bei Führung −2 %; dazu bekommt jeder Spieler 2 Punkte Energie zurück.

## Einzelgespräche
Einmal je Halbzeit und Spieler; die Wirkung trifft seine **Tagesleistung** (Zufall ±0,3 %). Die Note ist die Live-Note (0–10, höher = besser):
- **Loben:** Note ab 5,8 +1,5 %, ab 4,2 +0,5 %, schlechter −0,5 %.
- **Mehr fordern:** Note bis 4,2 +1,6 % plus bis zu +1 % nach Laufbereitschaft; Note ab 6,6 kränkt ihn (−1 %); dazwischen +0,3 %.
- **Beruhigen:** verwarnte oder nervenschwache Spieler (Nervenstärke unter 50) und alle in einer heißen Phase +1,2 %, sonst +0,2 %.

## Aufwärmen
Ersatzspieler machen sich vor jeder Einwechslung von selbst warm; der Ticker meldet es. Du musst nichts tun, und es hat keine Wirkung auf Energie oder Leistung. Mit „Automatischen Auswechslungen“ schickt der Co-Trainer einen Ersatz schon ein paar Minuten vorher an die Linie.`,
};
