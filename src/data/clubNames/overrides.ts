// =============================================================================
// Handgesetzte Heimatnamen („<land>|<deutscher Spielname>“ → Name), wo die Regeln nicht passen
// oder ein Name einem echten Verein zu nahe käme. Nur erfundene Namen eintragen.
// =============================================================================
export const OVERRIDES: Record<string, string> = {
  'bra|Rio Stern': 'Estrela do Rio',
  'gha|Accra Regenbogen': 'Accra Rainbow Stars',
  'lux|Düdelingen Stade': 'Stade Dudelange',
  'ita|Pro Vercelli': 'Libertas Vercelli',
};
