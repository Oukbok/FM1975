// =============================================================================
// Kommentarzeilen der Pokalauslosung (Grammatik wie im Textmodus, grammar.ts).
// Slots: {h} Heimverein, {a} Gastverein, {n} gezogener Verein, {me} dein Verein,
// {round} Rundenname, {round_n} mit Artikel (die 1. Hauptrunde / das Achtelfinale), {round_g} Genitiv, {venue} Ort.
// Gruppen/Ligaphase: {grp} Gruppenname, {mates} bisherige Gruppengegner, {cnt} Zahl der Gegner, {big} stärkster Gegner.
// Flags: cup (Landespokal), home_small (Heimverein ist der Außenseiter).
// Je Szene und Epoche mindestens zehn Varianten (Wunsch Pascal 12/2026, Prüfung tests/ticker-variants-test.ts).
// =============================================================================
import type { Grammar } from './grammar';

export const DRAW_TEXT: Grammar = {
  intro: [
    '@-1989 ?cup Guten Abend aus dem Studio. Gleich wird {round_n} gelost – die Kugeln liegen im Topf.',
    '@1990-2016 ?cup Willkommen zur Auslosung {round_g}. Der Ziehungsleiter prüft die Töpfe.',
    '@2017- ?cup Live aus dem {venue}: {round_n} wird ausgelost.',
    '@-1989 !cup In {venue} kommt die Kommission zusammen. Die Kugeln für {round_n} sind vorbereitet.',
    '@1990-1997 !cup Auslosung in {venue}. Die Vertreter der Vereine sitzen im Saal.',
    '@1998- !cup Großer Abend in {venue}: {round_n} wird gelost.',
    '@-1989 Die Herren vom Verband haben Platz genommen, ein Notar wacht über die Kugeln.',
    '@1990- Die Kameras sind auf die Glasschalen gerichtet – gleich geht es los.',
    'Die Lostrommel steht bereit, gleich wird {round_n} gelost.',
    'Spannung vor der Ziehung: Wer bekommt welchen Gegner?',
    'Gleich steht fest, wer in dieser Runde auf wen trifft.',
    'Die Kugeln sind gemischt, die Auslosung {round_g} kann beginnen.',
    'Alle Namen liegen im Topf. Jetzt wird es ernst.',
    'In wenigen Minuten wissen die Vereine, wohin die Reise geht.',
    'Hoffen auf ein Heimspiel, bangen vor dem großen Namen – die Auslosung beginnt.',
    'Die Losfee nimmt Platz, gleich wird {round_n} gezogen.',
  ],
  first: [
    'Die erste Kugel: {n}.', 'Gezogen: {n}.', '{n} kommt aus dem Topf.', 'Nächste Kugel – {n}.',
    'Die Losfee greift hinein … {n}.', '@1998- Auf dem Zettel steht: {n}.', 'Es ist {n}.',
    'Heraus kommt {n}.', 'Die Kugel wird geöffnet: {n}.', 'Ein kurzes Rühren im Topf – {n}.', 'Der nächste Name: {n}.',
  ],
  pair: [
    '{h} gegen {a}.', '{h} empfängt {a}.', '{a} muss zu {h}.', 'Das ergibt {h} gegen {a}.',
    'Also: {h} gegen {a}.', '{h} hat Heimrecht gegen {a}.', 'Die Paarung lautet {h} gegen {a}.', '{a} reist zu {h}.',
    'Damit spielt {h} zu Hause gegen {a}.', 'Der Gegner von {h} heißt {a}.',
  ],
  big: [
    'Ein Kracher!', 'Da ist sie, die Wunschpaarung der Zuschauer.', 'Ein Duell zweier Großer – schon in dieser Runde.', 'Das wird ein Fest.',
    'Das Spiel der Runde!', 'Ein vorgezogenes Endspiel.', 'Diese Paarung hätte man eher im Finale erwartet.',
    'Das Stadion dürfte jetzt schon ausverkauft sein.', 'Da wird man in beiden Städten von nichts anderem reden.', 'Schade, dass einer der beiden schon jetzt rausfliegt.',
  ],
  david: [
    'David gegen Goliath.', 'Der Außenseiter darf vom großen Abend träumen.', '?home_small Das kleine Stadion wird aus allen Nähten platzen.',
    'Der Kleine gegen den Großen.', 'Für den Außenseiter ist es das Spiel des Jahres.', 'Ein ungleiches Duell – auf dem Papier.',
    'Die Favoritenrolle ist klar verteilt.', 'Da träumt eine ganze Stadt von der Überraschung.', 'Eine Pflichtaufgabe für den Favoriten – oder doch mehr?',
    'Der Außenseiter hat nichts zu verlieren.', 'Solche Spiele schreiben manchmal Geschichte.',
  ],
  amateur_home: [
    'Der Amateurverein hat Heimrecht.', 'Nach der Regel spielt der Amateur zu Hause.', 'Heimrecht für den Amateur – so will es die Regel.',
    'Der Amateur darf seinen Gegner zu Hause empfangen.', 'Heimspiel für den Amateurverein, die Regel macht es möglich.', 'Der unterklassige Verein bekommt das Heimrecht.',
    'Gespielt wird beim Amateur, so sieht es die Regel vor.', 'Die Regel sagt: Heimrecht für den Kleinen.', 'Das Heimrecht wechselt zum Amateurverein.',
    'Der Favorit muss auswärts antreten – beim Amateur.',
  ],
  derby: [
    'Ein Derby!', 'Nachbarschaftsduell – da kennt man sich.', 'Ein Derby im Pokal, besser geht es nicht.', 'Da ist die halbe Stadt in Aufruhr.',
    'Die Fans beider Vereine haben nur noch ein Thema.', 'Nachbarn unter sich.', 'Ein Duell um die Vorherrschaft in der Region.',
    'Kurze Anreise, große Gefühle.', 'Ein Derby – da gelten eigene Gesetze.', 'Das wird eine heiße Partie vor der Haustür.',
  ],
  german_duel: [
    'Ein Duell zweier Vereine aus demselben Land.', 'Zwei Vereine aus einem Land – erst jetzt, wo der Länderschutz fällt.', 'Man kennt sich aus der Heimat.',
    'Ein Wiedersehen zweier alter Bekannter.', 'Landsleute unter sich.', 'Ein Duell, das es sonst nur in der Meisterschaft gibt.',
    'Für die Fans geht es diesmal nicht über die Grenze.', 'Ein Landesduell auf internationaler Bühne.', 'Kein Flug ins Ausland für die Anhänger.',
    'Zwei Vereine, die sich bestens kennen.',
  ],
  rejected: [
    'Gleiches Land – die Kugel geht zurück in den Topf.', 'Länderschutz: {n} wartet auf die nächste Paarung.',
    'Das geht nicht: {n} darf in dieser Runde nicht gegen einen Verein aus dem eigenen Land spielen.', '{n} kommt zurück in den Topf – Länderschutz.',
    'Die Regel greift: {n} muss noch einmal warten.', 'Kein Landesduell in dieser Runde – {n} wird zurückgelegt.', '{n} passt nicht zu diesem Gegner, die Kugel wandert zurück.',
    'Zurück in den Topf mit {n}. So will es die Regel.', 'Gleiches Land, also ungültig – {n} wird später neu gezogen.', 'Der Ziehungsleiter schüttelt den Kopf: {n} geht zurück.',
  ],
  mine_first: [
    'Und da ist er: {me}!', 'Jetzt wird es ernst – {me} ist gezogen.', '{me}! Jetzt der Gegner …',
    '{me} ist dran – jetzt bitte ein gutes Los.', 'Da ist die Kugel mit {me}.', 'Die Spannung steigt: {me}!',
    'Gezogen: {me}. Wer wird der Gegner?', '{me} kommt aus dem Topf – jetzt wird es spannend.', 'Achtung, {me} ist gezogen!', 'Jetzt geht es um {me}.',
  ],
  mine_pair_good: [
    'Eine lösbare Aufgabe für {me}.', 'Damit kann man leben.', 'Glück gehabt – das ist machbar.',
    'Das hätte schlimmer kommen können.', 'Ein Los, mit dem {me} zufrieden sein kann.', 'Auf dem Papier eine klare Sache für {me}.',
    'Da darf man sich schon auf die nächste Runde freuen.', 'Ein machbarer Gegner – jetzt bloß nicht unterschätzen.', 'Erleichterung bei {me}.',
    'Das ist ein Gegner, den man schlagen muss.',
  ],
  mine_pair_hard: [
    'Schweres Los für {me}.', 'Da hat {me} nicht gerade Glück gehabt.', 'Das wird ein ganz harter Brocken.',
    'Ausgerechnet dieser Gegner.', 'Da braucht {me} einen ganz großen Tag.', 'Ein Los zum Vergessen – oder die Chance auf die Sensation.',
    'Das ist einer der dicksten Brocken im Topf.', 'Bei {me} wird erst einmal geschluckt.', 'Wer weiterkommen will, muss auch die Großen schlagen.',
    'Ein Hammerlos für {me}.',
  ],
  mine_pair_even: [
    'Eine offene Partie.', 'Auf Augenhöhe – da entscheidet die Tagesform.', 'Ein Gegner auf Augenhöhe für {me}.',
    'Das kann in beide Richtungen gehen.', 'Fünfzig zu fünfzig, würde man sagen.', 'Kein Wunschlos, aber auch kein Albtraum.',
    'Hier entscheiden die Kleinigkeiten.', 'Ein Duell, das spannend werden dürfte.', 'Da ist alles möglich.', 'Mit einem guten Tag ist das zu schaffen.',
  ],
  end: [
    'Damit ist {round_n} komplett.', 'Alle Paarungen stehen fest.', 'Das war die Auslosung {round_g}.',
    'Die Auslosung ist beendet.', 'Das waren alle Kugeln.', 'Jetzt kennen alle Vereine ihren Gegner.',
    'Die Lose sind gezogen – die Planungen können beginnen.', 'Die Töpfe sind leer.', 'Schluss der Ziehung, die Paarungen stehen.',
    'Das war es – jetzt beginnt das Rechnen und Hoffen.',
  ],
  // --- Gruppen- und Ligaphasen-Auslosung ------------------------------------
  group_mine: [
    '{n} – dein Verein kommt in Gruppe {grp}, zu {mates}.', '{n} landet in Gruppe {grp}. Dort warten schon {mates}.',
    'Gruppe {grp} für {n}, mit {mates}.', 'Da ist {n}: Gruppe {grp}, die Gegner bisher {mates}.',
    '{n} zieht in Gruppe {grp} ein – zu {mates}.', 'Dein Verein {n} spielt in Gruppe {grp} gegen {mates}.',
    'Jetzt ist es klar: {n} trifft in Gruppe {grp} auf {mates}.', 'Gruppe {grp}! {n} bekommt es mit {mates} zu tun.',
    '{n} wird in Gruppe {grp} gelost, dort stehen schon {mates}.', 'Die Kugel mit {n} – Gruppe {grp}, zusammen mit {mates}.',
  ],
  group_mine_open: [
    '{n} – dein Verein kommt in Gruppe {grp}.', '{n} eröffnet Gruppe {grp}. Wer kommt dazu?', 'Gruppe {grp} für {n} – noch ist sie leer.',
    'Da ist {n}: Gruppe {grp}. Die Gegner folgen.', '{n} ist der erste Name in Gruppe {grp}.', 'Dein Verein {n} steht in Gruppe {grp}, die Gegner werden noch gezogen.',
    '{n} landet in Gruppe {grp}. Jetzt bitte gnädige Lose.', 'Gruppe {grp}! {n} wartet auf die Gegner.', '{n} kommt in Gruppe {grp} – der Rest ist noch offen.',
    'Die Kugel mit {n}: Gruppe {grp}.',
  ],
  group_rival: [
    '{n} kommt in Gruppe {grp} – ein Gegner für {me}.', '{n} in Gruppe {grp}, damit trifft {me} auf {n}.', 'Gruppe {grp}: {n} wird ein Gegner von {me}.',
    '{me} bekommt Gesellschaft: {n} in Gruppe {grp}.', '{n} landet in Gruppe {grp} – {me} weiß jetzt, gegen wen es geht.', 'Der nächste Gegner für {me}: {n}, Gruppe {grp}.',
    '{n} zu {me} in Gruppe {grp}.', 'Gruppe {grp} füllt sich: {n} trifft auf {me}.', 'Für {me} kommt {n} in die Gruppe.',
    '{n} – Gruppe {grp}. Das wird ein Duell mit {me}.',
  ],
  group_hard: [
    '{n} in Gruppe {grp} – das wird eine schwere Gruppe.', '{n} kommt in Gruppe {grp}. Dort wird es eng.', 'Gruppe {grp} wird zur Todesgruppe: {n} kommt dazu.',
    '{n} in Gruppe {grp} – da treffen Schwergewichte aufeinander.', 'Gruppe {grp} bekommt {n}. Was für eine Gruppe!', '{n} landet in Gruppe {grp} – eine Gruppe ohne leichte Spiele.',
    'Auch {n} in Gruppe {grp}. Einer der Großen wird scheitern.', '{n} zu den Großen in Gruppe {grp}.', 'Gruppe {grp} mit {n} – das ist die stärkste Gruppe.',
    '{n} kommt in Gruppe {grp}, und die Zuschauer staunen.',
  ],
  group_plain: [
    '{n} kommt in Gruppe {grp}.', '{n} – Gruppe {grp}.', 'Gruppe {grp} für {n}.', '{n} landet in Gruppe {grp}.',
    'Die nächste Kugel: {n}, Gruppe {grp}.', '{n} wird Gruppe {grp} zugelost.', 'In Gruppe {grp} spielt {n}.',
    '{n} geht in Gruppe {grp}.', 'Gruppe {grp} bekommt {n}.', 'Gezogen: {n}, Gruppe {grp}.',
  ],
  league_mine: [
    '{n} – dein Verein. {cnt} Gegner, der stärkste: {big}.', '{n} ist gezogen: {cnt} Gegner, darunter {big}.', 'Dein Verein {n} bekommt {cnt} Gegner – der dickste Brocken heißt {big}.',
    'Jetzt {n}: {cnt} Spiele, und {big} ist dabei.', '{n} kennt den Spielplan der Ligaphase: {cnt} Gegner, angeführt von {big}.', 'Die Lose für {n}: {cnt} Gegner, der größte Name {big}.',
    '{n}! {cnt} Gegner, das Topspiel gegen {big}.', 'Für {n} geht es gegen {cnt} Vereine – auch gegen {big}.', '{n} bekommt {big} und noch einige andere, insgesamt {cnt} Gegner.',
    'Da ist {n}: {cnt} Gegner, der härteste {big}.',
  ],
  league_plain: [
    '{n}: {cnt} Gegner, darunter {big}.', '{n} bekommt {cnt} Gegner, unter anderem {big}.', 'Für {n} stehen {cnt} Gegner fest, der stärkste ist {big}.',
    '{n} – {cnt} Gegner, mit dabei {big}.', 'Die Gegner von {n}: {cnt} an der Zahl, angeführt von {big}.', '{n} trifft unter anderem auf {big}.',
    '{n}: {cnt} Gegner, das schwerste Los {big}.', 'Gezogen für {n}: {cnt} Gegner, darunter {big}.', '{n} spielt gegen {cnt} Vereine, auch gegen {big}.',
    '{n} – {big} ist der größte Name unter den Gegnern.',
  ],
};
