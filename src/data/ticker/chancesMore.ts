// =============================================================================
// Weitere Varianten zu chances.ts, duels.ts und lexicon.ts (Wunsch Pascal 12/2026:
// je Szene mindestens zehn realistische Varianten). Angehängt in narrator.ts über
// `withMore`; Slots wie dort: {p} Schütze, {a} Vorbereiter, {d} Gegenspieler,
// {k} Torwart, {t}/{tn} Angreifer, {o} Verteidiger, {score}, {dist}.
// =============================================================================
import type { Grammar } from './grammar';

export const CHANCES_MORE: Grammar = {
  // --- Aufbau ---------------------------------------------------------------
  b_dribbling: ['{p} schlägt einen Haken nach dem anderen, {d} kommt nicht hinterher.', '{p} geht ins Eins-gegen-eins mit {d} – und setzt sich durch!'],
  b_weit: [
    '{a} schlägt einen Ball über 40 Meter, {p} nimmt ihn mit der Brust an.', '{a} verlagert das Spiel mit einem langen Ball, {p} ist frei.',
    'Hoher Ball von {a} in die Spitze, {p} behauptet ihn gegen {d}.',
  ],
  b_fehler: ['{d} lässt sich den Ball von {p} abluchsen – das darf nicht passieren!', 'Unkonzentriert! {d} spielt quer, {p} ahnt es und ist da.'],
  b_ecke: [
    '{a} bringt die Ecke mit Effet zum Tor hin.', 'Ecke von {a}, der Ball senkt sich am Elfmeterpunkt.',
    'Kurz ausgeführt, {a} flankt aus dem Halbfeld nach.', '{a} schlägt die Ecke an die Fünfmeterlinie, {k} bleibt auf der Linie.',
  ],
  b_freistoss: [
    'Freistoß für {t}, {dist} Meter vor dem Tor. {p} und ein Mitspieler stehen am Ball.', '{k} stellt vier Mann in die Mauer. {p} nimmt Anlauf.',
    'Der Schiedsrichter schreitet die Entfernung ab. {p} wartet auf den Pfiff.', 'Freistoß, zentral, {dist} Meter. Ein Fall für {p}.',
  ],
  b_abpraller: [
    'Abgeprallt – und {p} ist da!', '{k} kann nur abklatschen, {p} setzt nach!', 'Der Ball springt von {d} ab, genau vor die Füße von {p}.',
    'Der Klärungsversuch geht nur bis zur Strafraumgrenze. {p} steht dort.', 'Der Ball tanzt im Strafraum, {p} reagiert am schnellsten.',
    'Zweiter Versuch: Der Ball kommt zurück zu {p}.',
  ],
  b_spannung: ['Gefahr für das Tor von {o}!', 'Da ist Platz!'],

  // --- Abschluss ------------------------------------------------------------
  s_big: ['Nur noch {k} steht zwischen {p} und dem Tor …', '{p} kommt frei zum Schuss, keiner mehr bei ihm …'],
  s_counter: [
    '{p} rennt allein Richtung Tor, {k} kommt heraus …', 'Die Abwehr ist weg, {p} hat freie Bahn …', '{p} lässt den letzten Mann stehen, jetzt nur noch {k} …',
    '{p} zieht auf und davon, {k} wartet …', 'Jetzt muss {p} nur noch vollenden …', '{p} am Strafraum, kein Gegner mehr in der Nähe …',
    '{p} läuft, läuft, läuft – und schießt …',
  ],
  s_solo: [
    '{p} hat alle stehen lassen, jetzt schießt er …', 'Nach dem Solo ist {p} frei vor {k} …', '{p} krönt den Lauf mit dem Abschluss …',
    '{p} legt sich den Ball noch einmal zurecht …', 'Allein gegen {k}: {p} …', '{p} hebt den Kopf und zieht ab …', '{p} nimmt den Ball mit, jetzt der Schuss …',
  ],
  s_freekick: ['{p} läuft an und schießt …', 'Der Ball fliegt über die Mauer Richtung Winkel …', '{p} hämmert den Freistoß aufs Tor …', 'Angeschnitten aufs kurze Eck …'],
  s_penalty: [
    '{p} legt sich den Ball zurecht. Er läuft an …', '{k} breitet die Arme aus. {p} läuft an …', 'Pfiff. {p} läuft an …',
    '{p} schaut zum Ball, nicht zum Torwart. Anlauf …', '{p} tritt an. {k} bewegt sich auf der Linie …', 'Der Schütze: {p}. Der Torwart: {k}. Anlauf …',
  ],

  // --- Ausgang --------------------------------------------------------------
  o_goal: ['{p} vollendet #ecke_tor#. {score}!', 'Tor! Tor! Tor! {p} trifft für {t}! {score}.'],
  o_goal_header: [
    'Kopfball, Tor! {p} macht das {score}.', '{p} nickt ein – {score}!', 'Mit der Stirn ins Netz – {p} trifft zum {score}.',
    '{p} drückt den Ball mit dem Kopf über die Linie. {score}!', 'Herrlich eingeköpft! {p} – {score}.',
  ],
  o_goal_long: [
    'Unglaublich! Aus {dist} Metern ins Netz – {score}!', '{p} trifft aus der zweiten Reihe! {score}!', 'Der Ball schlägt im Winkel ein, {k} kann nur zuschauen. {score}!',
    'Ein Sonntagsschuss von {p}! {score}!', 'Was für ein Distanztreffer von {p}! {score}.', '{k} sieht den Ball zu spät – Fernschusstor {p}! {score}.',
  ],
  o_goal_freekick: [
    'Ins Netz! {p} trifft direkt – {score}!', 'Die Mauer springt, der Ball fliegt drunter durch – Tor! {score}.', '{p} schlenzt den Freistoß in den Winkel. {score}!',
    'Ein Freistoß wie gemalt, {k} ist geschlagen. {score}.', '{p} verwandelt den Freistoß! {score}!', 'Unhaltbar über die Mauer! {score}.',
    'Direkter Freistoß, direkter Treffer: {p} macht das {score}.',
  ],
  o_goal_penalty: [
    '{p} verwandelt sicher! {score}.', 'Hoch in die Mitte! {k} ist längst unten. {score}.', 'Flach ins Eck, keine Chance für {k}. {score}!',
    '{p} lässt sich nicht beirren – Tor. {score}.', 'Eiskalt verwandelt von {p}. {score}!', '{k} hat noch die Finger dran, aber der Ball ist drin! {score}.',
  ],
  o_goal_own: [
    'Unglücklich! {p} lenkt den Ball über die eigene Linie. {score}.', 'Ein Eigentor von {p} – das tut weh. {score}.',
    '{p} will klären und trifft ins eigene Netz! {score}.', '{k} ist schon unterwegs, da fälscht {p} den Ball ab – Eigentor. {score}.',
    'Pech für {p}: Der Ball springt ihm vom Knie ins Tor. {score}.', 'Das eigene Tor getroffen – {p} kann es nicht fassen. {score}.',
    '{p} köpft den Ball ins eigene Tor. {score}.',
  ],
  o_saved_penalty: [
    'Pariert! {k} hält den Strafstoß!', '{k} bleibt stehen und fängt den Elfmeter!', 'Gehalten! {k} wehrt mit dem Fuß ab!',
    '{k} fliegt in die richtige Ecke – gehalten!', 'Was für eine Parade! {k} hält den Elfmeter von {p}!', '{p} schießt, {k} hält!',
    '{k} pariert! Der Elfmeter ist vergeben!',
  ],
  o_wide: ['Der Ball rollt am Tor vorbei ins Aus.', 'Daneben gezielt – {p} will zu viel.'],
  o_over: ['{p} jagt den Ball in den Abendhimmel.'],
  o_post: [
    'Der Pfosten! {p} trifft nur das Aluminium!', 'Klong! Der Ball prallt von der Latte zurück.', 'Ans Lattenkreuz! Es fehlen nur Millimeter.',
    'Pfosten, und von dort ins Feld zurück – {o} hat Glück!', 'Der Ball klatscht an den Außenpfosten.',
  ],
  o_blocked: ['{d} geht dazwischen und blockt den Schuss.', 'Abgeblockt! Ein Verteidiger von {o} steht im Weg.', '?ecke {d} lenkt den Ball zur Ecke ab.', 'Der Schuss prallt von {d} ab.'],
  o_missed_penalty: [
    'Vorbei! {p} schießt den Elfmeter neben das Tor!', 'Latte! Der Elfmeter knallt ans Gebälk!', '{p} rutscht beim Anlauf weg – der Ball fliegt drüber!',
    'Verschossen! {p} schlägt die Hände vors Gesicht.', 'Der Elfmeter geht an den Pfosten – und wieder heraus!', 'Daneben! {p} vergibt vom Punkt!',
    '{p} schießt zu ungenau – Elfmeter vergeben!',
  ],

  // --- Nachklang --------------------------------------------------------------
  after_goal_home: ['Die Spieler tanzen an der Eckfahne.', 'Die Heimkurve ist ein einziger Jubelschrei.'],
  after_goal_away: [
    'Die mitgereisten Fans von {t} liegen sich in den Armen.', '{p} jubelt mit den Gästefans.', 'Der Gästeblock tobt.',
    'Die Heimfans pfeifen, die Gäste singen.', 'Nur ein kleiner Block feiert – der aber lautstark.', 'Stille im Stadion, Jubel bei den Gästen.',
  ],
  after_miss: ['{p} schaut ungläubig zum Himmel.'],
  after_save: [
    '{k} hält, was zu halten ist.', 'Die Fans feiern ihren Torwart.', '{k} steht auf und klatscht in die Hände.', 'Ohne {k} läge {o} jetzt hinten.',
    'Was für eine Reaktion von {k}!',
  ],
  team_tempo: ['Blitzschnell:', 'Über viele Stationen:', 'Mit einem schnellen Doppelpass:', 'Ohne Hektik:', 'Gekonnt:'],
  flanke_art: ['mit dem Außenrist', 'gefährlich auf den zweiten Pfosten', 'mit dem schwachen Fuß', 'präzise in den Lauf'],
  seite_lang: ['linken Seitenlinie', 'rechten Seitenlinie', 'linken Flanke', 'rechten Flanke'],
  fehler_art: ['Der Ball rutscht über den Spann', 'Ein Missverständnis in der Abwehr', 'Der Pass in die Mitte ist zu ungenau', 'Er stolpert über den Ball'],
  ecke_art: ['kurz ausgeführt', 'mit dem Außenrist', 'an den Fünfmeterraum', 'weit hinter den langen Pfosten', 'aufs Tor gezirkelt'],
  kurze_dist: ['halbrechts vor dem Tor', 'halblinks vor dem Tor', 'zehn Metern'],

  // --- Duelle (duels.ts) ------------------------------------------------------
  fail_claim: ['{d} kommt heraus und hat den Ball sicher.', '{d} pflückt den Ball aus der Luft.'],
  fail_race: ['{d} hat die längeren Beine – {p} ist den Ball los.', 'Laufduell gewonnen von {d}, {p} schüttelt den Kopf.'],
  b_flanke_flach: [
    '{a} spielt den Ball flach vor das Tor, {p} läuft ein.', 'Flache Flanke von {a} an den kurzen Pfosten, {p} ist vor {d} da.',
    '{a} legt quer, {p} kommt aus dem Rückraum.', 'Die Hereingabe von {a} rollt durch den Fünfmeterraum, {p} spurtet hin.',
    '{a} zieht zur Grundlinie und passt scharf in die Mitte.', 'Flacher Ball von {a} in den Rückraum – {p} hat Platz.',
  ],
  b_fk_flanke: [
    'Der Freistoß von {a} kommt hoch an den Elfmeterpunkt.', '{a} schlägt den Freistoß scharf vor das Tor.', 'Freistoß von halbrechts, {a} bringt ihn in den Strafraum.',
    '{a} lupft den Freistoß hinter die Abwehrreihe.', 'Die Großen gehen mit nach vorn – {a} flankt den Freistoß.', 'Freistoß-Flanke {a}, {p} setzt sich in Bewegung.',
  ],
  b_steil_lauf: [
    '{a} spielt in die Tiefe, {p} gewinnt das Laufduell gegen {d}.', '{p} startet, {a} spielt, {d} ist zu langsam.', 'Steilpass {a} – {p} zieht an {d} vorbei.',
    '{p} sprintet in den Pass von {a}, {d} hat das Nachsehen.', 'Ein Ball in den Lauf von {p}, {d} läuft nur hinterher.', '{a} schickt {p} steil, das Duell mit {d} ist schnell entschieden.',
  ],
  b_konter_lauf: [
    'Gegenstoß! {p} lässt {d} im Sprint stehen.', 'Umschalten! {a} spielt sofort auf {p}, und der läuft {d} davon.', '{p} nimmt den Ball mit und lässt {d} hinter sich – Konter!',
    'Konter über {p}! {d} kommt nicht mehr ran.', '{a} schlägt den Ball weit nach vorn, {p} gewinnt das Laufduell mit {d}.', 'Schnell umgeschaltet: {p} sprintet {d} davon.',
    '{p} hat freie Bahn, {d} ist zu weit weg.',
  ],

  // --- Wortschatz (lexicon.ts) -------------------------------------------------
  schnell: ['pfeilschnell', 'in Sekundenschnelle', 'ohne Umschweife'],
  geschickt: ['technisch sauber', 'mit Gefühl', 'ganz lässig'],
  seite: ['auf links', 'auf rechts', 'an der Seitenlinie'],
  knapp: ['haarscharf', 'ganz dicht', 'nur um ein Haar', 'gerade so'],
  klar: ['ein ganzes Stück', 'recht deutlich', 'locker zwei Meter', 'gut einen Meter', 'um Meter'],
  stark: ['bärenstark', 'sensationell'],
  ausrufGut: ['Wunderbar!', 'Klasse!'],
  publikum: ['die Heimkurve'],
  laut: ['jubelt', 'rastet aus'],
  stille: ['Die Heimkurve verstummt.', 'Lähmende Stille auf den Rängen.', 'Nur aus der Gästeecke ist noch Gesang zu hören.', 'Die Zuschauer sind wie erstarrt.'],
  raunen: ['Ein Aufschrei geht durchs Stadion.', 'Die Leute auf der Tribüne raufen sich die Haare.', 'Ein lautes „Oh!“ von den Rängen.', 'Das Publikum ist schon aufgesprungen.'],
  zeitgeist: ['@-1984 Die Zuschauer auf den Stehrängen stehen dicht an dicht.'],
};
