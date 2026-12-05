// =============================================================================
// PRESSEKONFERENZ — Fragen VOR dem Spiel (handgeschrieben, kurz, aus der Lage)
// Platzhalter: {gegner} {verein} {stadt} {gstadt} {spieler} {n} {platz} {gplatz}
// {wettbewerb} {trainer}. Jede Frage hat mehrere Fassungen, jede Antwort auch.
// =============================================================================
import type { PcQuestionT } from '../../game/pressConf/types';

export const PRE_QUESTIONS: PcQuestionT[] = [
  // ---------------------------------------------------------------- Favorit
  {
    id: 'favorit', topic: 'favorit', phase: 'pre',
    when: (f) => (f.opp ? 1 : 0),
    ask: [
      'Wer ist am Wochenende Favorit?',
      '{gegner} kommt mit breiter Brust. Wer gewinnt?',
      'Die Buchmacher sehen ein enges Spiel. Sie auch?',
      'Wie schätzen Sie {gegner} ein?',
    ],
    answers: [
      { tone: 'ruhig', say: ['Wir nehmen {gegner} sehr ernst. Das wird eng.', 'Jedes Spiel fängt bei null an. Auch dieses.'], fx: { board: 1 }, head: ['{trainer} warnt vor {gegner}', 'Respekt vor {gegner}'] },
      { tone: 'kampf', say: ['Wir. Und das zeigen wir auch.', 'Favorit sind wir. Punkt.', 'Wir spielen zu Hause, also gewinnen wir.'], fx: { team: 2, fans: 3, rival: true, claim: 'win' }, react: ['Raunen im Raum. Die Kameras gehen hoch.', 'Ein Pfiff aus der letzten Reihe.'], head: ['„Favorit sind wir!“', '{trainer} kündigt Sieg an'] },
      { tone: 'witz', say: ['Fragen Sie mich das nach dem Abpfiff.', 'Wenn ich das wüsste, würde ich wetten statt trainieren.'], fx: { fans: 1, media: -3 }, react: ['Lacher in der ersten Reihe.', 'Gelächter. Selbst der Pressesprecher grinst.'], head: ['{trainer} lässt sich nicht locken'] },
    ],
  },
  // ---------------------------------------------------------------- Derby
  {
    id: 'derby_stadt', topic: 'derby', phase: 'pre',
    when: (f) => (f.derby ? 3 + 3 * (f.derbyLevel ?? 1) : 0),
    ask: [
      'Derby gegen {gegner}. Ist das ein Spiel wie jedes andere?',
      'Die ganze Stadt redet nur vom Derby. Sie auch?',
      'Was bedeutet Ihnen das Spiel gegen {gegner}?',
    ],
    answers: [
      { tone: 'ruhig', say: ['Es gibt drei Punkte. Wie immer.', 'Für uns zählt nur die Tabelle.'], fx: { board: 1, fans: -2 }, react: ['Enttäuschte Gesichter bei den Lokalreportern.'], head: ['„Drei Punkte, wie immer“'] },
      { tone: 'fans', say: ['Das ist das Spiel des Jahres. Für die Fans und für uns.', 'Wer das Derby nicht spürt, ist hier falsch.'], fx: { fans: 3, team: 1 }, react: ['Zustimmendes Nicken. Das kommt gut an.'], head: ['{trainer}: „Das Spiel des Jahres“'] },
      { tone: 'kampf', say: ['Nach dem Spiel weiß die Stadt wieder, wer die Nummer eins ist.', 'In dieser Stadt gibt es nur eine Farbe. Am Samstag sieht man welche.'], fx: { fans: 4, team: 2, rival: true, claim: 'win', media: 4 }, react: ['Lautes Raunen. Das wird eine Schlagzeile.'], head: ['Kampfansage vor dem Derby', '„Nur eine Nummer eins“'] },
    ],
  },
  {
    id: 'derby_fans', topic: 'fans', phase: 'pre',
    when: (f) => (f.derby ? 4 : 0),
    ask: [
      'Es werden Tausende Gästefans erwartet. Ihre Botschaft an die Kurve?',
      'Was sagen Sie den Fans vor dem Derby?',
    ],
    answers: [
      { tone: 'fans', say: ['Seid laut von der ersten Minute an. Dann sind wir es auch.', 'Macht das Stadion zur Hölle. Im positiven Sinn.'], fx: { fans: 3 }, react: ['Applaus von hinten.'], head: ['{trainer} ruft die Kurve'] },
      { tone: 'mahnung', say: ['Bitte friedlich bleiben. Wir brauchen jede Stimme im Stadion.', 'Feiert, aber fair. Das Derby soll ein Fest bleiben.'], fx: { board: 2, fans: -1 }, react: ['Zustimmendes Murmeln.'], head: ['Appell vor dem Derby'] },
      { tone: 'witz', say: ['Hoffentlich haben die Gäste auch Rückfahrkarten gebucht.', 'Wer zuerst singt, gewinnt. Das sagt meine Erfahrung.'], fx: { fans: 2, rival: true }, react: ['Lautes Lachen.'], head: ['Spott vor dem Derby'] },
    ],
  },
  // ---------------------------------------------------------------- Serien
  {
    id: 'gegner_serie', topic: 'gegner', phase: 'pre',
    when: (f) => ((f.oppUnbeaten ?? 0) >= 5 ? 3 : 0),
    ask: [
      '{gegner} ist seit {n} Spielen ungeschlagen. Wie wollen Sie die Serie brechen?',
      '{n} Spiele ohne Niederlage: Ist {gegner} zur Zeit überhaupt zu schlagen?',
    ],
    answers: [
      { tone: 'ruhig', say: ['Jede Serie reißt irgendwann. Wir arbeiten daran.', 'Wir schauen auf uns, nicht auf deren Statistik.'], fx: { team: 1 } },
      { tone: 'kampf', say: ['Bei uns reißt sie. Versprochen.', 'Dann wird es Zeit, dass ihnen jemand zeigt, wie Verlieren geht.'], fx: { team: 2, fans: 2, rival: true, claim: 'win' }, react: ['Ein Reporter pfeift leise.'], head: ['„Bei uns reißt die Serie“'] },
      { tone: 'demut', say: ['Die sind gerade richtig gut. Wir sind Außenseiter.', 'Ich ziehe den Hut. Aber wir spielen trotzdem mit.'], fx: { team: -1, media: -3, board: 1 }, head: ['{trainer} sieht sich als Außenseiter'] },
    ],
  },
  {
    id: 'eigene_serie', topic: 'serie', phase: 'pre',
    when: (f) => (f.streak >= 3 ? 3 + f.streak : 0),
    ask: [
      '{n} Siege in Folge. Wie lange geht das noch so weiter?',
      'Ihre Mannschaft gewinnt seit {n} Spielen. Was ist das Geheimnis?',
      'Haben Sie Angst, dass die Serie reißt?',
    ],
    answers: [
      { tone: 'lob', say: ['Das Geheimnis heißt Arbeit. Die Jungs ziehen voll mit.', 'Das hat sich die Mannschaft verdient. Nicht ich.'], fx: { team: 3 }, head: ['{trainer} lobt seine Mannschaft'] },
      { tone: 'demut', say: ['Wir bleiben auf dem Boden. Der nächste Gegner ist der schwerste.', 'Serien sind schön, Punkte sind wichtiger.'], fx: { board: 2, media: -3 } },
      { tone: 'witz', say: ['Ich ändere gar nichts. Nicht mal die Socken.', 'Ich fahre jeden Tag denselben Weg zum Training. Sicher ist sicher.'], fx: { fans: 2, media: -4 }, react: ['Gelächter. Selbst der Pressesprecher grinst.'], head: ['Glückssocken bei {verein}'] },
    ],
  },
  {
    id: 'krise', topic: 'krise', phase: 'pre',
    when: (f) => (f.winless >= 4 || f.streak <= -3 ? 4 + f.winless : 0),
    ask: [
      '{n} Spiele ohne Sieg. Ist das schon eine Krise?',
      'Ihre Mannschaft wartet seit {n} Spielen auf einen Sieg. Was läuft falsch?',
      'Wie lange schaut der Vorstand noch zu?',
    ],
    answers: [
      { tone: 'ruhig', say: ['Wir wissen, was zu tun ist. Wir arbeiten jeden Tag daran.', 'Krise ist ein großes Wort. Wir sind in einer schweren Phase.'], fx: { board: 1, media: -2 } },
      { tone: 'druck', say: ['Einige Spieler müssen sich fragen, ob sie alles geben.', 'Das ist zu wenig. Von allen. Mich eingeschlossen.'], fx: { team: -3, board: 2, media: 3 }, react: ['Ein Raunen. Das wird eine Schlagzeile.'], head: ['{trainer} geht mit der Mannschaft hart ins Gericht', '„Das ist zu wenig“'] },
      { tone: 'lob', say: ['Ich stehe zu meinen Spielern. Die Wende kommt.', 'Die Mannschaft lebt. Das sehe ich jeden Tag im Training.'], fx: { team: 3, board: -2 }, head: ['{trainer} stellt sich vor seine Spieler'] },
    ],
  },
  {
    id: 'job', topic: 'vorstand', phase: 'pre',
    when: (f) => (f.board < 30 ? 4 : 0),
    ask: [
      'Es heißt, Ihr Stuhl wackelt. Haben Sie noch das Vertrauen des Vorstands?',
      'Der Präsident schweigt. Wie deuten Sie das?',
      'Ist das Spiel gegen {gegner} ein Endspiel für Sie?',
    ],
    answers: [
      { tone: 'ruhig', say: ['Ich spreche jeden Tag mit dem Vorstand. Da passt kein Blatt dazwischen.', 'Mein Vertrag läuft. Ich denke nur an das nächste Spiel.'], fx: { board: 1 } },
      { tone: 'stolz', say: ['Ich habe schon schwerere Zeiten überstanden.', 'Wer mich kennt, weiß: Ich laufe nicht weg.'], fx: { team: 1, fans: 1 }, head: ['„Ich laufe nicht weg“'] },
      { tone: 'weg', say: ['Darüber rede ich nicht. Nächste Frage.', 'Fragen Sie den Präsidenten.'], fx: { media: 4, board: -1 }, react: ['Unruhe im Raum. Kugelschreiber klicken.'], head: ['{trainer} weicht aus'] },
    ],
  },
  // ---------------------------------------------------------------- Spieler
  {
    id: 'flaute', topic: 'spieler', phase: 'pre',
    when: (f) => (f.drought ? 3 + f.drought.n / 2 : 0),
    about: (f) => f.drought,
    ask: [
      '{spieler} trifft seit {n} Spielen nicht. Steht er in der Startelf?',
      'Wann platzt bei {spieler} endlich der Knoten?',
      '{n} Spiele ohne Tor: Verliert {spieler} seinen Platz?',
    ],
    answers: [
      { tone: 'lob', say: ['Er arbeitet für die Mannschaft wie kein Zweiter. Er spielt.', 'Die Tore kommen. Ich vertraue ihm.'], fx: { player: 5 }, react: ['Nicken. {spieler} wird das lesen.'], head: ['{trainer} stellt sich vor {spieler}'] },
      { tone: 'druck', say: ['Er weiß selbst, dass von ihm mehr kommen muss.', 'Ein Stürmer wird an Toren gemessen. Auch er.'], fx: { player: -4, board: 1 }, react: ['Ein Raunen. Das wird eine Schlagzeile.'], head: ['„Da muss mehr kommen“', 'Deutliche Worte an {spieler}'] },
      { tone: 'weg', say: ['Die Aufstellung erfährt zuerst die Mannschaft.', 'Über einzelne Spieler rede ich nicht.'], fx: {}, react: ['Schulterzucken. Nächste Frage.'] },
    ],
  },
  {
    id: 'torjaeger', topic: 'spieler', phase: 'pre',
    when: (f) => (f.scorer && f.scorer.goals >= 8 ? 3 : 0),
    about: (f) => f.scorer,
    ask: [
      '{spieler} hat schon {n} Tore. Ist er der beste Stürmer der Liga?',
      'Größere Vereine schauen auf {spieler}. Bleibt er?',
    ],
    answers: [
      { tone: 'lob', say: ['Für mich ist er der Beste. Ohne Diskussion.', 'Solche Spieler hat man nicht oft.'], fx: { player: 4, team: -1 }, head: ['{trainer} adelt {spieler}'] },
      { tone: 'ruhig', say: ['Seine Tore sind das Werk der ganzen Mannschaft.', 'Er profitiert von zehn Kollegen. Das weiß er.'], fx: { team: 2, player: -1 } },
      { tone: 'stolz', say: ['Er hat Vertrag bei uns. Da gibt es nichts zu reden.', 'Wer ihn will, muss erst mal mit mir reden. Und das dauert.'], fx: { fans: 2, player: 1 }, head: ['„{spieler} bleibt hier“'] },
    ],
  },
  {
    id: 'verletzt', topic: 'spieler', phase: 'pre',
    when: (f) => (f.injured ? 3 : 0),
    about: (f) => f.injured,
    ask: [
      'Wie wollen Sie den Ausfall von {spieler} auffangen?',
      'Ohne {spieler} fehlt Ihnen ein Schlüsselspieler. Wie schlimm ist das?',
    ],
    answers: [
      { tone: 'ruhig', say: ['Wir haben einen breiten Kader. Jetzt sind andere dran.', 'Das ist die Chance für die zweite Reihe.'], fx: { team: 2 } },
      { tone: 'lob', say: ['Er fehlt uns sehr. Wir spielen auch für ihn.', 'Gute Besserung von hier aus. Wir warten auf ihn.'], fx: { player: 4, team: 1 }, react: ['Ein kurzer stiller Moment.'] },
      { tone: 'druck', say: ['Jammern hilft nicht. Wer spielt, muss liefern.', 'Ausreden gibt es bei mir nicht.'], fx: { team: -1, board: 1 } },
    ],
  },
  {
    id: 'jungspund', topic: 'jugend', phase: 'pre',
    when: (f) => (f.youngster ? 2 : 0),
    about: (f) => f.youngster,
    ask: [
      '{spieler} ist erst {n} und spielt regelmäßig. Ist er schon so weit?',
      'Alle reden über {spieler}. Bremsen Sie den Rummel?',
    ],
    answers: [
      { tone: 'lob', say: ['Er ist weiter, als viele denken.', 'Wer gut ist, spielt. Das Alter ist egal.'], fx: { player: 4 }, head: ['{trainer} schwärmt von {spieler}'] },
      { tone: 'mahnung', say: ['Lasst den Jungen in Ruhe. Er muss noch viel lernen.', 'Keine Lobeshymnen, bitte. Er soll auf dem Boden bleiben.'], fx: { player: -1, board: 1, media: -3 }, head: ['{trainer} bremst den Rummel'] },
      { tone: 'witz', say: ['Mit {n} hatte ich noch Pickel und keine Ahnung von Abseits.', 'Ich frage mich manchmal, wer hier wen trainiert.'], fx: { fans: 2, player: 2 }, react: ['Gelächter.'] },
    ],
  },
  // ---------------------------------------------------------------- Tabelle
  {
    id: 'titel', topic: 'tabelle', phase: 'pre',
    when: (f) => (f.pos && f.pos <= 2 && (f.size ?? 0) > 0 ? 4 : 0),
    ask: [
      'Platz {platz} in der Liga. Reden Sie jetzt vom Titel?',
      'Ist {verein} reif für die Meisterschaft?',
      'Wie gehen Sie mit dem Druck an der Spitze um?',
    ],
    answers: [
      { tone: 'demut', say: ['Abgerechnet wird am Ende. Bis dahin ist es ein langer Weg.', 'Wir genießen die Aussicht. Mehr nicht.'], fx: { board: 1, media: -3 } },
      { tone: 'kampf', say: ['Wer oben steht, will auch oben bleiben. Ja, wir wollen den Titel.', 'Ich sage es laut: Wir wollen Meister werden.'], fx: { team: 2, fans: 4, media: 6, board: -1 }, react: ['Blitzlichter. Damit hat keiner gerechnet.'], head: ['{trainer}: „Wir wollen den Titel!“'] },
      { tone: 'witz', say: ['Ich schaue mir die Tabelle nur sonntags an. Mit Kaffee.', 'Druck? Druck hat man beim Zahnarzt.'], fx: { fans: 2, media: -4 }, react: ['Lacher im ganzen Raum.'] },
    ],
  },
  {
    id: 'spitzenspiel', topic: 'gegner', phase: 'pre',
    when: (f) => (f.pos && f.oppPos && f.pos <= 4 && f.oppPos <= 4 ? 4 : 0),
    ask: [
      'Spitzenspiel: {platz}. gegen {gplatz}. Ein Vorentscheid?',
      'Ist das das Spiel der Saison?',
    ],
    answers: [
      { tone: 'ruhig', say: ['Es ist ein Spiel. Danach sind noch viele Punkte zu vergeben.', 'Vorentscheidungen gibt es im Frühjahr.'], fx: { board: 1 } },
      { tone: 'kampf', say: ['Danach steht fest, wer Herr im Haus ist.', 'Wir wollen ein Zeichen setzen. Ein deutliches.'], fx: { team: 2, fans: 3, rival: true, claim: 'win' }, head: ['„Danach weiß jeder, wer Herr im Haus ist“'] },
      { tone: 'lob', say: ['Zwei gute Mannschaften. Das wird ein Fest.', 'Großer Respekt vor {gegner}. Die spielen tollen Fußball.'], fx: { media: -4, fans: 1 } },
    ],
  },
  {
    id: 'abstieg', topic: 'tabelle', phase: 'pre',
    when: (f) => (f.pos && f.size && f.pos > f.size - 4 ? 5 : 0),
    ask: [
      'Platz {platz}. Wann beginnt bei Ihnen der Abstiegskampf?',
      'Kann {verein} die Klasse halten?',
      'Haben Sie Angst vor dem Abstieg?',
    ],
    answers: [
      { tone: 'kampf', say: ['Wir steigen nicht ab. Das garantiere ich.', 'Die Liga bleibt mit uns. Punkt.'], fx: { fans: 3, team: 2, media: 4 }, head: ['{trainer} garantiert den Klassenerhalt'] },
      { tone: 'ruhig', say: ['Wir nehmen die Lage an. Jedes Spiel ist ein Endspiel.', 'Angst ist ein schlechter Ratgeber. Wir arbeiten.'], fx: { board: 2 } },
      { tone: 'fans', say: ['Jetzt brauchen wir jeden Einzelnen. Auf den Rängen und auf dem Platz.', 'Die Fans haben uns nie im Stich gelassen. Wir sie auch nicht.'], fx: { fans: 3, team: 1 }, head: ['Hilferuf an die Fans'] },
    ],
  },
  {
    id: 'erwartung', topic: 'tabelle', phase: 'pre',
    when: (f) => (f.pos && f.expected && f.pos > f.expected + 3 && (f.size ?? 0) > 0 ? 3 : 0),
    ask: [
      'Sie stehen auf Platz {platz}, das Ziel war ein anderes. Was ist schiefgelaufen?',
      'Ist das Saisonziel noch zu schaffen?',
    ],
    answers: [
      { tone: 'ruhig', say: ['Die Saison ist lang. Wir holen das auf.', 'Ziele werden im Mai abgerechnet.'], fx: { board: 1 } },
      { tone: 'druck', say: ['Wir sind unter unseren Möglichkeiten. Das muss sich ändern.', 'So wie bisher geht es nicht weiter.'], fx: { team: -2, board: 2, media: 2 } },
      { tone: 'weg', say: ['Die Ziele macht der Vorstand. Fragen Sie dort.', 'Ich schaue nicht auf Tabellen, ich schaue auf Leistung.'], fx: { board: -2, media: 3 }, head: ['{trainer} schiebt Verantwortung ab'] },
    ],
  },
  // ---------------------------------------------------------------- Anlässe
  {
    id: 'auftakt', topic: 'saison', phase: 'pre',
    when: (f) => (f.opener ? 8 : 0),
    ask: [
      'Die Saison geht los. Was ist Ihr Ziel?',
      'Wo landet {verein} in dieser Saison?',
      'Neue Saison, neues Glück. Was haben Sie sich vorgenommen?',
    ],
    answers: [
      { tone: 'demut', say: ['Besser als letztes Jahr. Mehr verspreche ich nicht.', 'Erst mal 40 Punkte. Dann sehen wir weiter.'], fx: { board: 1, media: -3 } },
      { tone: 'kampf', say: ['Wir wollen oben angreifen. Alles andere wäre zu wenig.', 'Ich will mit dieser Mannschaft etwas gewinnen. Dieses Jahr.'], fx: { fans: 4, team: 2, media: 6, board: 1 }, head: ['{trainer} will angreifen'] },
      { tone: 'fans', say: ['Ich will, dass die Leute gern ins Stadion kommen.', 'Fußball, auf den die Stadt stolz ist. Das ist mein Ziel.'], fx: { fans: 3 }, head: ['{trainer} verspricht Spektakel'] },
    ],
  },
  {
    id: 'pokal_ko', topic: 'wettbewerb', phase: 'pre',
    when: (f) => (f.comp === 'Pokal' && f.ko && !f.final ? 4 : 0),
    ask: [
      'Wie wichtig ist Ihnen der Pokal?',
      'Der Pokal hat eigene Gesetze. Haben Sie Angst vor einer Blamage?',
      'Spielen Sie im Pokal mit der besten Elf?',
    ],
    answers: [
      { tone: 'kampf', say: ['Der Pokal ist der kürzeste Weg nach Europa. Wir wollen ins Endspiel.', 'Wir spielen jedes Pokalspiel, als wäre es ein Finale.'], fx: { fans: 3, team: 1, claim: 'win' }, head: ['{trainer} will den Pokal'] },
      { tone: 'ruhig', say: ['Wir nehmen es ernst. Mehr gibt es nicht zu sagen.', 'Ein Spiel, neunzig Minuten. Vielleicht hundertzwanzig.'], fx: { board: 1 } },
      { tone: 'mahnung', say: ['Wer {gegner} unterschätzt, fliegt raus. Das habe ich der Mannschaft gesagt.', 'Blamieren kann man sich nur, wenn man es locker angeht.'], fx: { team: 2, media: -2 } },
    ],
  },
  {
    id: 'pokal_underdog', topic: 'gegner', phase: 'pre',
    when: (f) => (f.underdog ? 5 : 0),
    ask: [
      'Gegen {gegner} sind Sie klarer Favorit. Was kann schiefgehen?',
      'Für {gegner} ist es das Spiel des Jahrzehnts. Für Sie auch?',
    ],
    answers: [
      { tone: 'mahnung', say: ['Alles. Genau deshalb nehmen wir das ernst.', 'Solche Spiele hat man schon verloren. Nicht mit mir.'], fx: { team: 2 } },
      { tone: 'lob', say: ['Für die ist es ein Fest. Das gönne ich ihnen.', 'Großen Respekt vor dem, was die dort leisten.'], fx: { media: -4, fans: 1 } },
      { tone: 'kampf', say: ['Wir fahren hin, gewinnen und fahren heim.', 'Die dürfen sich auf ein volles Stadion freuen. Mehr nicht.'], fx: { fans: 2, rival: true, claim: 'win', media: 3 }, head: ['Arroganz vor dem Pokalspiel?'] },
    ],
  },
  {
    id: 'finale', topic: 'wettbewerb', phase: 'pre',
    when: (f) => (f.final ? 10 : 0),
    ask: [
      'Endspiel! Wie fühlen Sie sich?',
      'Was sagen Sie der Mannschaft vor dem Finale?',
      'Haben Sie schon einen Platz für den Pokal in der Vitrine?',
    ],
    answers: [
      { tone: 'stolz', say: ['Stolz. Auf die Mannschaft und auf diesen Verein.', 'Für solche Tage wird man Trainer.'], fx: { team: 3, fans: 2 }, head: ['{trainer}: „Für solche Tage wird man Trainer“'] },
      { tone: 'ruhig', say: ['Genießt den Tag. Und dann spielt Fußball wie immer.', 'Ich sage ihnen dasselbe wie jede Woche.'], fx: { team: 2 } },
      { tone: 'witz', say: ['Platz in der Vitrine? Ich habe vorsorglich schon abgestaubt.', 'Ich habe einen Anzug gekauft. Der muss sich lohnen.'], fx: { fans: 3, media: -4 }, react: ['Gelächter und Applaus.'], head: ['{trainer} hat schon abgestaubt'] },
    ],
  },
  {
    id: 'europa', topic: 'wettbewerb', phase: 'pre',
    when: (f) => (f.comp === 'Europapokal' ? 5 : 0),
    ask: [
      'Europapokal gegen {gegner}. Ein großer Abend für die Stadt?',
      'Was wissen Sie über {gegner}?',
      'Kann {verein} in Europa mithalten?',
    ],
    answers: [
      { tone: 'fans', say: ['Solche Abende vergisst man nie. Für die Fans und für uns.', 'Die Stadt hat sich das verdient.'], fx: { fans: 3 } },
      { tone: 'ruhig', say: ['Wir haben sie genau beobachtet. Wir sind vorbereitet.', 'Mehr, als denen lieb ist.'], fx: { team: 1, board: 1 } },
      { tone: 'stolz', say: ['Wir müssen uns vor niemandem verstecken. Auch nicht in Europa.', 'Europa soll uns kennenlernen.'], fx: { team: 2, fans: 2, claim: 'notlose' }, head: ['„Europa soll uns kennenlernen“'] },
    ],
  },
  // ---------------------------------------------------------------- Stimmung & Umfeld
  {
    id: 'pfiffe', topic: 'fans', phase: 'pre',
    when: (f) => (f.fanMood < 38 ? 4 : 0),
    ask: [
      'Beim letzten Heimspiel gab es Pfiffe. Verstehen Sie die Fans?',
      'Die Fans sind unzufrieden. Was sagen Sie ihnen?',
    ],
    answers: [
      { tone: 'demut', say: ['Ja. Sie haben Besseres verdient.', 'Jeder Pfiff ist berechtigt. Wir müssen liefern.'], fx: { fans: 3, team: -1 }, head: ['{trainer} gibt den Fans recht'] },
      { tone: 'druck', say: ['Pfiffe helfen keinem. Wir brauchen Unterstützung, keine Kritik.', 'Wer pfeift, hilft dem Gegner.'], fx: { fans: -3, team: 1, media: 3 }, react: ['Unruhe im Raum.'], head: ['{trainer} kritisiert die eigenen Fans'] },
      { tone: 'fans', say: ['Kommt am Samstag wieder. Wir zahlen das zurück.', 'Gebt uns noch eine Chance. Ich bitte darum.'], fx: { fans: 2, team: 1 } },
    ],
  },
  {
    id: 'medien', topic: 'medien', phase: 'pre',
    when: (f) => (f.mediaPressure > 65 ? 3 : 0),
    ask: [
      'Die Kritik in den Zeitungen wird lauter. Lesen Sie das?',
      'Fühlen Sie sich von den Medien fair behandelt?',
    ],
    answers: [
      { tone: 'witz', say: ['Ich lese nur noch den Wetterbericht. Der stimmt wenigstens manchmal.', 'Meine Frau liest mir die guten Stellen vor. Das geht schnell.'], fx: { media: -6, fans: 1 }, react: ['Selbst die Kritiker lachen.'], head: ['{trainer} nimmt es mit Humor'] },
      { tone: 'druck', say: ['Manche schreiben, bevor sie ein Spiel gesehen haben.', 'Kritik ja, Unsinn nein.'], fx: { media: 6, team: 1 }, react: ['Eisige Stille.'], head: ['{trainer} schießt gegen die Presse'] },
      { tone: 'ruhig', say: ['Kritik gehört dazu. Wir antworten auf dem Platz.', 'Das ist Ihr Job. Meiner ist ein anderer.'], fx: { media: -2, board: 1 } },
    ],
  },
  {
    id: 'heimstaerke', topic: 'ort', phase: 'pre',
    when: (f) => (f.home && !f.derby ? 1 : 0),
    ask: [
      'Wie wichtig ist der Heimvorteil gegen {gegner}?',
      'Was erwarten Sie von Ihrem Publikum?',
    ],
    answers: [
      { tone: 'fans', say: ['Unser Stadion ist unser zwölfter Mann. Das soll {gegner} spüren.', 'Zu Hause wollen wir die Fans mitreißen.'], fx: { fans: 2 } },
      { tone: 'ruhig', say: ['Heimvorteil hat man nur, wenn man gut spielt.', 'Der Rasen ist überall gleich lang.'], fx: { board: 1 } },
      { tone: 'kampf', say: ['Hier holt sich niemand Punkte. Niemand.', 'Bei uns zu Hause gibt es nichts zu holen.'], fx: { fans: 2, team: 1, claim: 'notlose' }, head: ['„Hier holt niemand Punkte“'] },
    ],
  },
  {
    id: 'auswaerts', topic: 'ort', phase: 'pre',
    when: (f) => (f.home === false && !f.derby ? 1 : 0),
    ask: [
      'Auswärts in {gstadt}. Was erwartet Sie dort?',
      'Sie fahren nach {gstadt}. Mit welchem Ziel?',
    ],
    answers: [
      { tone: 'ruhig', say: ['Ein unangenehmer Gegner. Wir sind vorbereitet.', 'Wir fahren hin, um zu punkten.'], fx: { board: 1 } },
      { tone: 'kampf', say: ['Wir nehmen die drei Punkte mit nach Hause.', 'Wir fahren nicht zum Sightseeing nach {gstadt}.'], fx: { team: 2, fans: 1, claim: 'win' } },
      { tone: 'witz', say: ['Gutes Essen, schöner Rasen. Und hoffentlich ein Sieg.', 'Ich hoffe auf wenig Stau und viele Tore.'], fx: { fans: 1, media: -3 } },
    ],
  },
];
