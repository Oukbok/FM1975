// =============================================================================
// Ruhige Spielphasen: Ballbesitz, Spielfluss, Stimmung, Wetter, Statistik,
// kleine Randgeschichten. Hält den Text lebendig, ohne Spannung vorzutäuschen.
// Slots: {t} Team am Ball, {o} Gegner, {p} Spieler von {t}, {d} Spieler von {o},
// {score}, {min}, {poss} Ballbesitz von {t} in Prozent, {shots} Schüsse.
// =============================================================================
import type { Grammar } from './grammar';

export const AMBIENCE: Grammar = {
  // Spielfluss (Wunsch Pascal 7.12.2026): je Zeile wer was tut und was daraus wird – keine Zustandssätze
  flow_def: [
    '{p} spielt quer zum Nebenmann, {d} läuft an – der Ball geht zurück zu {k_t}.', '{p} schlägt den Ball lang – zu lang, Abstoß.',
    '{d} stört früh, {p} spielt sich mit einem Doppelpass frei und bringt den Ball ins Mittelfeld.', '{p} verliert den Ball an der eigenen Strafraumgrenze, holt ihn aber gegen {d} sofort zurück.',
    '@-1991 Rückpass zu {k_t}, der nimmt ihn auf und schlägt ihn weit in die Hälfte von {o}. {d} köpft zurück.', '@1992- {k_t} spielt mit, kurzer Pass auf {p}, der dreht sich gegen {d} und bringt den Ball ins Mittelfeld.',
    '@1987- {p} dribbelt sich aus dem Pressing von {d}, Einwurf für {t} an der Mittellinie.', '@-1986 {p} dribbelt sich an {d} vorbei, sein Pass ins Mittelfeld wird abgefangen.',
    '{p} sucht den Pass ins Mittelfeld, {d} spitzelt ihn ins Seitenaus. Einwurf {t}.', '{p} wird an der Seitenlinie von {d} gestellt und spielt zurück zum Torwart.',
  ],
  flow_mid: [
    '{p} und {d} beharken sich an der Mittellinie, der Ball springt ins Seitenaus. Einwurf {t}.', '{p} versucht es mit einem Pass in die Tiefe – {d} fängt ihn ab.',
    '{p} holt sich den Ball tief in der eigenen Hälfte und treibt ihn bis zur Mittellinie, dort stoppt ihn {d}.', '{p} verlagert das Spiel auf die andere Seite, der Ball ist zu weit. Einwurf {o}.',
    'Einwurf im Mittelfeld für {t}, {p} spielt ihn schnell weiter – {d} ist dazwischen.', '{d} stört früh, {p} muss zurückspielen.',
    '@2008- {o} presst hoch, {p} spielt sich mit Geduld heraus – {d} fängt den Pass ins Zentrum dann doch ab.', '@-1990 Langer Ball, zweiter Ball: {p} gewinnt ihn gegen {d} und legt ab.',
    '{p} zieht das Tempo an, {d} grätscht ihm den Ball sauber vom Fuß.', '{p} lässt sich fallen, bekommt den Ball und spielt ihn an {d} vorbei auf den Flügel.',
    '{p} gewinnt den Kopfball im Mittelkreis gegen {d}, der Ball landet beim Gegner.', '{p} dribbelt in zwei Gegenspieler hinein und verliert den Ball an {d}.',
  ],
  flow_att: [
    '{p} trägt den Ball in die Hälfte von {o}, {d} läuft ihn ab.', '{p} versucht es mit einer Flanke – zu weit, Abstoß.',
    '{p} sucht den Weg in den Strafraum, {d} stellt ihn und spitzelt den Ball zum Einwurf.', '{p} spielt den letzten Pass einen Tick zu steil, {k} nimmt ihn auf.',
    'Einwurf tief in der Hälfte von {o}, {p} wirft weit – {d} köpft den Ball weg.', '{p} probiert es mit einem Hackentrick – zu verspielt, {d} hat den Ball.',
    'Getümmel vor dem Strafraum, {d} klärt gegen {p} ins Seitenaus.', '{p} spielt aus 30 Metern einen langen Ball in den Strafraum, zu lang – Abstoß.',
    '{p} und {d} prallen an der Strafraumgrenze zusammen – der Schiedsrichter lässt weiterlaufen, Ball für {o}.', '{p} legt quer, {d} grätscht dazwischen. Einwurf.',
  ],
  // --- Farbe & Zwischentöne ---------------------------------------------------
  color: [
    '#publikum# singt sich warm.', 'Auf den Rängen wird gesungen.', 'Fahnen wehen in der Kurve.', 'Die Fans von {o} sind lautstark zu hören.',
    '?regen Der Regen wird stärker, das Leder rutscht.', '?schnee Die Schneeflocken tanzen im Flutlicht.', '@2010- ?hitze Trinkpause? Die Hitze macht allen zu schaffen.', '@-2009 ?hitze Die Hitze macht allen zu schaffen, an der Seitenlinie fliegen die Wasserflaschen.',
    '?nebel Der Nebel wird dichter – man sieht kaum noch die Gegengerade.', '?wind Der Wind trägt jeden langen Ball ins Aus.',
    '?derby Die Stimmung ist aufgeheizt, jeder Zweikampf wird bejubelt.', 'Der Trainer von {t} gestikuliert an der Seitenlinie.',
    'Auf der Bank von {o} wird diskutiert.', '{p} bindet sich die Schuhe neu.', 'Ein Balljunge ist schnell und bringt den Ball zurück.',
    '@-1989 Bratwurstduft zieht über die Stehplätze.', '@-1994 Ein Fotograf hinter dem Tor wechselt den Film.', '@2005- Die Ersatzspieler machen sich am Rand warm.',
    '@2005- Die Werbebanden blinken – das Geschäft läuft mit.', '@1990-2004 Die Prismenbanden drehen sich – das Geschäft läuft mit.', '#zeitgeist#', 'Der Schiedsrichter lässt viel laufen.', 'Der Schiedsrichter pfeift heute kleinlich.',
    '?eigen Deine Elf hat gerade das Heft in der Hand.', '?gegner Deine Mannschaft läuft gerade hinterher.',
  ],
  stat_line: [
    '@1992- Ballbesitz {t}: {poss} Prozent.', '{tn} kommt bisher auf {shotsn}.', '@1998- {tn} gewinnt aktuell {duels} Prozent der Zweikämpfe.',
    '@2016- Expected Goals bisher: {xg_h} zu {xg_a}.', '@2003- {tn} hat bereits {passes} Pässe gespielt.', 'Eckenverhältnis: {corners}.',
  ],
  // --- Seltene Randgeschichten (nur gelegentlich) ---------------------------
  anecdote: [
    'Ein Hund läuft aufs Feld! Der Ordner hat Mühe, ihn einzufangen.', 'Ein Ball fliegt von der Tribüne aufs Feld, kurze Unterbrechung.',
    'Ein Zuschauer rennt aufs Feld und wird von den Ordnern abgeführt.', '@-1995 Ein Linienrichter muss seine Fahne reparieren lassen.',
    '?schnee Ein Schneeball fliegt Richtung Eckfahne. Die Fans haben Langeweile.', 'Ein Flitzer! Das Publikum feiert ihn mehr als den Fußball.',
    'Der Kapitän von {t} bespricht etwas mit dem Schiedsrichter.', 'Kurze Unterbrechung – {p} hat einen Schuh verloren.',
    '@-1990 Stadionsprecher: „Der Fahrer des grünen Kombis bitte zum Ausgang!“', '@2000- Kurze Pause – ein Tornetz hat ein Loch und wird geflickt.',
  ],
};
