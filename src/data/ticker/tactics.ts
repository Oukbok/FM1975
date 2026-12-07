// =============================================================================
// Textbausteine zur Taktik (Wunsch Pascal 12/2026): Jede Mannschafts-Anweisung
// soll im Textmodus sichtbar werden – nicht ständig, aber ab und zu in ruhigen
// Phasen (narrator.ts `tacticLine`). Dazu Gegenpressing: Ball sofort zurück
// (`regain`) und die Chance danach (`b_gegenpressing`).
// Platzhalter: {t}/{tn} = Mannschaft, um die es geht, {o} = Gegner,
// {p} = Spieler dieser Mannschaft, {d} = Spieler des Gegners.
// =============================================================================
import type { Grammar } from './grammar';

export const TACTIC_TEXT: Grammar = {
  // --- Mit Ball --------------------------------------------------------------
  tac_style_att: [
    '{tn} schiebt viele Leute mit nach vorn.', 'Bei {t} rücken sogar die Außenverteidiger mit auf.', '{tn} will mehr – fünf, sechs Mann tauchen im Angriffsdrittel auf.',
    'Offensiv eingestellt: {tn} spielt mit offenem Visier.', '{p} treibt den Ball nach vorn, hinter ihm wird es luftig.', '{tn} drückt, {o} lauert auf den Fehler.',
    'Viel Personal vor dem Ball bei {t} – das kann auch ins Auge gehen.', '{tn} geht ins Risiko und sucht den direkten Weg zum Tor.', '{o} muss sich gegen die Wucht von {t} stemmen.',
    'Kaum ein Ballbesitz von {t}, bei dem nicht drei Mann in den Strafraum starten.',
  ],
  tac_style_def: [
    '{tn} hält die Ordnung und geht kaum Risiko.', 'Bei {t} bleibt fast alles hinter dem Ball.', '{tn} spielt sicher – lieber quer als in den Zweikampf.',
    'Kein Risiko bei {t}: Ballbesitz ja, Abenteuer nein.', '{p} wartet, bis sich die Reihen hinter ihm geschlossen haben.', '{tn} verwaltet den Ball, nach vorn geht wenig.',
    'Vorsichtig, fast zögerlich: {tn} rückt nur mit wenigen Leuten auf.', 'Die Außenverteidiger von {t} bleiben hinten.', '{o} findet kaum Räume – {tn} steht mit vielen Leuten hinter dem Ball.',
    'Sicherheit zuerst bei {t}.',
  ],
  tac_style_counter: [
    '{tn} lauert. Sobald der Ball gewonnen ist, geht es steil.', '{tn} überlässt {o} den Ball und wartet auf den Moment.', 'Abwarten und zuschlagen – das ist der Plan von {t}.',
    '{p} steht schon an der Mittellinie bereit, falls der Ball erobert wird.', '{tn} zieht sich zurück und lässt {o} kommen.', 'Bei {t} geht es nur über das Umschalten.',
    '{o} hat den Ball, {tn} hat den Plan.', 'Wenig Ballbesitz für {t} – genau so gewollt.', '{tn} wartet geduldig auf Ballverluste von {o}.',
    'Zwei, drei Pässe, mehr braucht {tn} nicht – wenn der Ball erst einmal erobert ist.',
  ],
  tac_long: [
    '{tn} schlägt den Ball früh lang nach vorn.', 'Bei {t} wird das Mittelfeld oft überspielt.', 'Hoch und weit: {tn} sucht schnell die Spitze.',
    '{p} bekommt die langen Bälle, {d} hat viel zu tun.', '@-1995 Kick and Rush von {t} – der Ball ist mehr in der Luft als am Boden.', 'Wieder ein langer Ball von hinten – {tn} hält sich nicht mit dem Aufbau auf.',
    'Die zweiten Bälle werden wichtig: {tn} spielt lang und rückt nach.', '{tn} umgeht das Pressing von {o} mit langen Schlägen.', '{o} muss viele Kopfballduelle bestreiten.',
    'Direkt statt schön: {tn} spielt sofort in die Tiefe.',
  ],
  tac_short: [
    '{tn} baut flach und geduldig von hinten auf.', 'Bei {t} läuft der Ball über viele Stationen.', 'Kurzer Pass, kurzer Pass – {tn} lässt den Ball laufen.',
    '{p} lässt sich fallen und holt sich den Ball bei den Innenverteidigern.', 'Ruhiger Aufbau von {t}, kein Ball wird weggeschlagen.', '{tn} kombiniert sich durch das Mittelfeld.',
    '{o} läuft dem Ball hinterher – {tn} spielt ihn sich sicher zu.', 'Der Torwart von {t} spielt den Ball flach heraus.', '{tn} sucht die Lücke mit Geduld.',
    'Kein langer Ball bei {t}: alles geht über das Mittelfeld.',
  ],
  tac_fast: [
    '{tn} macht das Spiel schnell.', 'Kaum Ballkontakte bei {t} – alles geht direkt.', 'Hohes Tempo: {tn} spielt sofort nach vorn.',
    '{p} sucht nach jeder Ballannahme sofort den Weg in die Spitze.', '{o} kommt kaum hinterher, so schnell spielt {tn}.', 'Bei {t} wird kein Ball lange gehalten.',
    'Schnell, schneller, {t} – das kostet aber auch Bälle.', '{tn} drückt aufs Tempo.', 'Vertikal und schnell: {tn} lässt {o} keine Zeit zum Ordnen.',
    'Ein Pass, noch ein Pass, schon ist {tn} am Strafraum.',
  ],
  tac_slow: [
    '{tn} nimmt Tempo raus.', 'Bei {t} geht alles ganz ruhig.', '{tn} lässt den Ball zirkulieren und wartet.',
    '{p} hat Zeit und nimmt sie sich.', 'Geduldig wie ein Schachspieler: {tn} sucht den richtigen Moment.', 'Keine Hektik bei {t} – der Ball wird gehalten.',
    '{tn} schläfert das Spiel ein wenig ein.', '{o} wartet, {tn} auch.', 'Ruhiges Spiel von {t}, das Publikum wird ungeduldig.',
    '{tn} spielt den Ball lieber dreimal quer als einmal falsch nach vorn.',
  ],
  tac_wide: [
    '{tn} macht das Feld breit.', 'Bei {t} kleben die Außen an der Seitenlinie.', '{tn} sucht immer wieder den Weg über die Flügel.',
    '{p} geht bis zur Grundlinie und sucht den Abnehmer.', '{o} muss weit verschieben – {tn} spielt über die Außen.', 'Wieder über rechts, dann über links: {tn} zieht das Spiel auseinander.',
    'Die Mitte überlässt {tn} dem Gegner, gespielt wird über außen.', '{tn} schickt die Außenverteidiger mit nach vorn.', 'Flügelspiel von {t} – {d} muss ständig hinterher.',
    'Breite statt Enge: {tn} sucht die Räume an der Seite.',
  ],
  tac_narrow: [
    '{tn} spielt eng durch die Mitte.', 'Bei {t} rücken die Außen nach innen.', '{tn} sucht den Weg durch das Zentrum.',
    '{p} zieht von außen in die Mitte.', 'Kurze Abstände, enge Räume: {tn} kombiniert zentral.', '{o} macht die Mitte dicht – {tn} versucht es trotzdem dort.',
    'Kaum Flanken von {t}, alles geht durch die Mitte.', '{tn} überlädt das Zentrum.', 'Die Flügel bleiben bei {t} oft frei.',
    '{tn} sucht den Doppelpass in der Mitte.',
  ],
  tac_cross_high: [
    '{tn} schlägt die Flanken hoch in den Strafraum.', 'Hohe Bälle auf den Kopf: das ist das Rezept von {t}.', '{p} wartet in der Mitte auf die hohe Flanke.',
    '{o} muss im eigenen Strafraum viele Luftduelle führen.', 'Wieder eine hohe Hereingabe von {t}.', '{tn} setzt auf Lufthoheit im Strafraum.',
    'Die Flanken von {t} kommen hoch an den zweiten Pfosten.', '{d} köpft schon wieder eine Flanke von {t} heraus.', '{tn} sucht den Kopf von {p}.',
    'Hoch und weit in den Sechzehner – {tn} bleibt dabei.',
  ],
  tac_cross_low: [
    '{tn} bringt die Hereingaben flach.', 'Flach in den Rückraum: {tn} sucht die Füße, nicht die Köpfe.', '{p} legt den Ball scharf und flach vor das Tor.',
    'Keine hohen Bälle bei {t}, alles geht flach.', 'Die Hereingaben von {t} kommen halbhoch in den Fünfer.', '{tn} spielt den Ball zurück an den Elfmeterpunkt.',
    '{o} hat Mühe mit den flachen Bällen von {t}.', '{tn} sucht den Mitspieler im Rückraum.', 'Scharf und flach – {d} muss sich strecken.',
    'Flache Hereingabe von {t}, wieder knapp geklärt.',
  ],
  // --- Gegen den Ball ----------------------------------------------------------
  tac_def_att: [
    '{tn} verteidigt nach vorn und schiebt weit auf.', 'Bei {t} rückt die ganze Mannschaft mit hinaus.', '{tn} attackiert früh und lässt hinten Raum.',
    '{tn} will den Ball schnell zurück und geht dafür ins Risiko.', '{o} findet hinter der Abwehr von {t} Platz.', 'Mutig gegen den Ball: {tn} steht hoch.',
    '{tn} wartet nicht, {tn} geht drauf.', 'Weit aufgerückt verteidigt {tn} – ein Fehler, und {o} ist durch.', '{p} schiebt bis in die gegnerische Hälfte nach.',
    '{tn} drängt {o} weit in die eigene Hälfte zurück.',
  ],
  tac_def_def: [
    '{tn} zieht sich bei Ballverlust schnell zurück.', 'Bei {t} stehen zwei Reihen tief vor dem Strafraum.', '{tn} macht die Räume eng und wartet.',
    '{o} hat den Ball, kommt aber nicht durch den Block von {t}.', '{tn} verteidigt mit allen Mann.', 'Kompakt und tief: {tn} lässt kaum etwas zu.',
    '{p} arbeitet weit hinten mit.', '{tn} steht dicht, {o} sucht vergeblich eine Lücke.', 'Hinter dem Ball bei {t}: neun Mann.',
    '{tn} gibt das Mittelfeld her, aber nicht den Strafraum.',
  ],
  tac_press_high: [
    '{tn} läuft schon die Innenverteidiger an.', '@1988- Hohes Pressing von {t} – {o} hat kaum Zeit am Ball.', '{p} jagt den Torwart von {o}.',
    '{tn} stört früh, {o} muss lang schlagen.', '@1988- {tn} presst bis in den Strafraum von {o}.', 'Sofort Druck auf den Ballführenden: {tn} lässt {o} nicht atmen.',
    '{d} wird von zwei Spielern von {t} zugestellt.', '{tn} attackiert früh – das kostet Kraft.', '{o} kommt nicht sauber aus der eigenen Hälfte.',
    '@-1987 {tn} geht schon in der Hälfte von {o} in die Zweikämpfe.',
  ],
  tac_press_low: [
    '{tn} lässt {o} bis zur Mittellinie in Ruhe.', 'Erst in der eigenen Hälfte greift {tn} an.', '{tn} spart sich die Kraft und wartet ab.',
    '{d} hat viel Zeit am Ball – {tn} stört nicht.', '{o} darf in Ruhe aufbauen.', '{tn} zieht sich zurück und lässt kommen.',
    'Kein Anlaufen bei {t}: die Reihen bleiben stehen.', '{tn} wartet geduldig hinter der Mittellinie.', '{o} spielt sich den Ball hinten zu, {tn} schaut zu.',
    'Abwartend gegen den Ball: {tn} spart Kräfte für später.',
  ],
  tac_line_high: [
    '{tn} steht mit der Abwehr fast an der Mittellinie.', 'Hohe Linie bei {t} – hinter der Kette ist viel Platz.', '{o} sucht den Steilpass hinter die hohe Abwehr von {t}.',
    '{p} rückt mit der Kette weit heraus.', 'Die Abwehr von {t} steht hoch, das Spielfeld wird klein.', '{tn} verkürzt die Räume, aber hinten wird es luftig.',
    '{d} lauert auf den Ball in den Rücken der Abwehr von {t}.', 'Der Torwart von {t} muss mitspielen – die Abwehr steht weit vorn.', 'Mutige Linie von {t}.',
    '{tn} schiebt die Kette nach jedem Rückpass heraus.',
  ],
  tac_line_low: [
    '{tn} steht mit der Abwehr tief am eigenen Strafraum.', 'Tiefe Linie bei {t}: hinter der Kette ist kein Platz.', '{o} findet keine Räume in der Tiefe.',
    '{p} und seine Nebenleute bleiben nah am eigenen Tor.', '{tn} lässt sich weit zurückfallen.', 'Die Abwehr von {t} steht tief – {o} versucht es mit Flanken.',
    'Kein Raum hinter der Abwehr von {t}, dafür viel davor.', '{tn} verteidigt den eigenen Strafraum.', 'Vorn ist alles dicht – {o} kommt kaum in den Strafraum.',
    'Tief und geschlossen: die Kette von {t}.',
  ],
  tac_hard: [
    '{tn} geht kompromisslos in die Zweikämpfe.', 'Bei {t} wird kein Duell verschenkt.', '{p} geht mit voller Härte in den Zweikampf.',
    'Harte Gangart von {t} – der Schiedsrichter schaut genau hin.', '{tn} lässt {o} spüren, dass es weh tut.', '{d} bekommt den nächsten Stoß von {p}.',
    '{tn} verteidigt mit viel Körper.', 'Es wird ruppig: {tn} geht auf jeden Ball.', '{o} beschwert sich über die Härte von {t}.',
    'Jeder Zweikampf bei {t} ist ein Kampf.',
  ],
  tac_fair: [
    '{tn} verteidigt fair und vorsichtig.', 'Bei {t} bleibt man lieber auf den Beinen.', '{p} geht nicht in den Zweikampf, er stellt nur zu.',
    '{tn} vermeidet die Grätsche.', 'Sauber und fair: {tn} hat kaum Fouls.', '{d} hat Platz – {p} geht nicht drauf.',
    '{tn} begleitet mehr, als dass es angreift.', 'Wenig Körperkontakt bei {t}.', '{tn} will keine Karte riskieren.',
    'Zurückhaltend in den Zweikämpfen: {tn}.',
  ],
  tac_effort_high: [
    '{tn} rennt, als ginge es um alles.', 'Volle Kraft bei {t} – jeder läuft für jeden.', '{p} sprintet einem verlorenen Ball noch hinterher.',
    '{tn} macht die Meter, {o} ist beeindruckt.', 'Bei {t} wird jeder Zentimeter umkämpft.', 'Das Tempo von {t} ist enorm – ob das 90 Minuten hält?',
    '{tn} geht an die Grenze.', '{p} wirft sich in jeden Ball.', 'Viel Laufarbeit bei {t}.',
    '{tn} gibt alles – die Kraft wird später fehlen.',
  ],
  tac_effort_low: [
    '{tn} spart sichtbar Kräfte.', 'Bei {t} wird nicht jedem Ball nachgelaufen.', '{tn} geht es ruhig an.',
    '{p} lässt einen Ball ins Aus laufen.', '{tn} verwaltet die Kräfte.', 'Auf Sparflamme: {tn}.',
    'Bei {t} läuft heute keiner mehr als nötig.', '{tn} schont sich sichtbar.', '{o} wirkt spritziger als {t}.',
    '{tn} nimmt das Spiel nicht ganz ernst, scheint es.',
  ],
  tac_man: [
    '{d} hat einen Schatten: {p} weicht ihm nicht von der Seite.', 'Manndeckung bei {t} – jeder hat seinen Gegenspieler.', '{p} klebt an {d}.',
    '{tn} deckt Mann gegen Mann.', '{d} läuft quer über das Feld, {p} geht mit.', 'Eng am Mann: {tn} lässt {o} keinen Meter.',
    '{p} geht {d} bis in den Mittelkreis hinterher – dahinter wird es frei.', '@-1990 Klassische Manndeckung: {p} gegen {d}, das ganze Spiel lang.', '{tn} ordnet jedem Angreifer einen Bewacher zu.',
    '{d} versucht, {p} abzuschütteln.',
  ],
  tac_zone: [
    '{tn} verschiebt als Block mit dem Ball.', 'Raumdeckung bei {t}: alle rücken gemeinsam.', '{p} übergibt {d} an seinen Nebenmann.',
    '{tn} schiebt geschlossen auf die Ballseite.', 'Die Abstände bei {t} stimmen – {o} findet keine Lücke.', '{tn} verteidigt Räume, nicht Gegenspieler.',
    '{d} läuft sich frei, doch der nächste Raum ist schon besetzt.', 'Kompakt verschoben: {tn} macht die Ballseite eng.', '{tn} steht in zwei Viererketten.',
    'Gutes Verschieben von {t} – {o} spielt quer.',
  ],
  tac_trap: [
    '{tn} rückt auf Kommando heraus.', 'Die Abwehr von {t} spielt auf Abseits.', '{p} hebt den Arm, die Kette rückt vor.',
    '{tn} stellt die Abseitsfalle.', '{d} muss genau timen – {tn} rückt immer wieder heraus.', 'Die Linie von {t} steht wie an der Schnur gezogen.',
    '{tn} schiebt nach jedem Pass nach vorn.', 'Riskant: {tn} vertraut auf die Abseitsfalle.', '{o} muss das Timing der Läufe genau treffen.',
    'Ein Schritt nach vorn, alle gemeinsam: {tn}.',
  ],
  tac_cpress: [
    'Ballverlust bei {t} – und sofort sind drei Mann am Ball.', '{tn} jagt den Ball direkt nach dem Verlust.', 'Gegenpressing von {t}: {o} kommt nicht zum Konter.',
    '{p} setzt sofort nach, als der Ball weg ist.', '{tn} lässt {o} nach der Balleroberung keine Sekunde Ruhe.', 'Kein Umschalten für {o} – {tn} ist sofort da.',
    '{tn} attackiert direkt nach dem Ballverlust.', 'Fünf Sekunden Jagd: {tn} will den Ball sofort zurück.', '{d} wird nach seiner Balleroberung sofort umzingelt.',
    'Das kostet Kraft: {tn} presst nach jedem Ballverlust.',
  ],
  // --- Gegenpressing: Ball sofort zurück --------------------------------------
  regain: [
    'Doch {tn} ist sofort da – {p} holt den Ball zurück!', '{p} setzt nach und erobert den Ball sofort wieder.', 'Gegenpressing! {tn} hat den Ball nach zwei Sekunden zurück.',
    '{d} kann den Ball nicht behaupten, {p} ist schon da.', 'Sofort umzingelt: {d} verliert den Ball gleich wieder an {p}.', '{tn} jagt den Ball und bekommt ihn zurück.',
    'Kein Konter für {o}: {p} grätscht dazwischen.', '{p} läuft {d} sofort an – Ballgewinn!', 'Zurückerobert! {tn} bleibt in der Hälfte von {o}.',
    '{o} will umschalten, doch {p} stört sofort.',
  ],
  b_gegenpressing: [
    'Ballverlust, Balleroberung – {tn} ist sofort wieder vorn, und {p} hat Platz!', '{a} holt sich den Ball zurück, {p} steht frei!', 'Gegenpressing! {a} erobert den Ball, und {p} ist durch!',
    '{o} ist noch nicht sortiert – {a} spielt sofort auf {p}.', '{d} verliert den Ball direkt wieder, {p} nutzt die Unordnung.', 'Sekunden nach dem Ballverlust ist {tn} wieder am Strafraum: {p}!',
    '{a} gewinnt den Ball hoch in der Hälfte von {o} – {p} zieht ab!', 'Die Abwehr von {o} ist offen, weil {tn} den Ball sofort zurückholt. {p}!', 'Sofort zurückerobert, sofort gefährlich: {p}!',
    '{a} lässt {d} nicht wegkommen, der Ball landet bei {p}.',
  ],
  // --- Formation gegen den Ball (engine/defShape.ts) ----------------------
  tac_shape_deep: [
    'Gegen den Ball lässt sich bei {t} ein Mann mehr in die Kette fallen.', '{tn} stellt sich ohne Ball um: hinten wird es voller, vorn bleibt einer allein.',
    'Kaum ist der Ball weg, ordnet sich {tn} in einer tieferen Form.', '{p} rückt bei Ballverlust zurück in die Abwehrreihe.', '{o} sucht die Lücke – {tn} macht hinten mit einem Mann mehr zu.',
    'Ohne Ball steht {tn} anders als mit: dichter vor dem eigenen Strafraum.', 'Die Form gegen den Ball sitzt bei {t}: zwei Reihen, kaum Platz dazwischen.',
    '{d} findet keinen Weg durch – {tn} verteidigt mit vielen Leuten hinten.', 'Bei Ballbesitz {o} wird aus der Offensive von {t} ein Block.', '{tn} zieht sich zusammen, sobald {o} den Ball hat.',
  ],
  tac_shape_high: [
    'Gegen den Ball schiebt bei {t} ein Mann mehr nach vorn.', '{p} rückt bei Ballbesitz {o} sofort in die erste Reihe auf.',
    '{tn} läuft {o} ohne Ball mit mehr Leuten an als mit Ball.', 'Sobald {o} den Ball hat, stehen bei {t} plötzlich mehr Leute vorn.', '{d} wird früh von zwei Spielern gestellt.',
    'Die Form gegen den Ball von {t} ist auf Balleroberung vorn gebaut.', '{tn} stellt die Innenverteidiger von {o} mit zwei Leuten zu.',
    'Kein ruhiger Aufbau für {o}: {tn} schiebt mit einer zusätzlichen Spitze heraus.', '{p} verlässt das Mittelfeld und presst mit vorn.', '{o} muss gegen die vordere Reihe von {t} schnell spielen.',
  ],
};
