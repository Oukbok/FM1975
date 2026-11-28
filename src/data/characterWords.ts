// =============================================================================
// Charakter und Einstellung (Wunsch Pascal: sichtbar, nicht mehr verdeckt) –
// Beschriftungen, Stufen-Worte und Wirkung je Wert. Einzige Textquelle für
// Spielerprofil (Reiter „Charakter“), i-Hilfen (data/infoTexts.ts) und
// game/characterView.ts (`characterOf`, auch für weitere Oberflächen).
// Die Sätze in CHARACTER_INFO beschreiben ehrlich, wofür die Engine den Wert
// benutzt – bei Engine-Änderungen mitziehen.
// =============================================================================

/** Die fünf Charakterwerte (Felder in `Player.development`, je 1–100). */
export type CharacterKey = 'professionalism' | 'ambition' | 'adaptability' | 'consistency' | 'bigMatchTemperament';

/** Reihenfolge der Anzeige. */
export const CHARACTER_KEYS: CharacterKey[] = ['professionalism', 'ambition', 'adaptability', 'consistency', 'bigMatchTemperament'];

export const CHARACTER_LABEL: Record<CharacterKey, string> = {
  professionalism: 'Professionalität',
  ambition: 'Ehrgeiz',
  adaptability: 'Anpassungsfähigkeit',
  consistency: 'Konstanz',
  bigMatchTemperament: 'Nervenstärke',
};

/** Stufen 1–5 in Worten (Index = Stufe − 1). */
export const LEVEL_WORDS = ['sehr niedrig', 'niedrig', 'mittel', 'hoch', 'sehr hoch'] as const;

/** Untergrenzen der Stufen 2–5 auf der Skala 0–100 (darunter Stufe 1). */
export const LEVEL_MIN = [35, 50, 65, 80] as const;

/** Ein Satz je Wert: was er im Spiel bewirkt (engine/development.ts, engine/match/skills.ts, Kabine …). */
export const CHARACTER_INFO: Record<CharacterKey, string> = {
  professionalism: 'Wie ernst er Training und Lebenswandel nimmt: treibt mit Ehrgeiz und Lauffreudigkeit die Entwicklung an (in der Jugend besonders), bremst im Alter den Abbau, wirkt ruhig in der Kabine – wenig Professionelle fallen eher durch Eskapaden auf.',
  ambition: 'Wie sehr er nach oben will: beschleunigt die Entwicklung und macht mit 24–27 noch einen späten Leistungssprung möglich, verlangt aber mehr Gehalt, verlängert ungern bei kleineren Vereinen und lässt sich leichter weglocken.',
  adaptability: 'Wie schnell er sich in neuer Umgebung zurechtfindet: lernt die Sprache schneller, kommt in Kabine und Mannschaft eher an, lässt sich besser beruhigen und wechselt als Jugendlicher eher den Verein.',
  consistency: 'Wie gleichmäßig er spielt: Unbeständige haben häufiger schwache Tage und schwanken stärker von Spiel zu Spiel, Konstante liefern Woche für Woche (Erfahrung hilft zusätzlich).',
  bigMatchTemperament: 'Wie er mit Druck umgeht: wirkt mit der Ruhe am Ball in Derbys, Pokal- und Europapokalspielen, engen Schlussphasen und im Elfmeterschießen – bis etwa ±6 % Leistung.',
};

/** Sätze im Scout-Bericht (Reiter „Bericht“) – nur für Stufe 1 (`low`) bzw. Stufe 5 (`top`). */
export const CHARACTER_REPORT: Partial<Record<CharacterKey, { low?: string; top?: string }>> = {
  consistency: { low: 'schwankt stark zwischen guten und schwachen Tagen', top: 'liefert Woche für Woche – ein Uhrwerk' },
  bigMatchTemperament: { low: 'wirkt in wichtigen Spielen nervös', top: 'Nerven aus Stahl, wenn es darauf ankommt' },
  professionalism: { low: 'lässt es im Training gern ruhig angehen', top: 'trainiert wie ein Weltmeister' },
  ambition: { low: 'mit dem Erreichten zufrieden', top: 'will unbedingt ganz nach oben' },
};

/** Stufe 1–5 eines Werts 0–100. */
export function levelOf(v: number): 1 | 2 | 3 | 4 | 5 {
  let l = 1;
  for (const m of LEVEL_MIN) if (v >= m) l++;
  return l as 1 | 2 | 3 | 4 | 5;
}
