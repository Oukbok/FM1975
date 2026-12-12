// Wörter, die die DOM-Automatik NICHT allein übersetzt, weil sie auch Namen sein
// können (Nachnamen, Vereinsteile wie „Rot“). Wo sie als Wort gemeint sind, übersetzt
// der Code ausdrücklich mit t('…'). Liste erzeugt/geprüft von scripts/i18n/check.mjs.
export const AMBIGUOUS = new Set<string>([
  // Sprachnamen stehen immer in ihrer eigenen Sprache.
  'Deutsch', 'English',
]);
