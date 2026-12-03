// =============================================================================
// Ablaufjahr für Hinweise auf Regel- und Epochenwechsel
// -----------------------------------------------------------------------------
// Sätze wie „Seit dem Bosman-Urteil …“ oder „Seit der Rückpassregel …“ sind nur
// in den ersten Jahren nach dem Wechsel eine Neuigkeit. Danach ist die Regel
// selbstverständlich: der Hinweis entfällt oder wird neutral formuliert.
// Ticker-Sätze tragen ihr Ablaufjahr direkt im Tag („@1992-2001 …“).
// =============================================================================

/** So viele Jahre gilt ein Regelwechsel als Neuigkeit. */
export const RULE_NEWS_YEARS = 10;

/** Ist die Regel aus `since` im Jahr `year` noch neu genug für einen „Seit …“-Hinweis? */
export function isRuleNews(since: number, year: number): boolean {
  return year < since + RULE_NEWS_YEARS;
}
