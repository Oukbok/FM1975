// =============================================================================
// Einschätzungen der VERDECKTEN Spielerwerte – nur Worte, nie Zahlen.
// Verdeckt sind nur noch Verletzungsanfälligkeit (körperlich) und Entwicklungstempo;
// Charakter und Einstellung (Konstanz, Nervenstärke, Professionalität …) sind
// sichtbar – Texte in data/characterWords.ts, Anzeige über game/characterView.ts.
// Je Wert Stufen von niedrig nach hoch: [Untergrenze 0–100, Urteil].
// Genutzt von game/hiddenTraits.ts (Treffsicherheit nach Kenntnis von Trainerteam/Scouts).
// Die Stufen-Nummer (0 = unterste) steuert auch die Sätze im Scout-Bericht.
// =============================================================================
export type HiddenTrait = 'verletzung' | 'tempo';

export const HIDDEN_WORDS: Record<HiddenTrait, [number, string][]> = {
  verletzung: [[0, 'kaum kleinzukriegen'], [12, 'robust'], [30, 'normal'], [55, 'anfällig'], [72, 'sehr verletzungsanfällig']],
  tempo: [[0, 'lernt langsam'], [35, 'normal'], [62, 'lernt schnell'], [82, 'saugt alles auf']],
};

export const HIDDEN_LABEL: Record<HiddenTrait, string> = {
  verletzung: 'Verletzungsanfälligkeit', tempo: 'Entwicklungstempo',
};

/** Sätze im Scout-Bericht je Stufe (nur ganz unten/ganz oben). */
export const HIDDEN_REPORT: Partial<Record<HiddenTrait, { low?: string; high?: string; top?: string }>> = {
  verletzung: { high: 'muss körperlich geschont werden – verletzungsanfällig' },
};
