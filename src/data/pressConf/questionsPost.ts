// =============================================================================
// PRESSEKONFERENZ — Fragen NACH dem Spiel und Fragen zum Zeitgeist der Epoche
// Platzhalter wie questionsPre.ts, dazu {ergebnis} (aus eigener Sicht, z. B. 3:1).
// =============================================================================
import type { PcQuestionT } from '../../game/pressConf/types';

const margin = (f: { gf?: number; ga?: number }) => (f.gf ?? 0) - (f.ga ?? 0);

export const POST_QUESTIONS: PcQuestionT[] = [
  {
    id: 'kantersieg', topic: 'ergebnis', phase: 'post',
    when: (f) => (margin(f) >= 3 ? 8 : 0),
    ask: ['{ergebnis}! War das die beste Leistung der Saison?', 'Ein Schützenfest gegen {gegner}. Was war heute anders?', 'Hätten es noch mehr Tore sein können?'],
    answers: [
      { tone: 'lob', say: ['Die Mannschaft war heute überragend. Jeder Einzelne.', 'So stelle ich mir Fußball vor. Großes Kompliment an die Jungs.'], fx: { team: 3, fans: 1 }, head: ['{trainer} schwärmt nach dem {ergebnis}'] },
      { tone: 'demut', say: ['Schön, aber nächste Woche fängt es wieder bei null an.', 'Nicht abheben. Das war ein Spiel.'], fx: { board: 2, media: -3 } },
      { tone: 'witz', say: ['Ich hätte gern noch eins gesehen. Für die Statistik.', 'Ich habe beim vierten Tor aufgehört zu jubeln. Der Rücken.'], fx: { fans: 2, media: -3 }, react: ['Gelächter im Raum.'] },
    ],
  },
  {
    id: 'klatsche', topic: 'ergebnis', phase: 'post',
    when: (f) => (margin(f) <= -3 ? 8 : 0),
    ask: ['{ergebnis}. Was ist da passiert?', 'Eine Klatsche gegen {gegner}. Haben Sie eine Erklärung?', 'Schämen Sie sich für diese Leistung?'],
    answers: [
      { tone: 'demut', say: ['Das geht auf meine Kappe. Ich habe die Mannschaft falsch eingestellt.', 'Ich entschuldige mich bei den Fans. Das war nichts.'], fx: { team: 2, fans: 2, board: -2 }, head: ['{trainer} nimmt die Schuld auf sich'] },
      { tone: 'druck', say: ['Einige haben heute nicht verstanden, worum es geht. Das wird Folgen haben.', 'Das war ein Totalausfall. Von allen.'], fx: { team: -4, board: 2, media: 3 }, react: ['Eisige Stille. Dann klicken die Kameras.'], head: ['Abrechnung nach dem {ergebnis}', '„Das wird Folgen haben“'] },
      { tone: 'ruhig', say: ['Wir analysieren das in Ruhe. Heute sage ich nichts mehr dazu.', 'Abhaken, aufarbeiten, weitermachen.'], fx: { media: 2 } },
    ],
  },
  {
    id: 'derbysieg', topic: 'derby', phase: 'post',
    when: (f) => (f.derby && margin(f) > 0 ? 9 : 0),
    ask: ['Derbysieg! Wem widmen Sie den?', 'Die Stadt gehört wieder Ihnen. Wie fühlt sich das an?'],
    answers: [
      { tone: 'fans', say: ['Den Fans. Sie haben so lange darauf gewartet.', 'Heute Abend feiert die halbe Stadt. Zu Recht.'], fx: { fans: 4 }, head: ['Derbysieg! Die Stadt feiert'] },
      { tone: 'lob', say: ['Der Mannschaft. Die hat heute alles gegeben.', 'Jeder Einzelne war ein Held.'], fx: { team: 3 } },
      { tone: 'witz', say: ['Meiner Mutter. Die wohnt nämlich in {gstadt}.', 'Dem Busfahrer von {gegner}. Der hat heute schwer zu tragen.'], fx: { fans: 3, rival: true }, react: ['Lautes Lachen.'], head: ['{trainer} stichelt nach dem Derby'] },
    ],
  },
  {
    id: 'derbypleite', topic: 'derby', phase: 'post',
    when: (f) => (f.derby && margin(f) < 0 ? 9 : 0),
    ask: ['Derby verloren. Wie wollen Sie das den Fans erklären?', 'Die Nachbarn feiern. Wie bitter ist das?'],
    answers: [
      { tone: 'demut', say: ['Gar nicht. Es gibt nichts zu erklären. Das tut weh.', 'Ich kann jeden verstehen, der heute sauer ist.'], fx: { fans: 2, board: -1 } },
      { tone: 'kampf', say: ['Im Rückspiel zahlen wir das zurück. Mit Zinsen.', 'Das vergessen wir nicht. Bis zum nächsten Derby.'], fx: { fans: 3, team: 1, media: 3 }, head: ['„Wir zahlen das zurück“'] },
      { tone: 'ruhig', say: ['{gegner} war heute besser. Das muss man anerkennen.', 'Glückwunsch an {gegner}. Verdient.'], fx: { fans: -2, media: -4, board: 1 }, head: ['Fairer Verlierer {trainer}'] },
    ],
  },
  {
    id: 'held', topic: 'spieler', phase: 'post',
    when: (f) => (f.hero && f.hero.goals >= 2 && margin(f) >= 0 ? 6 : 0),
    about: (f) => f.hero,
    ask: ['{n} Tore von {spieler}. Ihr Mann des Tages?', 'Was ist mit {spieler} zur Zeit los?'],
    answers: [
      { tone: 'lob', say: ['Er war überragend. Aber er weiß, wem er die Pässe verdankt.', 'Ein großer Tag für einen großen Spieler.'], fx: { player: 5 }, head: ['{spieler} schießt {verein} zum Sieg'] },
      { tone: 'ruhig', say: ['Heute hat die Mannschaft gewonnen, nicht ein Spieler.', 'Schön für ihn. Morgen ist Training.'], fx: { team: 2, player: -1 } },
      { tone: 'witz', say: ['Ich habe ihm gesagt, er soll aufs Tor schießen. Manchmal hören sie ja.', 'Er bekommt morgen frei. Vielleicht.'], fx: { player: 3, fans: 1 }, react: ['Gelächter.'] },
    ],
  },
  {
    id: 'platzverweis', topic: 'spieler', phase: 'post',
    when: (f) => (f.sentOff ? 7 : 0),
    about: (f) => f.sentOff,
    ask: ['{spieler} sah Rot. Hat er die Mannschaft im Stich gelassen?', 'Wie bewerten Sie den Platzverweis von {spieler}?'],
    answers: [
      { tone: 'lob', say: ['Das war nie im Leben Rot. Ich stehe hinter ihm.', 'Ein normaler Zweikampf. Der Schiedsrichter hat überreagiert.'], fx: { player: 4, media: 3, board: -1 }, head: ['{trainer} schimpft über den Schiedsrichter'] },
      { tone: 'druck', say: ['Das war dumm. Das klären wir intern. Mit einer Geldstrafe.', 'So etwas darf einem Profi nicht passieren.'], fx: { player: -5, board: 2, team: 1 }, head: ['Strafe für {spieler}'] },
      { tone: 'weg', say: ['Ich habe die Szene nicht genau gesehen.', 'Dazu sage ich nichts, sonst werde ich auch noch gesperrt.'], fx: { media: 2 }, react: ['Ein paar Lacher.'] },
    ],
  },
  {
    id: 'pokalaus', topic: 'wettbewerb', phase: 'post',
    when: (f) => (f.out ? 8 : 0),
    ask: ['Raus aus dem {wettbewerb}. Wie groß ist die Enttäuschung?', 'Der Traum ist geplatzt. Was bleibt?'],
    answers: [
      { tone: 'demut', say: ['Riesig. Wir hatten uns viel vorgenommen.', 'Das tut weh. Für die Fans am meisten.'], fx: { fans: 1, team: 1 } },
      { tone: 'ruhig', say: ['Jetzt konzentrieren wir uns voll auf die Liga.', 'Ein Wettbewerb weniger. Mehr Zeit für die Liga.'], fx: { board: 2, fans: -1 } },
      { tone: 'druck', say: ['Das war zu wenig. So scheidet man nicht aus.', 'Ich bin enttäuscht von der Einstellung.'], fx: { team: -3, board: 1, media: 2 }, head: ['{trainer} nach dem Aus: „Zu wenig“'] },
    ],
  },
  {
    id: 'sensation', topic: 'wettbewerb', phase: 'post',
    when: (f) => (f.underdog && margin(f) < 0 ? 10 : 0),
    ask: ['Gegen {gegner} raus. Ist das die größte Blamage Ihrer Amtszeit?', 'Wie konnte das passieren?'],
    answers: [
      { tone: 'demut', say: ['Ja. Das muss man so sagen. Glückwunsch an {gegner}.', 'Es gibt keine Ausrede. Wir haben uns blamiert.'], fx: { fans: 2, board: -2, media: -2 }, head: ['Pokal-Blamage! {trainer}: „Keine Ausrede“'] },
      { tone: 'druck', say: ['Einige haben gedacht, das geht von allein.', 'Wer so auftritt, hat im Trikot nichts verloren.'], fx: { team: -4, board: 1, media: 4 }, head: ['Wut nach der Pokal-Blamage'] },
      { tone: 'lob', say: ['{gegner} hat heute alles richtig gemacht. Das ist Pokal.', 'Ein Tag für {gegner}. Den gönne ich ihnen.'], fx: { media: -3, fans: -2 } },
    ],
  },
  {
    id: 'titelgewinn', topic: 'wettbewerb', phase: 'post',
    when: (f) => (f.won ? 12 : 0),
    ask: ['Sie haben den {wettbewerb} gewonnen! Was geht in Ihnen vor?', 'Der Pokal gehört Ihnen. Wie wird gefeiert?'],
    answers: [
      { tone: 'stolz', say: ['Das ist der schönste Tag meiner Laufbahn.', 'Dafür haben wir so lange gearbeitet.'], fx: { team: 3, fans: 3 }, head: ['{trainer}: „Der schönste Tag“'] },
      { tone: 'witz', say: ['Gefeiert wird, bis der Pokal Beulen hat.', 'Morgen ist trainingsfrei. Und übermorgen wahrscheinlich auch.'], fx: { team: 3, fans: 2 }, react: ['Jubel im Raum. Bierduschen draußen auf dem Flur.'], head: ['Party bis der Pokal Beulen hat'] },
      { tone: 'fans', say: ['Dieser Titel gehört den Fans. Die haben ihn sich verdient.', 'Für die Stadt. Für alle, die immer da waren.'], fx: { fans: 4, team: 1 }, head: ['„Dieser Titel gehört den Fans“'] },
    ],
  },
  {
    id: 'knappersieg', topic: 'ergebnis', phase: 'post',
    when: (f) => (margin(f) === 1 ? 2 : 0),
    ask: ['Ein knapper Sieg. Glück oder Klasse?', '{ergebnis}. Zittern bis zum Schluss, oder?'],
    answers: [
      { tone: 'stolz', say: ['Klasse. Solche Spiele muss man erst mal gewinnen.', 'Glück hat auf Dauer nur der Tüchtige.'], fx: { team: 2 } },
      { tone: 'demut', say: ['Ehrlich? Heute auch ein bisschen Glück.', 'Wir nehmen die Punkte und reden nicht viel.'], fx: { media: -3, board: 1 } },
      { tone: 'witz', say: ['Mein Puls sagt: Zittern. Mein Arzt sagt: aufhören.', 'Ich habe drei Jahre gealtert. Aber es hat sich gelohnt.'], fx: { fans: 2, media: -3 }, react: ['Gelächter.'] },
    ],
  },
  {
    id: 'schiedsrichter', topic: 'schiri', phase: 'post',
    when: (f) => (margin(f) < 0 && margin(f) > -3 ? 3 : 0),
    ask: ['Hat der Schiedsrichter heute das Spiel entschieden?', 'Haben Sie mit den Entscheidungen des Schiedsrichters gehadert?'],
    answers: [
      { tone: 'druck', say: ['Wer sich die Szenen anschaut, weiß Bescheid.', 'Ich sage nur: Es gibt Fernsehbilder.'], fx: { fans: 2, board: -1, media: 4 }, head: ['{trainer} wütet gegen den Schiedsrichter'] },
      { tone: 'ruhig', say: ['Am Schiedsrichter lag es nicht. An uns schon.', 'Wir haben verloren, weil wir schlechter waren.'], fx: { board: 2, media: -3 }, head: ['{trainer}: „Es lag an uns“'] },
      { tone: 'witz', say: ['Ich spare mir die Strafe und sage nichts.', 'Ich habe eine Meinung. Die ist aber zu teuer.'], fx: { fans: 2, media: -2 }, react: ['Lacher und Applaus.'] },
    ],
  },
];

/** Zeitgeist: Fragen, die nur in bestimmten Jahren passen (mischt sich unter beide Phasen). */
export const ERA_QUESTIONS: PcQuestionT[] = [
  {
    id: 'zg_libero', topic: 'zeitgeist', phase: 'any',
    when: (f) => (f.year < 1990 ? 1 : 0),
    ask: ['Spielen Sie weiter mit Libero, oder kommt jetzt die Viererkette?', 'Die Holländer spielen ohne Libero. Ist das die Zukunft?'],
    answers: [
      { tone: 'ruhig', say: ['Der Libero hat uns groß gemacht. Er bleibt.', 'Ein guter Libero ist zwei Spieler wert.'], fx: { board: 1 } },
      { tone: 'stolz', say: ['Wir probieren Neues. Wer stehen bleibt, verliert.', 'Ich schaue mir das genau an. Bald auch bei uns.'], fx: { media: -2, fans: 1 } },
      { tone: 'witz', say: ['Fragen Sie mich das, wenn die Holländer mal ein Endspiel gewinnen.', 'Ich spiele mit elf. Das reicht mir.'], fx: { fans: 1 }, react: ['Ein paar Lacher.'] },
    ],
  },
  {
    id: 'zg_trikotwerbung', topic: 'zeitgeist', phase: 'any',
    when: (f) => (f.year < 1985 ? 1 : 0),
    ask: ['Werbung auf dem Trikot, Geld von Firmen. Verkauft der Fußball seine Seele?', 'Was halten Sie von all dem Geld im Fußball?'],
    answers: [
      { tone: 'ruhig', say: ['Ohne das Geld gibt es keine guten Spieler. So einfach ist das.', 'Die Zeiten ändern sich. Wir müssen mit.'], fx: { board: 2, fans: -1 } },
      { tone: 'fans', say: ['Die Seele des Vereins sind die Fans. Die kann man nicht kaufen.', 'Solange die Kurve singt, ist alles in Ordnung.'], fx: { fans: 2 } },
      { tone: 'witz', say: ['Wenn mir einer Geld für mein Sakko gibt, trage ich auch Werbung.', 'Ich warte noch auf meinen eigenen Werbevertrag.'], fx: { fans: 1, media: -2 } },
    ],
  },
  {
    id: 'zg_fernsehen', topic: 'zeitgeist', phase: 'any',
    when: (f) => (f.year >= 1988 && f.year < 2005 ? 1 : 0),
    ask: ['Das Fernsehen zahlt Millionen und bestimmt die Anstoßzeiten. Gut oder schlecht?', 'Spiele am Sonntagabend, im Bezahlfernsehen. Wird der Fußball zur Show?'],
    answers: [
      { tone: 'ruhig', say: ['Das Geld hilft allen Vereinen. Die Anstoßzeiten nehme ich hin.', 'So ist das jetzt. Wir passen uns an.'], fx: { board: 2 } },
      { tone: 'fans', say: ['Ich denke an die Fans, die am Montag arbeiten müssen.', 'Fußball gehört in die Stadien, nicht nur auf den Bildschirm.'], fx: { fans: 2, board: -1 } },
      { tone: 'witz', say: ['Hauptsache, die Kamera erwischt meine gute Seite.', 'Ich spiele auch um Mitternacht. Dann aber mit Flutlicht.'], fx: { fans: 1, media: -3 } },
    ],
  },
  {
    id: 'zg_bosman', topic: 'zeitgeist', phase: 'any',
    when: (f) => (f.year >= 1996 && f.year < 2003 ? 1 : 0),
    ask: ['Seit dem Urteil wechseln Spieler ablösefrei. Wer hat jetzt die Macht im Fußball?', 'Ausländer ohne Grenze: Ist das gut für den Fußball?'],
    answers: [
      { tone: 'ruhig', say: ['Die Spieler. Wir müssen damit leben und gut planen.', 'Verträge werden wichtiger. Darauf achten wir.'], fx: { board: 2 } },
      { tone: 'stolz', say: ['Wer gut ist, soll spielen. Egal, woher er kommt.', 'Die Welt wird kleiner. Das ist eine Chance.'], fx: { team: 1, fans: 1 } },
      { tone: 'mahnung', say: ['Wir dürfen die eigene Jugend nicht vergessen.', 'Ich will auch in Zukunft Spieler aus der Region sehen.'], fx: { fans: 2, board: -1 } },
    ],
  },
  {
    id: 'zg_netz', topic: 'zeitgeist', phase: 'any',
    when: (f) => (f.media === 'net' ? 1.5 : 0),
    ask: ['Im Netz kursiert ein Video aus Ihrer Kabine. Ärgert Sie das?', 'Ein Spieler hat nach dem Training ein Foto gepostet. Gibt es Regeln?', 'Wie gehen Sie mit dem Hass in den sozialen Medien um?'],
    answers: [
      { tone: 'mahnung', say: ['Was in der Kabine passiert, bleibt in der Kabine. Das habe ich klargemacht.', 'Ab jetzt gibt es Regeln. Handys bleiben draußen.'], fx: { team: -1, board: 2 }, head: ['Handyverbot bei {verein}'] },
      { tone: 'ruhig', say: ['Das gehört heute dazu. Ich lese das nicht.', 'Ich habe kein Konto. Und ich vermisse nichts.'], fx: { media: -3 } },
      { tone: 'witz', say: ['Wenigstens war das Licht gut.', 'Ich hoffe, man hat meine neue Frisur gesehen.'], fx: { fans: 2, media: -3 }, react: ['Der Livestream-Chat explodiert vor Lachern.'], head: ['{trainer} nimmt Kabinen-Video mit Humor'] },
    ],
  },
  {
    id: 'zg_videobeweis', topic: 'zeitgeist', phase: 'any',
    when: (f) => (f.year >= 2017 ? 1 : 0),
    ask: ['Der Videobeweis sorgt wieder für Ärger. Ihre Meinung?', 'Vier Minuten Warten auf den Videoschiedsrichter. Macht das den Fußball kaputt?'],
    answers: [
      { tone: 'ruhig', say: ['Es wird gerechter. Das ist das Wichtigste.', 'Lieber vier Minuten warten als ein falsches Tor.'], fx: { board: 1, media: -2 } },
      { tone: 'druck', say: ['Niemand jubelt mehr richtig. Das ist schade.', 'Die Emotion geht verloren. Das sage ich klar.'], fx: { fans: 2, media: 2 } },
      { tone: 'witz', say: ['Ich nutze die Zeit immer für einen Kaffee.', 'In der Pause zwischen Tor und Jubel kann man prima telefonieren.'], fx: { fans: 2, media: -3 } },
    ],
  },
];
