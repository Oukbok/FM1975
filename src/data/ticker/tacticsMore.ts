// =============================================================================
// Zusatz-Varianten zu tactics.ts (Wunsch Pascal 12/2026: je Szene mindestens
// zehn Varianten). Gleiche Regeln: Handelnder + Ausgang je Zeile, keine
// gezählten Aktionen (Ecke, Schuss, Foul, Abseits), Epochenbegriffe mit Grenze.
// Angehängt in tactics.ts (`TACTIC_TEXT`).
// =============================================================================
import type { Grammar } from './grammar';

export const TACTIC_MORE: Grammar = {
  tac_style_att: [
    '{tn} rückt geschlossen auf, {p} bekommt den Ball 20 Meter vor dem Tor – {d} geht dazwischen und klärt.',
    'Sogar der Innenverteidiger ist mit vorn: {p} köpft den Abpraller zurück in den Strafraum, {k} fängt den Ball.',
  ],
  tac_style_def: [
    '{p} spielt den Ball lieber zurück als nach vorn, {d} läuft ins Leere. {tn} bleibt kompakt.',
    'Ein Angreifer allein gegen drei: {p} legt den Ball zurück ins Mittelfeld, statt das Dribbling zu suchen.',
  ],
  tac_style_counter: [
    '{p} erobert den Ball in der eigenen Hälfte und schickt ihn sofort in die Tiefe – {k} läuft heraus und ist zuerst dran.',
    '{tn} wartet auf den Fehler von {o}: {d} verliert den Ball, {p} treibt ihn 30 Meter nach vorn, dann wird er gestellt und verliert ihn.',
  ],
  tac_long: [
    '{k_t} schlägt weit ab, {p} setzt sich im Kopfballduell gegen {d} durch – der zweite Ball rollt ins Seitenaus.',
    '{p} sucht sofort den langen Ball auf die Spitze, {d} läuft ihn ab und spielt ihn zurück.',
  ],
  tac_short: [
    '{p} lässt sich anspielen, spielt kurz zurück und bekommt den Ball sofort wieder – {d} läuft vergeblich hinterher.',
    '{tn} spielt flach aus der eigenen Hälfte heraus, {p} verliert den Ball dabei gegen {d}.',
  ],
  tac_fast: [
    '{p} nimmt den Ball im Lauf mit und spielt ihn sofort weiter, {d} kommt nicht hinterher – der Steilpass ist aber zu lang. Abstoß.',
    'Ballgewinn und sofort nach vorn: {p} sucht den Pass in die Spitze, {d} streckt sich und fängt ihn ab.',
  ],
  tac_slow: [
    '{p} spielt den Ball zurück zum Torwart, {k_t} lässt sich Zeit – {d} läuft gar nicht erst an.',
    '{tn} lässt den Ball von links nach rechts laufen, {p} findet keine Lücke und spielt zurück.',
  ],
  tac_wide: [
    '{p} bleibt ganz breit an der Linie, der Seitenwechsel erreicht ihn – {d} stellt ihn und erzwingt einen Einwurf.',
    '{tn} spielt konsequent über die Flügel: {p} dribbelt bis zur Grundlinie, {d} grätscht den Ball ins Toraus. Abstoß.',
  ],
  tac_narrow: [
    '{p} sucht den kurzen Pass durch das dichte Zentrum, {d} spitzelt den Ball weg.',
    'Alle zentral: {p} legt quer zum Mitspieler, {d} fängt den Pass ab.',
  ],
  tac_cross_high: [
    '{p} schlägt den Ball hoch an den Fünfmeterraum, {k} springt höher als alle und fängt ihn.',
    'Hoher Ball von {p} an den Elfmeterpunkt, {d} köpft ihn bis zur Mittellinie.',
  ],
  tac_cross_low: [
    '{p} spielt den Ball flach an den kurzen Pfosten, {d} ist mit dem Fuß dazwischen.',
    'Flach in den Rückraum: {p} findet den Mitspieler nicht, {d} nimmt den Ball auf.',
  ],
  tac_def_att: [
    '{tn} verteidigt schon an der Mittellinie, {p} fängt den Querpass von {d} ab.',
    '{p} geht weit aus der Abwehr heraus und gewinnt das Kopfballduell gegen {d}. Ball für {t}.',
  ],
  tac_def_def: [
    '{p} bleibt tief in der eigenen Hälfte und köpft die Flanke von {d} aus dem Strafraum.',
    '{tn} zieht sich weit zurück, {d} dribbelt bis an den Strafraum – dort nimmt {p} ihm den Ball weg.',
  ],
  tac_press_high: [
    '@1988- {p} läuft {d} sofort nach dem Abstoß an, der Ball landet im Seitenaus. Einwurf für {t}.',
    '{p} stört {d} schon am Strafraum von {o}, der spielt den Ball hektisch zurück zu {k}.',
  ],
  tac_press_low: [
    '{d} darf den Ball bis zur Mittellinie tragen, dort fängt {p} den Pass in die Spitze ab.',
    '{tn} steht abwartend in der eigenen Hälfte, {d} spielt quer – {p} läuft den Ball ab.',
  ],
  tac_line_high: [
    '{p} rückt mit der Abwehrreihe weit auf, {d} muss den Ball zurückspielen.',
    'Langer Ball hinter die hoch stehende Abwehr – {p} dreht sich um und läuft {d} den Ball ab.',
  ],
  tac_line_low: [
    '{p} bleibt mit der Abwehr am eigenen Strafraum, {d} findet hinter ihr keinen Platz und spielt zurück.',
    '{tn} verteidigt nah am eigenen Tor, die Hereingabe von {d} köpft {p} aus dem Fünfmeterraum.',
  ],
  tac_hard: [
    '{p} geht mit dem ganzen Körper in den Zweikampf, {d} verliert den Ball. Der Schiedsrichter lässt weiterlaufen.',
    '{p} rempelt {d} an der Seitenlinie vom Ball, Einwurf für {t}.',
  ],
  tac_fair: [
    '{p} bleibt auf den Beinen und wartet, bis {d} sich den Ball zu weit vorlegt – dann spitzelt er ihn weg.',
    '{p} verzichtet auf die Grätsche, begleitet {d} an die Seitenlinie und erzwingt einen Einwurf.',
  ],
  tac_effort_high: [
    '{p} sprintet einem langen Ball hinterher, den keiner mehr erreicht – doch er holt ihn sich vor {d}.',
    '{p} läuft nach einer Minute Dauerlauf noch einmal an und erobert den Ball von {d}.',
  ],
  tac_effort_low: [
    '{p} lässt {d} den Ball in Ruhe annehmen und trabt nur hinterher.',
    '{p} macht den Weg zurück nicht mit, {d} spielt den freien Mann an – ein Mitspieler muss den Ball ins Seitenaus klären.',
  ],
  tac_man: [
    '{p} bleibt seinem Gegenspieler {d} auf den Fersen und spitzelt den Ball weg, als der sich drehen will.',
    '{d} läuft bis an die Mittellinie, {p} geht jeden Meter mit – der Ball landet bei {t}.',
  ],
  tac_zone: [
    '{p} bleibt in seinem Raum, {d} läuft hinein – und der Pass auf ihn wird abgefangen.',
    '{tn} verschiebt als Block, {d} findet keine Anspielstation und spielt den Ball zurück.',
  ],
  tac_trap: [
    '{p} rückt im richtigen Moment heraus, {d} steht plötzlich ohne Raum und verliert den Ball.',
    'Die Abwehr von {t} schiebt auf ein Zeichen von {p} heraus – {d} spielt den Ball zurück zum Torwart.',
  ],
  tac_cpress: [
    '{p} erobert den Ball gleich nach dem Verlust zurück, {d} schaut ihm nur hinterher.',
    '{d} will den Gegenstoß einleiten, doch {p} und ein Mitspieler sind sofort da. Ball für {t}.',
  ],
  tac_shape_deep: [
    '{p} rückt ohne Ball in die Abwehrreihe ein und fängt den Steilpass von {d} ab.',
    '{tn} steht gegen den Ball mit vielen Leuten hinten, {d} spielt quer – {p} läuft den Pass ab.',
  ],
  tac_shape_high: [
    '{p} rückt gegen den Ball mit in die erste Reihe, {d} spielt hektisch zurück zu {k}.',
    '{tn} stellt den Aufbau von {o} mit vielen Spielern zu, {p} gewinnt den Ball gegen {d}.',
  ],
};
