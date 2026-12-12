// =============================================================================
// Weitere Varianten zu situations.ts (Wunsch Pascal 12/2026: je Szene mindestens
// zehn realistische Varianten). Wird in narrator.ts über `withMore` angehängt –
// gleiche Slots und Bedingungen wie im Grundbestand.
// =============================================================================
import type { Grammar } from './grammar';

export const SITUATIONS_MORE: Grammar = {
  // Jedes Foul steht seit 12/2026 im Ticker (Statistik = Ticker) – deshalb viele kurze Varianten.
  foul: [
    'Pfiff – {p} hat {d} gelegt.', '{p} trifft {d} am Knöchel. Foul.', 'Da war das Bein von {p} im Weg. {d} geht zu Boden.',
    '{p} springt in {d} hinein. Der Schiedsrichter pfeift.', 'Foulspiel {p}, {d} reibt sich das Schienbein.', '{p} zupft an {d}. Pfiff.',
    '{d} wird von {p} umgerissen.', 'Unnötig von {p}: Foul an {d} an der Mittellinie.', '{p} klammert, der Pfiff kommt sofort.',
    'Schubser von {p} gegen {d} – Freistoß.', '{p} reklamiert, aber das war ein Foul an {d}.', '{p} geht zu ungestüm in den Zweikampf mit {d}.',
    'Ein Stoß in den Rücken von {d} – Foul {p}.', '{p} hakt bei {d} ein. Der Unparteiische hat es gesehen.', '{d} wird gefoult, {p} entschuldigt sich.',
    'Auf Kniehöhe – {p} erwischt {d}.', '{p} läuft {d} in die Hacken.', 'Wieder ein Foul, diesmal {p} an {d}.',
    '{p} mit vollem Körpereinsatz gegen {d}. Zu viel, sagt der Schiedsrichter.', 'Freistoß für {o}: {p} hatte {d} festgehalten.',
    '@-1991 {p} tritt {d} von hinten in die Beine.', '@1992- {p} zieht das taktische Foul gegen {d}.',
    '?derby Hitzig: {p} gegen {d}, der Schiedsrichter muss pfeifen.',
  ],
  offside: [
    'Die Fahne ist oben, {p} startet zu früh.', 'Abseits – {o} hat die Linie gut gehalten.',
  ],
  corner_cleared: [
    'Der Kopfball geht weit weg, {o} atmet durch.', 'Am kurzen Pfosten verlängert – ins Leere.', '{k} faustet die Ecke aus der Gefahrenzone.',
  ],

  // --- Fouls & Karten --------------------------------------------------------
  foul_danger: [
    '{p} rauscht {d} in die Beine, zwanzig Meter vor dem Tor. Freistoß in guter Position.', 'Gefährliche Freistoßposition: {p} reißt {d} um.',
    '{d} zieht nach innen und wird von {p} gelegt. Das riecht nach Gefahr.', '{p} weiß sich nicht anders zu helfen – Foul an {d} am Strafraum.',
    'Freistoß halbrechts, knapp vor dem Sechzehner: {p} hält {d} fest.',
  ],
  // Misslungenes Tackling im Dribbling (engine/match/attack.ts `dribbling`): Fuß am Mann statt am Ball.
  foul_tackle: [
    '{p} grätscht nach dem Ball – und erwischt nur {d}. Foul.', '{p} kommt zu spät, der Ball ist weg, {d} liegt am Boden.',
    'Das Tackling von {p} geht daneben: Er trifft {d} am Knöchel.', '{p} spitzelt am Ball vorbei und an das Bein von {d}. Pfiff.',
    '{d} legt sich den Ball vor, {p} geht rein – und trifft nur den Mann.', 'Unglücklich getimt: {p} räumt {d} samt Ball ab. Freistoß.',
    '{p} will den Ball spielen, doch {d} ist schneller. Foul.', 'Aus vollem Lauf grätscht {p} – zu spät, {d} fliegt durch die Luft.',
    '{p} geht mit gestrecktem Bein in den Zweikampf, {d} hat den Ball schon weggespielt.', 'Der Versuch von {p}, den Ball zu erobern, endet an der Wade von {d}.',
    '{p} rutscht in {d} hinein. Der Schiedsrichter pfeift sofort.', '@-1989 Eine Blutgrätsche von {p} gegen {d} – Freistoß.',
  ],
  penalty_call: [
    '{d} geht im Strafraum zu Boden – und der Schiedsrichter pfeift! Elfmeter!', '{p} trifft nur den Mann, nicht den Ball. Strafstoß!',
    'Klarer Fall: {p} tritt {d} im Strafraum in die Hacken. Elfmeter!',
    '@-2016 Der Pfiff ist hart, aber er kommt: Strafstoß nach Foul von {p} an {d}.',
    '{p} kommt im Sechzehner gegen {d} einen Schritt zu spät – der Schiedsrichter zeigt auf den Punkt!',
  ],
  stat_line: [
    'Ecken bisher: {corners}.', '@1992- Der Ballbesitz spricht für {t}: {poss} Prozent.', '@1998- Zweikampfquote {t}: {duels} Prozent.',
    '@2016- Die erwarteten Tore: {xg_h} zu {xg_a}.',
  ],
  yellow: ['Ein taktisches Foul, das gibt Gelb für {p}.'],
  yellowRed: [
    '{p} kann sich die zweite Gelbe nicht verkneifen – Gelb-Rot!', 'Unnötig! {p} ist schon verwarnt und foult wieder. Gelb-Rot.',
    'Der Schiedsrichter greift zweimal in die Tasche: Gelb, dann Rot für {p}.', '{p} muss vorzeitig duschen – Gelb-Rot.',
    'Die zweite Verwarnung für {p}, und das bedeutet: Feierabend.', 'Gelb-Rot gegen {p}. Sein Trainer schlägt die Hände über dem Kopf zusammen.',
  ],
  red: [
    'Das hat mit Fußball nichts mehr zu tun – Rot für {p}.', 'Der Schiedsrichter zögert keine Sekunde: Rot für {p}!',
    '{p} sieht Rot und muss den Platz verlassen.', 'Brutales Einsteigen, Rote Karte für {p}!',
  ],
  red_after: [
    '{tn} wird sich neu sortieren müssen.', 'Jetzt wird es schwer für {t}.', '{o} hat jetzt einen Mann mehr – das muss man nutzen.',
    'Der Trainer von {t} ruft seine Spieler zusammen, die Ordnung muss neu her.', 'Zehn gegen elf – {tn} rückt enger zusammen.',
    '?gegner Der Gegner ist dezimiert – deine Chance!',
  ],

  // --- Verletzungen ---------------------------------------------------------
  injury: ['{p} verletzt sich bei der Landung und winkt sofort zur Bank.'],
  injury_on: [
    '{p} läuft sich an der Seitenlinie kurz ein und darf wieder mitmachen.', 'Ein Verband, ein paar Schritte – {p} ist zurück im Spiel.',
    'Glück gehabt: {p} kann weitermachen.', '{p} humpelt noch etwas, aber er spielt weiter.', 'Der Arzt gibt das Okay, {p} ist wieder dabei.',
    '{p} schüttelt das Bein aus und läuft wieder an.', '@-1989 Eisspray drauf, und weiter geht es für {p}.',
    '{p} beißt sich durch. Mal sehen, wie lange das gut geht.',
  ],
  injury_off: [
    '{p} wird auf der Trage hinausgebracht.', 'Für {p} ist das Spiel vorzeitig beendet.', '{p} schüttelt den Kopf – es geht nicht mehr.',
    '{p} humpelt gestützt vom Platz.', 'Der Arzt winkt ab: {p} muss raus.', 'Bitter für {p}, er muss das Feld verlassen.',
  ],

  // --- Wechsel --------------------------------------------------------------
  sub: [
    '{tn} tauscht: Für {d} ist Feierabend, {p} darf ran.', 'Personalwechsel bei {t}: {p} kommt, {d} geht.',
    '{d} klatscht {p} ab, der Wechsel ist vollzogen.', '{p} kommt neu ins Spiel und ersetzt {d}.',
  ],
  sub_reason_muede: [
    '{d} kann das Tempo nicht mehr mitgehen.', '{d} hat alles gegeben, jetzt ist der Tank leer.', 'Bei {d} geht nichts mehr.',
    '{d} hat sich müde gelaufen.', 'Bei {d} deuten sich Krämpfe an.', '{d} schleppt sich nur noch über den Platz.',
  ],
  sub_reason_taktik: [
    '{tn} stellt personell um.', 'Ein neuer Plan für die nächsten Minuten.', 'Der Trainer will etwas verändern.', '{p} soll frischen Wind bringen.',
  ],
  sub_reason_verletzt: [
    '{d} ist verletzt.', 'Für {d} geht es nach dem Zusammenprall nicht weiter.', '{d} hat Schmerzen, er muss raus.',
    '{d} wird an der Seitenlinie weiter behandelt.', 'Die Verletzung von {d} lässt keine andere Wahl.', 'Der Arzt nimmt {d} aus dem Spiel.',
    '{d} hält sich beim Hinausgehen den Oberschenkel.', 'Ein erzwungener Wechsel: {d} ist angeschlagen.', '{d} humpelt zur Bank.',
  ],
  sub_reason_torwart: [
    'Ein Torwartwechsel – {p} kommt kalt ins Spiel.', '{p} streift sich die Handschuhe über, jetzt ist er gefragt.',
    'Der Ersatzkeeper {p} betritt den Platz.', 'Jetzt muss {p} zwischen die Pfosten.', 'Für {p} wird es ernst: Er muss ins Tor.',
    '{p} kommt ins Tor – ohne Aufwärmen, das ist hart.', 'Die Nummer zwei ist gefragt: {p}.', '{p} übernimmt im Kasten.',
    'Torwarttausch bei {t}: {p} ist jetzt drin.',
  ],

  // --- Ausrichtung ---------------------------------------------------------
  ment_up: [
    '{tn} rückt auf, die Abwehr steht jetzt an der Mittellinie.', '{tn} geht mehr Risiko.', 'Jetzt wird es offensiver bei {t}.',
    'Der Trainer von {t} schickt seine Spieler nach vorn.', '{tn} spielt jetzt auf Sieg.', 'Mehr Leute im Angriff bei {t}.',
  ],
  ment_down: [
    '{tn} schaltet einen Gang zurück.', '{tn} zieht sich in die eigene Hälfte zurück.', 'Die Devise bei {t}: erst mal sicher stehen.',
    '{tn} stellt sich hinten rein.', 'Der Trainer von {t} gibt das Zeichen: Rückzug.', '{tn} spielt jetzt auf Halten.',
  ],
  ment_zero: [
    '{tn} spielt wieder ausgeglichen.', 'Der Trainer von {t} nimmt das Risiko wieder heraus.', '{tn} findet zurück zur gewohnten Ordnung.',
    'Weder Sturm noch Bollwerk: {tn} stellt wieder normal ein.', 'Bei {t} geht es wieder geordnet zu.', '{tn} geht zur alten Ausrichtung zurück.',
    'Der Trainer von {t} beruhigt seine Elf, es geht normal weiter.', '{tn} kehrt zum Matchplan zurück.', 'Die Mannschaft von {t} sortiert sich in ihrer Grundordnung.',
  ],

  // --- Zurufe (eigene Elf) -------------------------------------------------
  shout_druck: [
    'Du stehst an der Linie und winkst nach vorn: „Raus da!“', '„Draufgehen!“, schallt es von der Bank.', 'Du forderst Tempo: „Schneller nach vorne spielen!“',
    'Du peitschst die Mannschaft nach vorn.', '„Wir wollen das Tor!“, rufst du aufs Feld.', 'Du ballst die Faust und zeigst Richtung gegnerisches Tor.',
    '„Jetzt oder nie!“, brüllst du.',
  ],
  shout_ruhe: [
    '„Geduld!“, rufst du deinen Spielern zu.', 'Du gibst das Zeichen: Ball halten, nicht hetzen.', '„Kein Risiko jetzt!“, rufst du.',
    'Du drückst mit den Händen die Luft nach unten: Ruhig bleiben.', '„Lasst den Ball laufen!“', 'Du deutest auf die Uhr: „Wir haben Zeit!“',
    '„Nicht hektisch werden!“, rufst du aufs Feld.',
  ],
  shout_kompakt: [
    '„Enger zusammen!“, rufst du deiner Abwehr zu.', 'Du zeigst auf die Lücken: „Zumachen!“', '„Die Mitte dicht!“, rufst du.',
    'Du winkst die Außen zurück: „Hinten helfen!“', '„Abstand halten zwischen den Reihen!“', 'Du rufst: „Keiner geht raus, bleibt zusammen!“',
    '„Hinten nichts zulassen!“',
  ],
  shout_fluegel: [
    '„Geht über außen!“, rufst du.', 'Du ruderst mit den Armen: „Breite! Breite!“', '„Flanken!“, schallt es von der Seitenlinie.',
    '„Die Seiten nutzen!“', 'Du zeigst auf die freie Außenbahn.', '„Bis zur Grundlinie und rein damit!“, rufst du.',
    'Du schickst deine Außen nach vorn: „Hinterlaufen!“', '„Das Spiel breit machen!“',
  ],
  shout_konzentration: [
    'Du tippst dir an die Stirn: „Kopf einschalten!“', '„Aufpassen, keine leichten Fehler!“', '„Konzentriert bleiben, Männer!“',
    'Du hebst den Zeigefinger: „Wach sein!“', '„Jeder Ball zählt jetzt!“', 'Du rufst deiner Abwehr zu: „Sortieren, Augen auf!“',
    '„Nicht abschalten!“', '„Fokus, Leute!“',
  ],
  shout_zweikampf: [
    '„Härter rein!“, rufst du.', 'Du forderst: „Kein Ball verloren geben!“', '„Mann gegen Mann – gewinnt eure Duelle!“',
    '„Zeigt Biss!“, rufst du aufs Feld.', 'Du ballst die Faust: „Dagegen! Dagegen!“', '„Nicht zurückziehen, rein in die Zweikämpfe!“',
    '„Wir müssen giftiger sein!“', '„Jeder Zweikampf wird angenommen!“',
  ],
  shout_pressen: [
    '„Früh draufgehen! Die sollen keine Luft kriegen!“, rufst du.', 'Du zeigst nach vorn: „Schon vorne stören!“', '„Anlaufen! Sofort anlaufen!“',
    'Du treibst deine Stürmer an: „Den Aufbau zustellen!“', '„Nicht warten – hoch attackieren!“', 'Du klatschst laut: „Pressing, Männer!“',
    '„Lasst sie nicht in Ruhe aufbauen!“',
    'Du läufst an der Linie mit und zeigst auf den Ballführenden: „Hin da, zu zweit!“', '„Nicht zurückweichen, vorne draufbleiben!“, rufst du.', 'Du winkst deine Spitzen nach vorn: „Den Torwart stören!“',
  ],
  shout_tempo: [
    '„Tempo! Schneller spielen!“, rufst du.', 'Du wirbelst mit den Armen: „Schnell umschalten!“', '„Nicht so viel halten, direkt spielen!“',
    'Du forderst: „Mehr Tempo im Spiel!“', '„Zack, zack – den Ball schneller machen!“', 'Du drehst die Hand im Kreis: „Schneller!“',
    '„Weiter, weiter, nicht stehen bleiben!“, rufst du.', 'Du klatschst in die Hände: „Den Ball laufen lassen, aber flott!“', '„Schnell nach vorn, bevor die sich sortieren!“', 'Du zeigst nach vorn: „Direkt in die Spitze!“',
  ],
  shout_zeit: [
    'Du zeigst auf die Uhr: „Ruhig, wir haben, was wir wollen!“', '„Lasst den Gegner laufen!“, rufst du.', 'Du gibst das Zeichen: Ball halten, Zeit runterspielen.',
    '„Kein Risiko mehr, Ball in den eigenen Reihen!“', 'Du winkst ab: „Langsam machen!“', '„Wir müssen nichts mehr – Zeit runter!“',
    '„Hinten sicher, nichts mehr anbrennen lassen!“, rufst du.', 'Du klopfst dir auf das Handgelenk: „Die Uhr läuft für uns!“', '„Ball in den eigenen Reihen halten!“, schallt es von der Bank.', 'Du winkst ab, als einer nach vorn will: „Bleib da, wir halten das!“',
  ],
  shout_ruhig: [
    '„Ruhig bleiben, keine dummen Fouls!“, rufst du.', 'Du hebst beschwichtigend die Hände: „Nerven behalten!“', '„Nicht provozieren lassen!“',
    'Du rufst deinen Verteidigern zu: „Stehen bleiben, nicht reingrätschen!“', '„Keine Karten jetzt!“', 'Du winkst ab: „Kühlen Kopf bewahren!“',
    '„Nicht meckern, weiterspielen!“, rufst du.', 'Du legst den Finger auf die Lippen und deutest auf den Schiedsrichter: Ruhe.', '„Lass dich nicht reizen!“, rufst du deinem Verteidiger zu.', 'Du drückst beide Hände nach unten: „Kein Theater jetzt!“',
  ],
  shout_kopfhoch: [
    '„Kopf hoch! Das Spiel ist noch nicht vorbei!“, rufst du.', 'Du klatschst aufmunternd: „Weiter, Männer, weiter!“', '„Nicht hängen lassen!“',
    'Du reckst die Faust: „Wir kommen zurück!“', '„Auf geht\'s, da geht noch was!“', 'Du rufst: „Das holen wir uns wieder!“',
    '„Weiterspielen, das Tor kommt noch!“, rufst du.', 'Du klatschst laut Beifall für den letzten Angriff: „Genau so!“', '„Noch ist alles drin!“, rufst du aufs Feld.', 'Du zeigst auf die Uhr: „Viel Zeit, Männer, ruhig weiter!“',
  ],
  shout_allesvorn: [
    'Du schickst alle nach vorn: „Alles oder nichts!“', '„Raus, raus, raus! Alles nach vorne!“', 'Du winkst deine Abwehr nach vorn: „Mit aufrücken!“',
    '„Jetzt alles riskieren!“, brüllst du.', 'Du reißt die Arme hoch: „Angriff! Alle!“', '„Hinten egal – wir brauchen das Tor!“',
    'Du schickst auch den letzten Verteidiger nach vorn: „Mit rein in den Strafraum!“', '„Hohe Bälle, alles in den Strafraum!“, rufst du.', 'Du stehst ganz vorn an der Seitenlinie und winkst wild nach vorn.', '„Jetzt zählt nur noch das Tor!“, brüllst du aufs Feld.',
  ],
  shout_zuendet: [
    'Die Spieler klatschen sich ab und ziehen an.', 'Man sieht, wie die Elf sofort umsetzt, was du willst.', 'Ein Ruck geht durch die Mannschaft.',
    'Der Zuruf kommt genau zur richtigen Zeit.', 'Die Spieler nicken entschlossen.', 'Die Botschaft ist angekommen – die Mannschaft reagiert.',
    'Der Kapitän reckt den Daumen. Verstanden.',
  ],
  shout_stumpf: [
    'Kaum einer schaut noch zur Bank.', 'Die Spieler haben es schon so oft gehört, dass sie kaum reagieren.', 'Dein Zuruf verhallt.',
    'Nur ein müdes Kopfnicken vom Kapitän.', 'Die Mannschaft reagiert nicht mehr auf das ewig Gleiche.', 'Der Zuruf geht im Lärm unter.',
    'Wenig Wirkung – die Spieler sind mit sich selbst beschäftigt.', 'Ein Achselzucken auf dem Platz. Einmal zu oft gehört.',
  ],
  shout_normal: [
    'Die Spieler nehmen es zur Kenntnis.', 'Ein kurzes Nicken auf dem Platz.', 'Der Kapitän gibt die Anweisung weiter.',
    'Angekommen – mal sehen, ob es wirkt.', 'Die Spieler haben dich gehört.', 'Ein Daumen hoch vom Kapitän.',
    'Die Abwehrspieler schauen kurz zur Bank und nicken.', 'Verstanden. Die Mannschaft stellt sich darauf ein.',
  ],

  talk_gut: [
    'Die Kabinentür geht auf – deine Elf kommt mit breiter Brust heraus.', 'Die Spieler klatschen sich auf dem Weg zum Feld ab. Das ist die richtige Ansprache.',
    'Man merkt sofort: Die Mannschaft ist heiß auf die zweite Hälfte.', 'Deine Worte haben gezündet, die Spieler wirken wie ausgewechselt.',
    'Mit Wut im Bauch zurück aufs Feld – genau so willst du es.', 'Die Ansprache trifft den Nerv. Die Spieler wollen jetzt.',
    'Konzentriert und entschlossen kommt deine Elf aus der Kabine.', 'Der Kapitän sammelt die Mannschaft noch einmal im Kreis. Die Botschaft ist angekommen.',
  ],
  talk_neutral: [
    'Die Spieler nehmen die Hinweise auf. Viel ändert sich nicht.', 'Eine ruhige Pause. Die Spieler kommen ohne große Regung zurück.',
    'Die Ansprache ist ordentlich, aber kein Weckruf.', 'Kurz besprochen, dann geht es weiter.', 'Die Mannschaft wirkt so wie vor der Pause.',
    'Ein paar taktische Hinweise, mehr nicht.', 'Die Spieler hören zu, die Gesichter bleiben unbewegt.', 'Sachlich, nüchtern – die Spieler wissen, was zu tun ist.',
  ],
  talk_schlecht: [
    'Einige Spieler schauen betreten zu Boden, als sie zurück aufs Feld gehen.', 'Die Ansprache verpufft – oder schlimmer: Sie verunsichert.',
    'Die Stimmung ist frostig. Das ist nicht der richtige Ton.', 'Die Spieler wirken gehemmt nach der Pause.', 'Ein Spieler schüttelt beim Hinausgehen den Kopf.',
    'Die Kabine ist danach still. Zu still.', 'Die Worte kommen nicht an, die Mannschaft wirkt zerfahren.', 'Statt Feuer gibt es Frust – die Spieler hängen die Köpfe.',
  ],

  // --- Videobeweis / aberkannt ---------------------------------------------
  var_check: [
    'Der Schiedsrichter wartet – aus dem Videoraum kommt eine Meldung.', 'Das Tor ist noch nicht sicher, die Bilder werden angeschaut.', 'Moment, nicht zu früh jubeln!',
    'Der Schiedsrichter läuft zum Bildschirm an der Seitenlinie.', 'Es wird geprüft – die Spieler stehen mit den Händen in den Hüften.', 'Das Stadion hält den Atem an. Videobeweis.',
    'Der Schiedsrichter zeichnet ein Viereck in die Luft.',
  ],
  var_abseits: [
    'Die Bilder zeigen es: Abseits! Der Treffer zählt nicht.', 'Kein Tor! Eine Schulter im Abseits.', 'Die kalibrierte Linie entscheidet: Abseits, kein Tor.',
    'Bitter – {p} ist mit der Fußspitze vorn. Aberkannt.', 'Abseits nach Videobeweis. Der ganze Jubel umsonst.', 'Zurückgenommen: {p} steht knapp im Abseits.',
    'Die Linien auf dem Bildschirm sind eindeutig – Abseits.', 'Der Treffer wird annulliert, Abseits in der Entstehung.',
  ],
  var_foul: [
    'Die Bilder zeigen ein Halten in der Entstehung – kein Tor.', 'Nach Ansicht der Bilder: Foul vorher, der Treffer zählt nicht.', 'Aberkannt – Handspiel vor dem Treffer.',
    'Stürmerfoul vor dem Abschluss. Kein Tor.', 'Ein Schubser im Rücken des Verteidigers – das Tor wird zurückgenommen.', 'Der Schiedsrichter nimmt den Treffer zurück: Foulspiel.',
    'Kein Tor! Der Torwart wird behindert.', 'Die Zeitlupe überführt den Angreifer – Foul, kein Treffer.',
  ],
  disallowed: [
    'Der Treffer zählt nicht – der Schiedsrichter erkennt auf Handspiel.', 'Kein Tor! Foul am Torwart.', 'Abseits! Der Jubel bleibt im Hals stecken.',
    'Der Linienrichter hat die Fahne oben. Kein Tor.', 'Zurückgepfiffen – Foul an {k}.', 'Kein Treffer: Der Ball ist vorher schon im Aus.',
    'Der Schiedsrichter schüttelt den Kopf, der Treffer wird nicht anerkannt.',
  ],

  // --- Nachspielzeit ----------------------------------------------------------
  stoppage: [
    '@1998- Der vierte Offizielle zeigt an: {nmin} Nachspielzeit.', '@1998- Nachspielzeit: {nmin}.', '@1998- Die Leuchttafel zeigt die Zugabe an. {nmin}.',
    '@-1997 Der Schiedsrichter lässt weiterlaufen – ein paar Minuten gibt es noch.', '@-1997 Noch ist nicht Schluss, der Schiedsrichter gibt Zeit drauf.',
    'Es wird nachgespielt.', 'Die reguläre Spielzeit ist um – aber noch nicht abgepfiffen.',
  ],

  // --- Spielabschnitte --------------------------------------------------------
  kickoff: [
    '{home} hat Anstoß gegen {away}.', 'Das Spiel läuft! {home} gegen {away}.', 'Der Schiedsrichter gibt das Spiel frei: {home} – {away}.',
    'Anpfiff! {crowd} Zuschauer sehen {home} gegen {away}.', 'Es geht los: {away} gastiert bei {home}.', 'Der erste Ballkontakt – {home} gegen {away} hat begonnen.',
  ],
  halftime: [
    'Pause! {score} steht es nach 45 Minuten.', 'Halbzeitpfiff. {home} {score} {away}.', 'Die erste Hälfte ist vorbei. {score}.',
    'Seitenwechsel steht an. Zur Pause: {score}.', 'Die Spieler gehen in die Kabinen, es steht {score}.', 'Erste Halbzeit vorbei – {score}.',
    'Der Schiedsrichter beendet die erste Halbzeit. {score}.',
  ],
  halftime_talk: [
    'Deine Spieler sitzen in der Kabine und warten auf dich.', 'Die Kabinentür fällt ins Schloss. Was sagst du ihnen?', 'Zehn Minuten Zeit für deine Worte.',
    'Die Mannschaft schaut dich an – jetzt bist du dran.', 'Halbzeit: Die Spieler erwarten deine Ansprache.', 'Zeit, der Mannschaft den Weg für die zweite Hälfte zu zeigen.',
    'In der Kabine wird es still, alle Blicke gehen zu dir.', 'Die Pause gehört dir. Was ist der Plan?', 'Die Spieler trinken, du sammelst deine Gedanken.',
  ],
  second_half: [
    'Die zweite Halbzeit läuft.', 'Der Ball rollt wieder.', 'Weiter geht es mit den zweiten 45 Minuten.', 'Seitenwechsel, Wiederanpfiff.',
    'Beide Teams sind zurück auf dem Platz, es geht weiter.', 'Der Schiedsrichter pfeift die zweite Hälfte an.', 'Zweiter Durchgang im {stadium}.',
  ],
  fulltime: [
    'Das war’s! {home} {score} {away}.', 'Ende im {stadium}. {score} lautet das Ergebnis.', 'Der Schlusspfiff ertönt – {score}.',
    'Vorbei! {home} und {away} trennen sich {score}.', 'Abpfiff im {stadium}, {score}.', 'Das Spiel ist aus. {score}.',
  ],
  fulltime_et: [
    'Nach 90 Minuten steht es {score} – Verlängerung!', 'Keine Entscheidung in der regulären Spielzeit. {score}, es geht weiter.', 'Schlusspfiff? Nein – Verlängerung! {score}.',
    'Es bleibt beim {score}. Zweimal 15 Minuten kommen dazu.', 'Unentschieden nach 90 Minuten – {score}. Jetzt wird nachgesessen.', 'Die Spieler liegen auf dem Rasen, Massagen. {score}, Verlängerung.',
    'Nach der regulären Spielzeit: {score}. Die Entscheidung muss in der Verlängerung fallen.', 'Es geht in die Verlängerung! {score} nach 90 Minuten.',
    'Die Trainer sammeln ihre Spieler – {score}, es gibt Nachschlag.',
  ],
  et_start: [
    'Die Verlängerung beginnt.', 'Weiter geht’s – die ersten 15 Minuten der Verlängerung.', 'Anpfiff zur Verlängerung.', 'Noch einmal alle Kräfte sammeln: Verlängerung.',
    'Die Beine sind schwer, aber es geht weiter.', 'Zweimal 15 Minuten – wer hat mehr Kraft?', 'Die Verlängerung läuft.', 'Nachspielen ist angesagt: Die Verlängerung hat begonnen.',
  ],
  et_half: [
    'Halbzeit in der Verlängerung, {score}.', 'Die ersten 15 Minuten der Verlängerung sind vorbei – {score}.', 'Kurze Pause in der Verlängerung. {score}.',
    'Seitenwechsel, es steht {score}.', '{score} nach 105 Minuten.', 'Noch 15 Minuten. Es steht {score}.', 'Einmal die Seiten tauschen – {score}.',
    'Kurz durchatmen, dann geht es in die letzten 15 Minuten. {score}.', 'Nach der ersten Hälfte der Verlängerung: {score}.',
  ],
  et_second: [
    'Die zweite Hälfte der Verlängerung läuft.', 'Die letzte Viertelstunde beginnt.', 'Noch 15 Minuten bis zur Entscheidung.', 'Letzte Runde in der Verlängerung.',
    'Weiter geht’s – noch 15 Minuten.', 'Die Kräfte schwinden, aber es geht weiter.', 'Endspurt in der Verlängerung.', 'Die zweite Hälfte der Verlängerung ist angepfiffen.',
    'Jetzt muss eine Entscheidung her.',
  ],
  et_end: [
    'Die Verlängerung ist vorbei. {score}.', 'Schluss nach 120 Minuten: {score}.', 'Abpfiff der Verlängerung – {score}.', '120 Minuten gespielt, {score}.',
    'Nach der Verlängerung steht es {score}.', 'Ende der Verlängerung. Es bleibt beim {score}.', 'Auch die Verlängerung ist vorbei: {score}.',
    'Der Schiedsrichter pfeift die Verlängerung ab. {score}.', 'Nach 120 Minuten: {score}.',
  ],
  shootout_start: [
    'Jetzt entscheidet das Elfmeterschießen.', 'Die Spieler stehen Arm in Arm am Mittelkreis. Elfmeterschießen!', 'Die Lotterie vom Punkt beginnt.',
    'Elfmeterschießen – Nervenkitzel pur.', 'Elf Meter, ein Torwart, die ganze Last. Elfmeterschießen.', 'Die Torhüter gehen zum Tor. Es kommt zum Elfmeterschießen.',
    'Alles oder nichts vom Punkt.', 'Die Entscheidung fällt im Elfmeterschießen.',
  ],
  so_kick: ['{p} läuft an …', 'Nächster Schütze: {p}.', '{p} schaut {k} in die Augen …', '{p} nimmt Anlauf …', 'Langer Anlauf von {p} …', '{p} wartet auf den Pfiff …'],
  so_goal: ['Eiskalt! ({sh}:{sa})', 'Ins Eck! ({sh}:{sa})', 'Unhaltbar! ({sh}:{sa})', 'Souverän! ({sh}:{sa})', 'Platziert – drin! ({sh}:{sa})', 'Halbhoch ins Netz! ({sh}:{sa})', 'Tor! ({sh}:{sa})'],
  so_saved: [
    '{k} ahnt die Ecke! ({sh}:{sa})', 'Pariert! {k} ist der Held! ({sh}:{sa})', '{k} fliegt und hält! ({sh}:{sa})', 'Gehalten! ({sh}:{sa})',
    '{k} lenkt den Ball um den Pfosten! ({sh}:{sa})', 'Abgewehrt von {k}! ({sh}:{sa})', '{k} bleibt stehen und fängt! ({sh}:{sa})', 'Mit dem Fuß pariert {k}! ({sh}:{sa})',
  ],
  so_miss: ['Daneben! ({sh}:{sa})', 'Latte! ({sh}:{sa})', 'Weit drüber! ({sh}:{sa})', 'Am Tor vorbei! ({sh}:{sa})', 'Verschossen! ({sh}:{sa})', 'An den Außenpfosten! ({sh}:{sa})', 'In den Himmel! ({sh}:{sa})'],
  shootout_end: [
    '{tn} behält die Nerven und gewinnt das Elfmeterschießen {sh}:{sa}!', 'Aus und vorbei! {t} gewinnt {sh}:{sa} vom Punkt.', '{t} jubelt – das Elfmeterschießen geht {sh}:{sa} aus.',
    'Die Entscheidung ist gefallen: {t} siegt {sh}:{sa} im Elfmeterschießen.', 'Was für ein Drama! {t} gewinnt {sh}:{sa}.', 'Die Spieler von {t} stürmen auf den Platz – {sh}:{sa} im Elfmeterschießen.',
    'Vom Punkt eiskalt: {t} gewinnt {sh}:{sa}.', 'Für {o} bricht eine Welt zusammen. {t} siegt {sh}:{sa}.',
  ],

  // Standards: Abschluss ohne Gefahr bzw. Hereingabe (Ergänzung zu situations.ts, je Szene mindestens zehn)
  sp_recycle_ecke: [
    'Die Ecke fliegt über alle hinweg ins Seitenaus.', 'Kopfball am ersten Pfosten, {o} hat den Ball – vorbei ist die Ecke.',
  ],
  sp_ball_freistoss: [
    '{a} schlägt den Freistoß flach und scharf in den Strafraum.', 'Der Freistoß von {a} kommt hoch an den kurzen Pfosten.',
  ],
  sp_recycle_freistoss: [
    'Die Hereingabe nach dem Freistoß köpft der erste Verteidiger weg.', 'Der Freistoß ist zu hoch, er segelt ins Toraus. Abstoß.',
    'Kurz abgespielt, der Flankenball danach landet bei {o}.', 'Aus dem Freistoß wird nichts – {o} klärt zum Einwurf.',
  ],
};
