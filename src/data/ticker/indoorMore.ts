// =============================================================================
// Weitere Varianten zum Hallen-Textmodus (indoor.ts; Wunsch Pascal 12/2026: je
// Szene mindestens zehn Varianten). Angehängt in screens/indoor/indoorScript.ts.
// Slots und Flags wie in indoor.ts.
// =============================================================================
import type { Grammar } from './grammar';

export const INDOOR_MORE: Grammar = {
  kickoff: [
    'Die Mannschaften stehen, der Schiedsrichter pfeift: {team} gegen {opp}.', 'Hallenfußball in {city}! {team} trifft auf {opp}.',
    'Volles Haus in der {hall}, {team} gegen {opp} beginnt.', 'Los geht’s: {round}, {team} gegen {opp}.',
  ],
  goal_empty: [
    '?named {who} schiebt ins leere Tor ein – {score}.', 'Der Torwart ist draußen, {team} trifft – {score}.', 'Leeres Tor, kein Problem: {team} erhöht auf {score}.',
    '?named Aus 30 Metern ins verlassene Tor: {who} macht das {score}.', 'Der Ball kullert über die Linie, niemand ist mehr da – {score}.',
    '?named {who} hat freie Bahn und trifft ins leere Tor. {score}.', 'Das Risiko wird bestraft: {team} trifft ins leere Tor, {score}.',
    '?named Kaltschnäuzig schiebt {who} ins verwaiste Tor. {score}.',
  ],
  goal_mine: ['Die Spieler klatschen sich an der Bande ab.', 'Auf der Tribüne liegen sich deine Fans in den Armen.', 'Ein Riesenjubel in der Halle.', 'Die Bank springt auf.', 'Fahnen werden geschwenkt.', 'Die Trommeln werden lauter.'],
  save: [
    '?keeper {keeper} wirft sich in den Schuss!', '?keeper {keeper} hält mit dem Knie.', '?named {who} schießt aus kurzer Distanz – pariert!', 'Gehalten! {opp} atmet durch.',
    '?keeper {keeper} macht sich breit und hält.', 'Der Torwart von {opp} ist auf dem Posten.', '?named Abschluss {who}, der Torwart fängt.',
  ],
  post: [
    'Der Ball klatscht an den Pfosten, die Halle stöhnt auf.', '?named {who} trifft das Lattenkreuz!', 'An den Innenpfosten und wieder heraus!',
    'Aluminium! {team} verpasst die Führung.', '?named {who} trifft nur das Gestänge.', 'Pech für {team}, der Pfosten rettet für {opp}.', '?named {who} schlägt die Hände vors Gesicht – Pfosten!',
  ],
  board: [
    'Der Ball springt von der Bande zurück ins Feld, {team} bleibt dran.', '?named {who} nutzt die Bande als Mitspieler.', 'Über die Bande ins Leere – {opp} hat den Ball.',
    'Bandenspiel von {team}, aber {opp} klärt.', '?named {who} spielt sich mit der Bande frei, der Schuss wird geblockt.', 'Der Ball kracht gegen die Bande, das Publikum johlt.',
  ],
  chance: [
    '?named {who} probiert es mit einem Heber – drüber.', '{team} spielt sich frei, der Schuss geht knapp vorbei.', '?named {who} zieht aus der Drehung ab – vorbei.',
    'Gefährliche Szene vor dem Tor von {opp}.', '{opp} rettet in höchster Not.',
  ],
  penalty: [
    'Zu hart an der Bande – zwei Minuten für {team}.', 'Der Schiedsrichter zeigt zwei Finger: Zeitstrafe gegen {team}.', 'Unsportlich, findet der Schiedsrichter – zwei Minuten für {team}.',
    '{team} muss für zwei Minuten einen Mann vom Feld nehmen.', 'Ein Foul zu viel: Zeitstrafe für {team}.', 'Zwei Minuten Unterzahl für {team}.',
    'Ein Spieler von {team} muss auf die Strafbank.',
  ],
  penalty_end: [
    '{team} ist wieder vollzählig.', 'Die Strafzeit ist abgelaufen.', 'Unterzahl überstanden – {team} komplett.', 'Der Spieler von {team} darf zurück aufs Feld.',
    '{team} hat die zwei Minuten überstanden.', 'Wieder fünf gegen fünf.', 'Die Strafbank ist leer, {team} wieder komplett.', 'Gleichzahl auf dem Feld.',
  ],
  half: [
    'Pause in der {hall} – {score}.', 'Die erste Hälfte ist vorbei. {score}.', 'Kurze Pause, es steht {score}.', 'Halbzeitpfiff beim Stand von {score}.',
    'Seitenwechsel – {score}.', '{score} zur Halbzeit.', 'Zehn Minuten sind gespielt, {score}.', 'Halbzeit in {city}: {score}.',
  ],
  second: [
    'Die zweite Hälfte läuft.', 'Wiederanpfiff in der {hall}.', 'Weiter geht’s.', 'Die zweite Halbzeit beginnt.', 'Seitenwechsel, Anpfiff.',
    'Die letzten zehn Minuten laufen.', 'Weiter geht es in {city}.', 'Der Ball rollt wieder.',
  ],
  keeper_out: [
    '{team} nimmt den Torwart vom Feld – volle Offensive.', 'Der Torwart von {team} läuft zur Bank, ein Feldspieler kommt.', 'Letzte Chance: {team} spielt mit fünf Feldspielern.',
    '{team} riskiert alles und opfert den Torwart.', 'Ohne Torwart, mit einem Mann mehr: {team} drückt.', 'Das Tor von {team} ist leer – alles oder nichts.',
    '?mine Du gibst das Zeichen: Torwart raus!', '{team} wirft alles nach vorn, das Tor ist verwaist.',
  ],
  end: [
    'Abpfiff in {city}: {score}.', 'Das Spiel ist aus – {team} gegen {opp} endet {score}.', 'Ende! {score}.', 'Der Schlusspfiff in der {hall}: {score}.',
    'Vorbei! {score} lautet das Ergebnis.', 'Schluss – {team} und {opp} trennen sich {score}.', 'Der Schiedsrichter pfeift ab. {score}.',
  ],
  end_draw_ko: [
    'Kein Sieger nach der regulären Zeit – Neunmeterschießen!', 'Unentschieden, also muss das Neunmeterschießen entscheiden.', 'Gleichstand! Jetzt geht es vom Punkt weiter.',
    'Keine Entscheidung – es folgt das Neunmeterschießen.', 'Remis, und damit Neunmeterschießen.', 'Die Entscheidung fällt vom Neunmeterpunkt.',
    'Unentschieden – jetzt sind die Nerven gefragt.', 'Nach der regulären Zeit steht es unentschieden. Neunmeterschießen!', 'Es gibt keinen Sieger – noch nicht. Neunmeterschießen.',
  ],
  so_start: [
    'Das Neunmeterschießen beginnt.', 'Jetzt vom Punkt: Neunmeterschießen!', 'Die Schützen stellen sich auf.', 'Neun Meter, ein Torwart – los geht’s.',
    'Die Entscheidung vom Punkt beginnt.', 'Die Halle hält den Atem an: Neunmeterschießen.', 'Wer hat die besseren Nerven? Neunmeterschießen.',
    'Drei Schützen je Team, dann wird es eng.', 'Das Neunmeterschießen ist eröffnet.',
  ],
  so_hit: ['Verwandelt! {score}.', 'Sicher ins Eck – {score}.', '?named {who} lässt dem Torwart keine Chance. {score}.', 'Eiskalt! {score}.', '?named {who} trifft halbhoch. {score}.', 'Tor! {score}.', 'Platziert! {score}.'],
  so_miss: ['Gehalten! {score}.', 'Daneben! {score}.', '?named {who} scheitert! {score}.', 'Pfosten! {score}.', 'Der Torwart pariert! {score}.', '?named {who} verschießt! {score}.', 'Drüber! {score}.'],
  so_end: [
    '{team} gewinnt das Neunmeterschießen – {score}!', '{team} ist weiter! {score} im Neunmeterschießen.', 'Entschieden! {team} siegt {score}.', 'Jubel bei {team}: {score} vom Punkt.',
    'Das Neunmeterschießen geht an {team}, {score}.', '{team} behält die Nerven – {score}.', 'Aus! {team} gewinnt {score}.', 'Die Spieler von {team} stürmen aufeinander zu – {score}.',
  ],
};
