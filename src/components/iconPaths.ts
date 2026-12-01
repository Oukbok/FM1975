// =============================================================================
// ICON-SET "Set C" (Duotone / Flat modern) — Single Source of Truth
// =============================================================================
// Alle 14 UI-Icons als reines Inline-SVG (viewBox 0 0 24 24, gleiche optische
// Größe/Gewicht). Zweifarbig: Off-White-Basis + GENAU EIN türkises Akzent-
// element pro Icon. Farben werden über die Platzhalter %BASE% / %ACCENT%
// eingesetzt und beim Laden durch feste Hex-Werte ersetzt:
//   Off-White  #f2eeea  (= Theme var(--text))
//   Türkis     #f1a037  (= Theme var(--accent))
// Dieselben Rohdaten erzeugen via scripts/gen-icons.mjs die einzelnen
// images/icons/*.svg — Stil bleibt garantiert identisch.
// Satz 3 ab 12/2026 (Wunsch Pascal: kräftige Verläufe wie eine Regenbogen-Blende, ohne Bezug zur
// Vereinsfarbe; Prompt im Projektordner symbole/prompt-satz-3.md). Farbige Symbole bringen ihre
// <linearGradient>-Verläufe fest mit (Palette Rot/Orange/Gelb/Grün/Blau/Violett, auf hellem und
// dunklem Grund lesbar); Bedienzeichen bleiben einfarbig über currentColor.
// Verlaufs-IDs macht <Icon> je Einsatz eindeutig (uniqueSvgIds). Alte Platzhalter (%BASE% …)
// nutzen nur noch Einträge, die nicht im neuen Satz sind (captain, STATUS_SHAPES).
// Neue Icons: hier einen weiteren Eintrag ergänzen.
// =============================================================================

/** Feste Icon-Farben (bewusst hart kodiert für Pixel-Konsistenz mit den .svg). */
export const BASE = '#f2eeea';
export const ACCENT = '#f1a037';

/**
 * Roh-Markup je Icon (nur SVG-Kindelemente, ohne <svg>-Rahmen).
 * Attribut-Schreibweise (kebab-case), da als HTML in die DOM injiziert.
 */
export const RAW: Record<string, string> = {
  // Neues Spiel — grünes Play-Dreieck (Satz 2026, ChatGPT)
  newGame:
    '<defs><linearGradient id="newGame-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient><linearGradient id="newGame-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M5 3.5Q5 1.5 6.8 2.5L20.5 10.7Q22.5 12 20.5 13.3L6.8 21.5Q5 22.5 5 20.5Z" fill="url(#newGame-g1)"/><path d="M5 3.5Q5 1.5 6.8 2.5L10 4.4V19.6L6.8 21.5Q5 22.5 5 20.5Z" fill="url(#newGame-g2)" fill-opacity="0.85"/>',

  // Spiel laden — offener Ordner, blauer Pfeil nach unten
  loadGame:
    '<defs><linearGradient id="loadGame-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient><linearGradient id="loadGame-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M2 19V5Q2 3.5 3.5 3.5H8L10.5 6H19Q20.5 6 20.5 7.5V9H6Q4.5 9 4.1 10.5Z" fill="url(#loadGame-g1)"/><path d="M2 19L4.5 10.5H21Q22.5 10.5 22 12L19.8 19Q19.4 20.5 18 20.5H3.5Q2 20.5 2 19Z" fill="url(#loadGame-g1)" fill-opacity="0.9"/><path d="M13.75 2.75V14M10 10.25L13.75 14L17.5 10.25" fill="none" stroke="url(#loadGame-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',

  // Einstellungen — Zahnrad mit echtem Loch (evenodd-Ring statt Maske, damit keine doppelten IDs im DOM), grauer Innenring
  settings:
    '<defs><linearGradient id="settings-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient><linearGradient id="settings-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M19.528,9.368 L19.658,9.771 Q19.795,10.2 20.233,10.099 L21.793,9.739 Q22.231,9.638 22.231,10.088 L22.231,13.912 Q22.231,14.362 21.793,14.261 L20.233,13.901 Q19.795,13.8 19.658,14.229 L19.528,14.632 Q19.391,15.061 19.185,15.461 L18.99,15.839 Q18.784,16.239 19.166,16.477 L20.523,17.326 Q20.905,17.564 20.587,17.882 L17.882,20.587 Q17.564,20.905 17.326,20.523 L16.477,19.166 Q16.239,18.784 15.839,18.99 L15.461,19.185 Q15.061,19.391 14.632,19.528 L14.229,19.658 Q13.8,19.795 13.901,20.233 L14.261,21.793 Q14.362,22.231 13.912,22.231 L10.088,22.231 Q9.638,22.231 9.739,21.793 L10.099,20.233 Q10.2,19.795 9.771,19.658 L9.368,19.528 Q8.939,19.391 8.539,19.185 L8.161,18.99 Q7.761,18.784 7.523,19.166 L6.674,20.523 Q6.436,20.905 6.118,20.587 L3.413,17.882 Q3.095,17.564 3.477,17.326 L4.834,16.477 Q5.216,16.239 5.01,15.839 L4.815,15.461 Q4.609,15.061 4.472,14.632 L4.342,14.229 Q4.205,13.8 3.767,13.901 L2.207,14.261 Q1.769,14.362 1.769,13.912 L1.769,10.088 Q1.769,9.638 2.207,9.739 L3.767,10.099 Q4.205,10.2 4.342,9.771 L4.472,9.368 Q4.609,8.939 4.815,8.539 L5.01,8.161 Q5.216,7.761 4.834,7.523 L3.477,6.674 Q3.095,6.436 3.413,6.118 L6.118,3.413 Q6.436,3.095 6.674,3.477 L7.523,4.834 Q7.761,5.216 8.161,5.01 L8.539,4.815 Q8.939,4.609 9.368,4.472 L9.771,4.342 Q10.2,4.205 10.099,3.767 L9.739,2.207 Q9.638,1.769 10.088,1.769 L13.912,1.769 Q14.362,1.769 14.261,2.207 L13.901,3.767 Q13.8,4.205 14.229,4.342 L14.632,4.472 Q15.061,4.609 15.461,4.815 L15.839,5.01 Q16.239,5.216 16.477,4.834 L17.326,3.477 Q17.564,3.095 17.882,3.413 L20.587,6.118 Q20.905,6.436 20.523,6.674 L19.166,7.523 Q18.784,7.761 18.99,8.161 L19.185,8.539 Q19.391,8.939 19.528,9.368 Z" fill="url(#settings-g1)" fill-rule="evenodd"/><path d="M19 12A7 7 0 1 1 5 12A7 7 0 1 1 19 12Z" fill="url(#settings-g2)" fill-rule="evenodd" fill-opacity="0.9"/>',

  // Spiel verlassen — rotes Power-Symbol
  quit:
    '<defs><linearGradient id="quit-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient></defs><path d="M6.3 5.2A9 9 0 1 0 17.7 5.2M12 2V11" fill="none" stroke="url(#quit-g1)" stroke-width="2.5" stroke-linecap="round"/>',

  // 5) Spielplan — weißer Kalender mit türkisen Tages-Kacheln
  schedule:
    '<defs><linearGradient id="schedule-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient><linearGradient id="schedule-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M3.5 5H20.5Q22 5 22 6.5V20.5Q22 22 20.5 22H3.5Q2 22 2 20.5V6.5Q2 5 3.5 5ZM4.5 10V19.5H19.5V10Z" fill="url(#schedule-g1)" fill-rule="evenodd"/><path d="M7 2V6M17 2V6" fill="none" stroke="url(#schedule-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 12H9V16H6ZM10.5 12H13.5V16H10.5ZM15 12H18V16H15Z" fill="url(#schedule-g2)"/>',

  // 6) Kader — drei Personen, vordere türkis, hintere weiß
  squad:
    '<defs><linearGradient id="squad-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="squad-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient><linearGradient id="squad-g3" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient></defs><path d="M8.2 7A2.8 2.8 0 1 1 2.6 7A2.8 2.8 0 1 1 8.2 7ZM1.5 16.8V15Q1.5 11 5.4 11Q9.3 11 9.3 15V16.8Z" fill="url(#squad-g2)"/><path d="M21.4 7A2.8 2.8 0 1 1 15.8 7A2.8 2.8 0 1 1 21.4 7ZM14.7 16.8V15Q14.7 11 18.6 11Q22.5 11 22.5 15V16.8Z" fill="url(#squad-g3)"/><path d="M15.4 10A3.4 3.4 0 1 1 8.6 10A3.4 3.4 0 1 1 15.4 10ZM6 21V19Q6 14.3 12 14.3Q18 14.3 18 19V21Z" fill="url(#squad-g1)" fill-opacity="0.9"/>',

  // 7) Aufstellung — weißes Spielfeld mit türkisen Formationspunkten
  lineup:
    '<defs><linearGradient id="lineup-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient><linearGradient id="lineup-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M3.5 2H20.5Q22 2 22 3.5V20.5Q22 22 20.5 22H3.5Q2 22 2 20.5V3.5Q2 2 3.5 2ZM4.5 4.5V19.5H19.5V4.5Z" fill="url(#lineup-g1)" fill-rule="evenodd"/><path d="M4.5 12H19.5" fill="none" stroke="url(#lineup-g1)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.7 7.5A1.7 1.7 0 1 1 6.3 7.5A1.7 1.7 0 1 1 9.7 7.5ZM17.7 7.5A1.7 1.7 0 1 1 14.3 7.5A1.7 1.7 0 1 1 17.7 7.5ZM9.7 16.5A1.7 1.7 0 1 1 6.3 16.5A1.7 1.7 0 1 1 9.7 16.5ZM17.7 16.5A1.7 1.7 0 1 1 14.3 16.5A1.7 1.7 0 1 1 17.7 16.5Z" fill="url(#lineup-g2)"/>',

  // 8) Transfers — türkise Kreis-Pfeile um weißen Münzstapel
  transfers:
    '<defs><linearGradient id="transfers-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient><linearGradient id="transfers-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient></defs><path d="M7 9Q12 6 17 9V11Q12 14 7 11ZM7 13Q12 16 17 13V16Q12 19 7 16Z" fill="url(#transfers-g1)"/><path d="M3 11Q3 2 13 2M10.5 4.5L13 2L10.5 1.5M21 13Q21 22 11 22M13.5 19.5L11 22L13.5 22.5" fill="none" stroke="url(#transfers-g2)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',

  // 9) Pokal — weiße Trophäe mit türkisem Stern
  trophy:
    '<defs><linearGradient id="trophy-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M6 4H3.5Q2 4 2 5.5V8Q2 12.5 7.5 13V10.5Q4.5 10 4.5 8V6.5H6ZM18 4H20.5Q22 4 22 5.5V8Q22 12.5 16.5 13V10.5Q19.5 10 19.5 8V6.5H18Z" fill="url(#trophy-g1)"/><path d="M10.75 14H13.25V19H16Q17.5 19 17.5 20.5V22H6.5V20.5Q6.5 19 8 19H10.75Z" fill="url(#trophy-g1)"/><path d="M6 2H18V9Q18 15.5 12 16Q6 15.5 6 9ZM12 5 13.05 7.1 15.4 7.45 13.7 9.1 14.1 11.45 12 10.35 9.9 11.45 10.3 9.1 8.6 7.45 10.95 7.1Z" fill="url(#trophy-g1)" fill-rule="evenodd"/>',

  // 10) Finanzen — weiße Münzstapel + türkises Balkendiagramm
  finances:
    '<defs><linearGradient id="finances-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient><linearGradient id="finances-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient></defs><path d="M11 12Q11 10.5 12.5 10.5H14V21H11ZM15.25 8Q15.25 6.5 16.75 6.5H18.25V21H15.25ZM19.5 3.5Q19.5 2 21 2H22.5V21H19.5Z" fill="url(#finances-g2)"/><path d="M2.75 14H7.25Q8.5 14 8.5 15.25V15.75Q8.5 17 7.25 17H2.75Q1.5 17 1.5 15.75V15.25Q1.5 14 2.75 14ZM2.75 18.5H7.25Q8.5 18.5 8.5 19.75V20.25Q8.5 21.5 7.25 21.5H2.75Q1.5 21.5 1.5 20.25V19.75Q1.5 18.5 2.75 18.5Z" fill="url(#finances-g1)"/><path d="M10.25 9.5H14.75Q16 9.5 16 10.75V11.25Q16 12.5 14.75 12.5H10.25Q9 12.5 9 11.25V10.75Q9 9.5 10.25 9.5ZM10.25 14H14.75Q16 14 16 15.25V15.75Q16 17 14.75 17H10.25Q9 17 9 15.75V15.25Q9 14 10.25 14ZM10.25 18.5H14.75Q16 18.5 16 19.75V20.25Q16 21.5 14.75 21.5H10.25Q9 21.5 9 20.25V19.75Q9 18.5 10.25 18.5Z" fill="url(#finances-g1)"/>',

  // 11) Stadion — weiße Stadionschüssel mit türkisen Flutlichtern + Eingang
  stadium:
    '<defs><linearGradient id="stadium-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="stadium-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M2 11Q12 5 22 11V17Q12 25 2 17ZM5 12.5Q12 16 19 12.5Q12 9 5 12.5Z" fill="url(#stadium-g1)" fill-rule="evenodd"/><path d="M5 9V3M19 9V3M2.75 3H7.25M16.75 3H21.25" fill="none" stroke="url(#stadium-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',

  // 12) Nachrichten — weiße Zeitung mit türkisem Bild-Block (Textzeilen ausgestanzt)
  news:
    '<defs><linearGradient id="news-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="news-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M3.5 3H17.5Q19 3 19 4.5V21H4Q2 21 2 19V4.5Q2 3 3.5 3ZM5 6V12H10V6ZM12.5 6V8.5H16.5V6ZM12.5 10V12.5H16.5V10ZM5 15V17.5H16.5V15Z" fill="url(#news-g1)" fill-rule="evenodd"/><path d="M19 8H22V19Q22 21 19 21Z" fill="url(#news-g2)"/>',

  // Speichern — Diskette, Etikett ausgestanzt, blauer Schieber
  save:
    '<defs><linearGradient id="save-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="save-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient></defs><path d="M4 2H17L22 7V20.5Q22 22 20.5 22H3.5Q2 22 2 20.5V3.5Q2 2 4 2ZM6 4.5V9H15V4.5Z" fill="url(#save-g1)" fill-rule="evenodd"/><path d="M6 22V14Q6 12.5 7.5 12.5H16.5Q18 12.5 18 14V22Z" fill="url(#save-g2)" fill-opacity="0.9"/>',

  // 14) Spiel/Anpfiff — klassischer Fußball: weiße Kugel mit türkisen Fünfecken
  matchball:
    '<defs><linearGradient id="matchball-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M22.5 12A10.5 10.5 0 1 1 1.5 12A10.5 10.5 0 1 1 22.5 12ZM12.000 8.000L15.804 10.764L14.351 15.236L9.649 15.236L8.196 10.764ZM12.000 2.400L13.712 3.644L13.058 5.656L10.942 5.656L10.288 3.644ZM21.130 9.033L20.476 11.046L18.360 11.046L17.706 9.033L19.418 7.790ZM17.643 19.767L15.527 19.767L14.873 17.754L16.585 16.510L18.297 17.754ZM6.357 19.767L5.703 17.754L7.415 16.510L9.127 17.754L8.473 19.767ZM2.870 9.033L4.582 7.790L6.294 9.033L5.640 11.046L3.524 11.046Z" fill="url(#matchball-g1)" fill-rule="evenodd"/>',

  // 14b) Spiel (Kalender) — rein weisser Fussball: weisse Kugel, Muster als feine dunkle Nahtlinien
  matchballwhite:
    '<defs><linearGradient id="matchballwhite-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient></defs><path d="M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12ZM19.5 12A7.5 7.5 0 1 1 4.5 12A7.5 7.5 0 1 1 19.5 12Z" fill="url(#matchballwhite-g1)" fill-rule="evenodd"/><path d="M12 7L16.8 10.5L15 16H9L7.2 10.5L12 7V2M16.8 10.5L21.5 9M15 16L18 20M9 16L6 20M7.2 10.5L2.5 9" fill="none" stroke="url(#matchballwhite-g1)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',

  // 15) Zentrale — 2x2-Kachelraster, obere linke Kachel türkis
  zentrale:
    '<defs><linearGradient id="zentrale-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="zentrale-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient><linearGradient id="zentrale-g3" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><rect x="2" y="2" width="9" height="9" rx="1.5" fill="url(#zentrale-g1)"/><rect x="13" y="2" width="9" height="9" rx="1.5" fill="url(#zentrale-g2)"/><rect x="2" y="13" width="9" height="9" rx="1.5" fill="url(#zentrale-g3)"/><rect x="13" y="13" width="9" height="9" rx="1.5" fill="url(#zentrale-g1)"/>',

  // 16) Presse — türkises Mikrofon mit weißem Ständer/Bügel
  presse:
    '<defs><linearGradient id="presse-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient><linearGradient id="presse-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient></defs><rect x="8" y="2" width="8" height="12" rx="4" fill="url(#presse-g1)"/><path d="M5 10V11Q5 18 12 18Q19 18 19 11V10M12 18V22M8 22H16" fill="none" stroke="url(#presse-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',

  // 17) Kalender — weißer Kalenderrahmen mit einem türkisen markierten Tag
  kalender:
    '<defs><linearGradient id="kalender-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="kalender-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient></defs><path d="M3.5 5H20.5Q22 5 22 6.5V20.5Q22 22 20.5 22H3.5Q2 22 2 20.5V6.5Q2 5 3.5 5ZM4.5 10V19.5H19.5V10Z" fill="url(#kalender-g1)" fill-rule="evenodd"/><path d="M7 2V6M17 2V6" fill="none" stroke="url(#kalender-g1)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="11.5" y="12" width="5.5" height="5.5" rx="1.5" fill="url(#kalender-g2)"/>',

  // 18) Training — weiße Zielscheibe mit türkisem Zentrum
  training:
    '<defs><linearGradient id="training-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient><linearGradient id="training-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient></defs><path d="M22.5 12A10.5 10.5 0 1 1 1.5 12A10.5 10.5 0 1 1 22.5 12ZM20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12Z" fill="url(#training-g1)" fill-rule="evenodd"/><path d="M18 12A6 6 0 1 1 6 12A6 6 0 1 1 18 12ZM15.5 12A3.5 3.5 0 1 1 8.5 12A3.5 3.5 0 1 1 15.5 12Z" fill="url(#training-g2)" fill-rule="evenodd"/><circle cx="12" cy="12" r="1.5" fill="url(#training-g1)"/>',

  // 19) Jugend — weißes Wappen mit türkisem Stern
  youth:
    '<defs><linearGradient id="youth-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient><linearGradient id="youth-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M3 3Q12 0 21 3V10Q21 17 12 22Q3 17 3 10Z" fill="url(#youth-g1)"/><path d="M12 5L13.7 8.5L17.6 9L14.8 11.7L15.5 15.6L12 13.8L8.5 15.6L9.2 11.7L6.4 9L10.3 8.5Z" fill="url(#youth-g2)"/>',

  // 20) Mitarbeiter — weiße Person mit türkiser Krawatte
  staff:
    '<defs><linearGradient id="staff-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient><linearGradient id="staff-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><circle cx="12" cy="6" r="4.5" fill="url(#staff-g1)"/><path d="M3 22V19Q3 12 12 12Q21 12 21 19V22Z" fill="url(#staff-g1)"/><path d="M10 13H14L13 16L14 20L12 22L10 20L11 16Z" fill="url(#staff-g2)"/>',

  // 21) Vereinsgelände — zwei Gebäude, das größere türkis
  facilities:
    '<defs><linearGradient id="facilities-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="facilities-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient></defs><path d="M3.5 2H11.5Q13 2 13 3.5V22H2V3.5Q2 2 3.5 2ZM5 6V9H10V6ZM5 12V15H10V12Z" fill="url(#facilities-g1)" fill-rule="evenodd"/><path d="M14.5 8H20.5Q22 8 22 9.5V22H14.5ZM17 12V15H19.5V12ZM17 17V19.5H19.5V17Z" fill="url(#facilities-g2)" fill-rule="evenodd"/>',

  // 22) Statistiken/Tabelle — weißer Tabellenrahmen mit türkiser Kopfzeile
  stats:
    '<defs><linearGradient id="stats-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="stats-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient></defs><path d="M3.5 2H20.5Q22 2 22 3.5V20.5Q22 22 20.5 22H3.5Q2 22 2 20.5V3.5Q2 2 3.5 2ZM5 10V12.5H8V10ZM10.5 10V12.5H19V10ZM5 16V18.5H8V16ZM10.5 16V18.5H19V16Z" fill="url(#stats-g1)" fill-rule="evenodd"/><rect x="2" y="2" width="20" height="5" rx="1.5" fill="url(#stats-g2)"/>',

  // 23) Chronik — weiße Schriftrolle mit türkisen Textzeilen
  chronicle:
    '<defs><linearGradient id="chronicle-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient><linearGradient id="chronicle-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient></defs><path d="M6 2H19Q21 2 21 4V19Q21 22 18 22H5V6H3Q1.5 6 1.5 4Q1.5 2 6 2ZM8 7V9H17V7ZM8 11V13H17V11ZM8 15V17H14V15Z" fill="url(#chronicle-g1)" fill-rule="evenodd"/><path d="M2 18H15V19Q15 22 18 22H5Q2 22 2 19Z" fill="url(#chronicle-g2)"/>',

  // 24) Wiki — aufgeschlagenes Buch mit türkisem Buchrücken
  wiki:
    '<defs><linearGradient id="wiki-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="wiki-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient></defs><path d="M1.5 3Q7 1.5 10.75 5V22Q7 18.5 1.5 20Z" fill="url(#wiki-g1)"/><path d="M22.5 3Q17 1.5 13.25 5V22Q17 18.5 22.5 20Z" fill="url(#wiki-g2)"/>',

  // Menü — drei Balken, der mittlere in Vereinsfarbe
  menu:
    '<defs><linearGradient id="menu-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="menu-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient><linearGradient id="menu-g3" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient></defs><rect x="1.5" y="4" width="17" height="4" rx="1.5" fill="url(#menu-g1)"/><rect x="5.5" y="10" width="17" height="4" rx="1.5" fill="url(#menu-g2)"/><rect x="1.5" y="16" width="17" height="4" rx="1.5" fill="url(#menu-g3)"/>',

  // Hauptmenü — Haus, Tür in Vereinsfarbe
  mainmenu:
    '<defs><linearGradient id="mainmenu-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="mainmenu-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M3 9.5L12 2.5L21 9.5V20.5Q21 22 19.5 22H4.5Q3 22 3 20.5ZM10 15V22H14V15Z" fill="url(#mainmenu-g1)" fill-rule="evenodd"/><path d="M2.75 10.25L12 2.75L21.25 10.25" fill="none" stroke="url(#mainmenu-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',

  // 27) Verträge — weißes Dokument mit türkiser Unterschrift
  contracts:
    '<defs><linearGradient id="contracts-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient><linearGradient id="contracts-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M5 2H15L21 8V20.5Q21 22 19.5 22H4.5Q3 22 3 20.5V3.5Q3 2 5 2ZM14 2V9H21Z" fill="url(#contracts-g1)" fill-rule="evenodd"/><path d="M15.5 2L21 7.5H15.5Z" fill="url(#contracts-g2)"/><path d="M6.5 17Q9 11 10 16T14 17L17.5 15" fill="none" stroke="url(#contracts-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',

  // 28) Beobachtungsliste — weißes Auge mit türkiser Iris
  // Ort / Stadion — Stecknadel
  pin:
    '<defs><linearGradient id="pin-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient><linearGradient id="pin-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFB21A"/><stop offset="1" stop-color="#F27A00"/></linearGradient></defs><path d="M12 22.5Q3.5 15 3.5 10A8.5 8.5 0 1 1 20.5 10Q20.5 15 12 22.5ZM15.5 10A3.5 3.5 0 1 1 8.5 10A3.5 3.5 0 1 1 15.5 10Z" fill="url(#pin-g1)" fill-rule="evenodd"/><path d="M18 10A6 6 0 1 1 6 10A6 6 0 1 1 18 10ZM15.5 10A3.5 3.5 0 1 1 8.5 10A3.5 3.5 0 1 1 15.5 10Z" fill="url(#pin-g2)" fill-rule="evenodd"/>',

  watchlist:
    '<defs><linearGradient id="watchlist-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="watchlist-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient></defs><path d="M1.5 12Q12 -3 22.5 12Q12 27 1.5 12ZM4.8 12Q12 3 19.2 12Q12 21 4.8 12Z" fill="url(#watchlist-g1)" fill-rule="evenodd"/><path d="M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12ZM13.5 12A1.5 1.5 0 1 1 10.5 12A1.5 1.5 0 1 1 13.5 12Z" fill="url(#watchlist-g2)" fill-rule="evenodd"/>',

  // 29) Verhandlungen — zwei Sprechblasen, eine türkis
  negotiations:
    '<defs><linearGradient id="negotiations-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="negotiations-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient></defs><path d="M3.5 2H15Q17 2 17 4V12Q17 14 15 14H8L3 18V14Q1.5 14 1.5 12V4Q1.5 2 3.5 2Z" fill="url(#negotiations-g1)"/><path d="M10 9H20.5Q22.5 9 22.5 11V18Q22.5 20 20.5 20V22.5L16.5 20H10Q8 20 8 18V11Q8 9 10 9Z" fill="url(#negotiations-g2)" fill-opacity="0.85"/>',

  // 30) Sponsoring — weißes Preisschild mit türkisem Loch
  sponsoring:
    '<defs><linearGradient id="sponsoring-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient><linearGradient id="sponsoring-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient></defs><path d="M12 2H20.5Q22 2 22 3.5V12L12.5 21.5Q11 23 9.5 21.5L2.5 14.5Q1 13 2.5 11.5ZM18.5 7A2 2 0 1 0 14.5 7A2 2 0 1 0 18.5 7Z" fill="url(#sponsoring-g1)" fill-rule="evenodd"/><path d="M7 12L12 17" fill="none" stroke="url(#sponsoring-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',

  // 31) Fans — weißes Herz mit türkiser Herzschlaglinie
  // Fanartikel: Fan-Trikot (Akzent = Brustring)
  merch:
    '<defs><linearGradient id="merch-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient><linearGradient id="merch-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient></defs><path d="M7 2L2 6L1.5 10L6 12V22H18V12L22.5 10L22 6L17 2Q12 6 7 2Z" fill="url(#merch-g1)"/><path d="M6 12H18V16H6Z" fill="url(#merch-g2)" fill-opacity="0.9"/>',

  fans:
    '<defs><linearGradient id="fans-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient><linearGradient id="fans-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient></defs><path d="M3.5 3H20.5Q22 3 22 4.5V9H21V20.5H16V9H8V22H3V9H2V4.5Q2 3 3.5 3Z" fill="url(#fans-g1)"/><path d="M3 11H8V14H3ZM3 17H8V20H3ZM16 10H21V13H16ZM16 16H21V19H16ZM10 3H14V9H10Z" fill="url(#fans-g2)"/>',

  // 32) International — weiße Weltkugel mit türkisen Meridianen
  international:
    '<defs><linearGradient id="international-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="international-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient></defs><path d="M22.5 12A10.5 10.5 0 1 1 1.5 12A10.5 10.5 0 1 1 22.5 12ZM20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12Z" fill="url(#international-g1)" fill-rule="evenodd"/><path d="M3 12H21" fill="none" stroke="url(#international-g1)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 2Q4.5 12 12 22M12 2Q19.5 12 12 22" fill="none" stroke="url(#international-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',

  // 33) Marketing — weißes Megafon mit türkisen Schallwellen
  marketing:
    '<defs><linearGradient id="marketing-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFB21A"/><stop offset="1" stop-color="#F27A00"/></linearGradient><linearGradient id="marketing-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M4 12.2H8L10.2 21Q10.6 22.5 9.2 22.5H7.2Q6.2 22.5 5.9 21.5Z" fill="url(#marketing-g1)"/><g transform="translate(0 -0.8)"><path d="M3 7H7L15 3Q16.5 2.2 16.5 3.8V17Q16.5 18.5 15 17.8L7 14H3Q1.5 14 1.5 12.5V8.5Q1.5 7 3 7Z" fill="url(#marketing-g1)"/><path d="M18.5 7.5Q20 10.5 18.5 13.5M21 5Q23 10.5 21 16" fill="none" stroke="url(#marketing-g2)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // 34) Taktik — weißes Taktikboard mit türkisem gestricheltem Laufweg
  tactics:
    '<defs><linearGradient id="tactics-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient><linearGradient id="tactics-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M3.5 2H20.5Q22 2 22 3.5V20.5Q22 22 20.5 22H3.5Q2 22 2 20.5V3.5Q2 2 3.5 2ZM4.5 4.5V19.5H19.5V4.5Z" fill="url(#tactics-g1)" fill-rule="evenodd"/><path d="M6 6L9 9M9 6L6 9" fill="none" stroke="url(#tactics-g2)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.9 16.5A2.4 2.4 0 1 1 5.1 16.5A2.4 2.4 0 1 1 9.9 16.5ZM8.1 16.5A0.5999999999999999 0.5999999999999999 0 1 1 6.9 16.5A0.5999999999999999 0.5999999999999999 0 1 1 8.1 16.5Z" fill="url(#tactics-g2)" fill-rule="evenodd"/><path d="M13 17Q19 15 16 7M13 8L16 6L18.5 8.5" fill="none" stroke="url(#tactics-g2)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',

  // 35) Wetter — türkise Sonne mit Strahlen, davor weisse Wolke (leicht bewoelkt)
  weather:
    '<defs><linearGradient id="weather-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient><linearGradient id="weather-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><circle cx="9" cy="8" r="4.2" fill="url(#weather-g1)"/><path d="M9 2.75V3M3.3 3.3L3.8 3.8M2.75 9H3M15 3L14.4 3.6" fill="none" stroke="url(#weather-g1)" stroke-width="2.5" stroke-linecap="round"/><path d="M6.5 21Q1.5 21 1.5 16.5Q1.5 12.5 5.7 12Q6.8 7.5 11.5 7.5Q16 7.5 17.3 12Q22.5 12 22.5 16.6Q22.5 21 18 21Z" fill="url(#weather-g2)" fill-opacity="0.9"/>',

  // =========================================================================
  // DASHBOARD-KOPFSYMBOLE (Zentrale) — solide, monochrom weiße Glyphen,
  // exakt nach Mockup "Variante 12". Bewusst EINFARBIG (nur %BASE% + dunkle
  // Aussparung #14171d), damit sie 1:1 wie in der Vorlage aussehen.
  // =========================================================================

  // Vereinsüberblick — antikes Gebäude (Säulen + Giebel), wie Mockup
  dashVerein:
    '<defs><linearGradient id="dashVerein-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient><linearGradient id="dashVerein-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M3 2H21V10Q21 17.5 12 22.5Q3 17.5 3 10Z" fill="url(#dashVerein-g1)"/><path d="M3 5.5L21 11Q20.2 14.5 18.5 16.5L3.4 11.8Q3 10 3 8Z" fill="url(#dashVerein-g2)"/>',

  // Tabelle — massiver Pokal (rein weiß), wie Mockup
  dashTabelle:
    '<defs><linearGradient id="dashTabelle-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M2 4H22V8Q22 13 17 13H7Q2 13 2 8ZM4.5 6.5V8Q4.5 10.5 7 10.5H17Q19.5 10.5 19.5 8V6.5Z" fill="url(#dashTabelle-g1)" fill-rule="evenodd"/><path d="M5.5 2H18.5V9Q18.5 15 13.5 16V19H17Q18.5 19 18.5 20.5V22H5.5V20.5Q5.5 19 7 19H10.5V16Q5.5 15 5.5 9Z" fill="url(#dashTabelle-g1)"/>',

  // Nächstes Spiel — Fußball (weiß mit dunklen Segmenten), wie Mockup
  dashBall:
    '<defs><linearGradient id="dashBall-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient><linearGradient id="dashBall-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M22.5 12A10.5 10.5 0 1 1 1.5 12A10.5 10.5 0 1 1 22.5 12ZM11.141 7.278L11.219 2.833L12.781 2.833L12.859 7.278L16.226 9.723L20.477 8.424L20.959 9.910L16.757 11.358L15.471 15.315L18.020 18.957L16.756 19.875L14.081 16.326L9.919 16.326L7.244 19.875L5.980 18.957L8.529 15.315L7.243 11.358L3.041 9.910L3.523 8.424L7.774 9.723Z" fill="url(#dashBall-g1)" fill-rule="evenodd"/><path d="M12.000 8.800L15.043 11.011L13.881 14.589L10.119 14.589L8.957 11.011Z" fill="url(#dashBall-g2)"/>',

  // Finanzen — zwei Münzstapel (weiße Scheiben), wie Mockup
  dashFinanzen:
    '<defs><linearGradient id="dashFinanzen-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M9 5Q15.5 1 22 5V7Q15.5 11 9 7ZM10 10Q16 13 22 10V13Q19 15 16 15L13 12ZM16 16.5Q19 17 22 15.5V18Q20 20 17 20Z" fill="url(#dashFinanzen-g1)"/><path d="M15.5 15A7 7 0 1 1 1.5 15A7 7 0 1 1 15.5 15ZM8.5 10.5L11 15L8.5 19.5L6 15Z" fill="url(#dashFinanzen-g1)" fill-rule="evenodd"/>',

  // Kader — zwei Personen (weiß), wie Mockup
  dashKader:
    '<defs><linearGradient id="dashKader-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="dashKader-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient></defs><path d="M10.5 6.5A4 4 0 1 1 2.5 6.5A4 4 0 1 1 10.5 6.5ZM1.5 22V17Q1.5 12 6.5 12Q11.5 12 11.5 17V22Z" fill="url(#dashKader-g1)"/><path d="M21.5 6.5A4 4 0 1 1 13.5 6.5A4 4 0 1 1 21.5 6.5ZM12.5 22V17Q12.5 12 17.5 12Q22.5 12 22.5 17V22Z" fill="url(#dashKader-g2)"/>',

  // Termine — Kalender mit Punkteraster, wie Mockup
  dashTermine:
    '<defs><linearGradient id="dashTermine-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="dashTermine-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient></defs><path d="M3.5 4H20.5Q22 4 22 5.5V20.5Q22 22 20.5 22H3.5Q2 22 2 20.5V5.5Q2 4 3.5 4ZM8.5 12.5A1.5 1.5 0 1 1 5.5 12.5A1.5 1.5 0 1 1 8.5 12.5ZM13.5 12.5A1.5 1.5 0 1 1 10.5 12.5A1.5 1.5 0 1 1 13.5 12.5ZM18.5 12.5A1.5 1.5 0 1 1 15.5 12.5A1.5 1.5 0 1 1 18.5 12.5ZM8.5 18A1.5 1.5 0 1 1 5.5 18A1.5 1.5 0 1 1 8.5 18ZM13.5 18A1.5 1.5 0 1 1 10.5 18A1.5 1.5 0 1 1 13.5 18ZM18.5 18A1.5 1.5 0 1 1 15.5 18A1.5 1.5 0 1 1 18.5 18Z" fill="url(#dashTermine-g1)" fill-rule="evenodd"/><rect x="2" y="4" width="20" height="4.5" rx="1.5" fill="url(#dashTermine-g2)"/><path d="M7 2V5M17 2V5" fill="none" stroke="url(#dashTermine-g1)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',

  // Nachrichten — Zeitung (weiß) mit Bild- und Textbloecken, im dash-Stil
  dashNews:
    '<defs><linearGradient id="dashNews-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFB21A"/><stop offset="1" stop-color="#F27A00"/></linearGradient><linearGradient id="dashNews-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M3 3H18.5Q20 3 20 4.5V21H3Q1.5 21 1.5 19.5V4.5Q1.5 3 3 3ZM12 6V8.5H17V6ZM12 10.5V13H17V10.5ZM5 16V18.5H17V16Z" fill="url(#dashNews-g1)" fill-rule="evenodd"/><rect x="4.5" y="6" width="5.5" height="7" rx="1" fill="url(#dashNews-g2)"/><path d="M20 7H22.5V18.5Q22.5 21 20 21Z" fill="url(#dashNews-g2)"/>',

  // Kartenverkauf — weisse Eintrittskarte mit Kerben, Bernstein-Abrisslinie
  ticket:
    '<defs><linearGradient id="ticket-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient><linearGradient id="ticket-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFB21A"/><stop offset="1" stop-color="#F27A00"/></linearGradient></defs><path d="M3 5H21Q22.5 5 22.5 6.5V9Q16.5 12 22.5 15V17.5Q22.5 19 21 19H3Q1.5 19 1.5 17.5V15Q7.5 12 1.5 9V6.5Q1.5 5 3 5ZM14 7V9.5H16V7ZM14 11V13H16V11ZM14 14.5V17H16V14.5Z" fill="url(#ticket-g1)" fill-rule="evenodd"/><rect x="7" y="8" width="4" height="8" rx="1.5" fill="url(#ticket-g2)"/>',

  // Catering / Wuerstchenbude — weisser Imbissstand mit tuerkiser Markise
  catering:
    '<defs><linearGradient id="catering-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFB21A"/><stop offset="1" stop-color="#F27A00"/></linearGradient><linearGradient id="catering-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M4 10H20V22H4ZM6.5 12.5V17H17.5V12.5Z" fill="url(#catering-g1)" fill-rule="evenodd"/><path d="M4 2H20L22.5 9Q20.75 12 18.5 9Q16.5 12 14.5 9Q12 12 10 9Q7.5 12 5.5 9Q3.5 12 1.5 9Z" fill="url(#catering-g2)"/><path d="M7 2H10L9 9H5.5ZM14 2H17L18.5 9H14.5Z" fill="url(#catering-g1)"/>',

  // Textmodus: Trillerpfeife (Zuruf) — weisser Korpus, tuerkise Schallwellen
  whistle:
    '<defs><linearGradient id="whistle-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient><linearGradient id="whistle-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFB21A"/><stop offset="1" stop-color="#F27A00"/></linearGradient></defs><path d="M2 12Q2 8 6 8H14L17 5H20V12H14Q14 21 7 21Q2 21 2 16ZM9.5 14.5A2.5 2.5 0 1 0 4.5 14.5A2.5 2.5 0 1 0 9.5 14.5Z" fill="url(#whistle-g1)" fill-rule="evenodd"/><path d="M15 2Q19 1.5 22 4M19 7Q21 7 22 9" fill="none" stroke="url(#whistle-g2)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',

  // Textmodus: Auswechslung — weisser Pfeil raus, tuerkiser Pfeil rein
  // Textmodus: Verletzung — Kreuz im Kreis
  injury:
    '<defs><linearGradient id="injury-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient></defs><path d="M22.5 12A10.5 10.5 0 1 1 1.5 12A10.5 10.5 0 1 1 22.5 12ZM10.5 6V10.5H6V13.5H10.5V18H13.5V13.5H18V10.5H13.5V6Z" fill="url(#injury-g1)" fill-rule="evenodd"/>',

  // Textmodus: Aufwärmen — laufende Figur mit Bewegungsstrichen
  warmup:
    '<defs><linearGradient id="warmup-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFB21A"/><stop offset="1" stop-color="#F27A00"/></linearGradient><linearGradient id="warmup-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><circle cx="15.5" cy="4" r="2.5" fill="url(#warmup-g1)"/><path d="M7 10L11 8L16 12L20 11M12 9L10 15L15 17L16 22M10 15L6 20H2.75" fill="none" stroke="url(#warmup-g1)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 5H7M2.75 9H5" fill="none" stroke="url(#warmup-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',

  swap:
    '<defs><linearGradient id="swap-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient><linearGradient id="swap-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient></defs><path d="M3 7H21M16 2L21 7L16 12" fill="none" stroke="url(#swap-g1)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 17H3M8 12L3 17L8 22" fill="none" stroke="url(#swap-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',

  // Spielergespräch — weisse Sprechblase, Akzent-Antwortblase
  talk:
    '<defs><linearGradient id="talk-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="talk-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient></defs><path d="M3.5 2H17Q19 2 19 4V12Q19 14 17 14H8L3 18V14Q1.5 14 1.5 12V4Q1.5 2 3.5 2Z" fill="url(#talk-g1)"/><path d="M12 15.5H20.5Q22.5 15.5 22.5 17.5V19Q22.5 21 20.5 21V22.5L17 21H12Q10 21 10 19V17.5Q10 15.5 12 15.5Z" fill="url(#talk-g2)"/>',

  // Textmodus: Pause — zwei Balken
  pause:
    '<defs><linearGradient id="pause-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><rect x="4" y="2" width="5.5" height="20" rx="1.5" fill="url(#pause-g1)"/><rect x="14.5" y="2" width="5.5" height="20" rx="1.5" fill="url(#pause-g1)"/>',

  // Textmodus: Abspielen — grünes Dreieck
  play:
    '<defs><linearGradient id="play-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient></defs><path d="M6.276,2.288 L20.724,11.212 Q22,12 20.724,12.788 L6.276,21.712 Q5,22.5 5,21 L5,3 Q5,1.5 6.276,2.288 Z" fill="url(#play-g1)"/>',

  // Textmodus: Vorspulen — helles + grünes Dreieck
  skip:
    '<defs><linearGradient id="skip-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient><linearGradient id="skip-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M2.393,3.643 L13.107,11.357 Q14,12 13.107,12.643 L2.393,20.357 Q1.5,21 1.5,19.9 L1.5,4.1 Q1.5,3 2.393,3.643 Z" fill="url(#skip-g1)"/><path d="M10.893,3.643 L21.607,11.357 Q22.5,12 21.607,12.643 L10.893,20.357 Q10,21 10,19.9 L10,4.1 Q10,3 10.893,3.643 Z" fill="url(#skip-g2)" fill-opacity="0.85"/>',

  // Stadionumfeld: Anreise — weisse Straßenbahn mit Akzent-Fensterband
  transit:
    '<defs><linearGradient id="transit-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient><linearGradient id="transit-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M6 3H18Q21 3 21 6V18Q21 20 19 20H5Q3 20 3 18V6Q3 3 6 3ZM6 6V12H18V6Z" fill="url(#transit-g1)" fill-rule="evenodd"/><path d="M8.5 16A1.5 1.5 0 1 1 5.5 16A1.5 1.5 0 1 1 8.5 16ZM18.5 16A1.5 1.5 0 1 1 15.5 16A1.5 1.5 0 1 1 18.5 16Z" fill="url(#transit-g2)"/><path d="M7 20L5 22M17 20L19 22M9 1.5H15" fill="none" stroke="url(#transit-g2)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',

  // Stadionumfeld: Sicherheit — weisses Schild mit Akzent-Haken
  shield:
    '<defs><linearGradient id="shield-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient><linearGradient id="shield-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M3 3Q12 0 21 3V10Q21 17 12 22Q3 17 3 10Z" fill="url(#shield-g2)"/><path d="M7 11L10.5 14.5L17 8" fill="none" stroke="url(#shield-g1)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',

  // Kapitän — weiße Armbinde (leicht gebogenes Band) mit Akzent-Streifen
  captain:
    '<path d="M4 8.2c5.3-1.6 10.7-1.6 16 0v7.6c-5.3-1.6-10.7-1.6-16 0Z" fill="%BASE%"/>' +
    '<path d="M9.6 7.4v8.2M14.4 7.4v8.2" fill="none" stroke="%ACCENT%" stroke-width="2.2"/>',

  // Saison-Briefing — weisses Klemmbrett mit Akzent-Klammer und Zeilen
  briefing:
    '<defs><linearGradient id="briefing-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient><linearGradient id="briefing-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M5 4H19Q21 4 21 6V20Q21 22 19 22H5Q3 22 3 20V6Q3 4 5 4ZM7 10V12.5H17V10ZM7 15V17.5H15V15Z" fill="url(#briefing-g1)" fill-rule="evenodd"/><rect x="8" y="1.5" width="8" height="5" rx="1.5" fill="url(#briefing-g2)"/>',

  // Briefing-Thema Politik — weisses Säulengebäude mit Akzent-Giebel
  politics:
    '<defs><linearGradient id="politics-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient><linearGradient id="politics-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M12 1.5L22.5 8H1.5Z" fill="url(#politics-g1)"/><path d="M3 10H6V18H3ZM10.5 10H13.5V18H10.5ZM18 10H21V18H18Z" fill="url(#politics-g2)"/><rect x="1.5" y="20" width="21" height="2.5" rx="1.25" fill="url(#politics-g1)"/>',

  // Briefing-Thema Alltag — weisses Haus mit Akzent-Tür
  home:
    '<defs><linearGradient id="home-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFB21A"/><stop offset="1" stop-color="#F27A00"/></linearGradient><linearGradient id="home-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M3 9.5L12 2.5L21 9.5V20.5Q21 22 19.5 22H4.5Q3 22 3 20.5ZM10 15V22H14V15Z" fill="url(#home-g1)" fill-rule="evenodd"/><path d="M2.75 10.25L12 2.75L21.25 10.25" fill="none" stroke="url(#home-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',

  // Briefing-Thema Kultur — weisse Doppelnote mit Akzent-Balken
  music:
    '<defs><linearGradient id="music-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient><linearGradient id="music-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient></defs><path d="M7 5L21 1.5V17H18.5V8L9.5 10.3V20H7Z" fill="url(#music-g1)"/><path d="M9.5 18.5A4 3.2 0 1 1 1.5 18.5A4 3.2 0 1 1 9.5 18.5ZM21 16A4 3.2 0 1 1 13 16A4 3.2 0 1 1 21 16Z" fill="url(#music-g2)"/>',

  // Damals & heute — weisse Sanduhr mit Akzent-Sand
  hourglass:
    '<defs><linearGradient id="hourglass-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient><linearGradient id="hourglass-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient></defs><path d="M5 3H19V7Q19 10 15 12Q19 14 19 17V21H5V17Q5 14 9 12Q5 10 5 7ZM7.5 5.5V7Q7.5 9 12 11Q16.5 9 16.5 7V5.5ZM7.5 18.5H16.5V17Q16.5 15 12 13Q7.5 15 7.5 17Z" fill="url(#hourglass-g2)" fill-rule="evenodd"/><path d="M4 2H20M4 22H20" fill="none" stroke="url(#hourglass-g2)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 18.5L12 14.5L16 18.5Z" fill="url(#hourglass-g1)"/>',

  // Neu im Spiel — weisses offenes Schloss mit Akzent-Bügel
  unlock:
    '<defs><linearGradient id="unlock-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient><linearGradient id="unlock-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M7 11V7A5 5 0 0 1 17 7" fill="none" stroke="url(#unlock-g1)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 10H19.5Q21 10 21 11.5V20.5Q21 22 19.5 22H4.5Q3 22 3 20.5V11.5Q3 10 4.5 10ZM13.5 14H10.5V18.5H13.5Z" fill="url(#unlock-g2)" fill-rule="evenodd"/>',

  // ---- Trainingsbausteine (Training › Trainingsplan) ----
  // Ausdauer — weisses Herz mit Akzent-Puls
  trEndurance:
    '<defs><linearGradient id="trEndurance-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient></defs><path d="M12 21.5C9.8 19.8 1.5 14.3 1.5 8Q1.5 2.5 6.8 2.5Q10 2.5 12 5.3Q14 2.5 17.2 2.5Q22.5 2.5 22.5 8C22.5 14.3 14.2 19.8 12 21.5ZM4.3 10.6H7.2L9.2 7.3L12.3 13L14.1 9.4L16.2 10.6H19.7V12.6H15.7L14.8 12.1L12.4 16.8L9.1 11.2L8.4 12.6H4.3Z" fill="url(#trEndurance-g1)" fill-rule="evenodd"/>',

  // Kondition — weisse Stoppuhr mit Akzent-Zeiger
  trCircuit:
    '<defs><linearGradient id="trCircuit-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient><linearGradient id="trCircuit-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFB21A"/><stop offset="1" stop-color="#F27A00"/></linearGradient></defs><path d="M21 13A9 9 0 1 1 3 13A9 9 0 1 1 21 13ZM18 13A6 6 0 1 1 6 13A6 6 0 1 1 18 13Z" fill="url(#trCircuit-g1)" fill-rule="evenodd"/><path d="M9 2H15M12 2V4M18.5 5.5L20.5 3.5" fill="none" stroke="url(#trCircuit-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 8V13L15.5 15" fill="none" stroke="url(#trCircuit-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',

  // Schnelligkeit — weisser Blitz mit Akzent-Tempolinien
  trSpeed:
    '<defs><linearGradient id="trSpeed-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient><linearGradient id="trSpeed-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFB21A"/><stop offset="1" stop-color="#F27A00"/></linearGradient></defs><path d="M3 5.5H9M2 10.5H7M3.5 15.5H6" fill="none" stroke="url(#trSpeed-g2)" stroke-width="2.5" stroke-linecap="round"/><path d="M14.55,1.5 L20.45,1.5 Q21,1.5 20.695,1.958 L16.305,8.542 Q16,9 16.55,9 L21.45,9 Q22,9 21.635,9.411 L10.365,22.089 Q10,22.5 10.113,21.962 L11.887,13.538 Q12,13 11.45,13 L8.05,13 Q7.5,13 7.771,12.521 L13.729,1.979 Q14,1.5 14.55,1.5 Z" fill="url(#trSpeed-g1)"/>',

  // Koordination — weisse Koordinationsleiter mit Akzent-Schritten
  trAgility:
    '<defs><linearGradient id="trAgility-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient><linearGradient id="trAgility-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient></defs><path d="M3 19L10 3M10 21L17 5M5 14.5L12 16.5M7 10L14 12M9 5.5L16 7.5" fill="none" stroke="url(#trAgility-g1)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 11Q19 10.5 19.5 13L20 16Q20 18 18 18Q16.5 18 16.5 16L16 13Q15.5 11.5 17 11ZM20.5 19Q22.5 18.5 22.5 20.5Q22.5 22.5 20.5 22.5Q19 22.5 19 21Q19 19.5 20.5 19Z" fill="url(#trAgility-g2)"/>',

  // Kraft — weisse Hantelscheiben, Akzent-Stange
  trStrength:
    '<defs><linearGradient id="trStrength-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient><linearGradient id="trStrength-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFB21A"/><stop offset="1" stop-color="#F27A00"/></linearGradient></defs><rect x="1.5" y="8" width="3" height="8" rx="1.5" fill="url(#trStrength-g2)"/><rect x="19.5" y="8" width="3" height="8" rx="1.5" fill="url(#trStrength-g2)"/><path d="M6 5H8Q9.5 5 9.5 6.5V10.5H14.5V6.5Q14.5 5 16 5H18V19H16Q14.5 19 14.5 17.5V13.5H9.5V17.5Q9.5 19 8 19H6Z" fill="url(#trStrength-g1)"/>',

  // Technik — weisser Ball mit Akzent-Bogen (Jonglieren)
  trTechnique:
    '<defs><linearGradient id="trTechnique-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient><linearGradient id="trTechnique-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M19 15A7 7 0 1 1 5 15A7 7 0 1 1 19 15ZM12.000 11.700L15.138 13.980L13.940 17.670L10.060 17.670L8.862 13.980Z" fill="url(#trTechnique-g1)" fill-rule="evenodd"/><path d="M3 8Q6 1.5 12 2Q18 1.5 21 8M18 7L21 8L21.5 5" fill="none" stroke="url(#trTechnique-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',

  // Dribbling — weisse Hütchen + Ball, Akzent-Laufweg
  trIndoor:
    '<defs><linearGradient id="trIndoor-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFB21A"/><stop offset="1" stop-color="#F27A00"/></linearGradient><linearGradient id="trIndoor-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M3 20H21" fill="none" stroke="url(#trIndoor-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M1.5 16L5 6L8.5 16ZM8.5 16L12 6L15.5 16ZM15.5 16L19 6L22.5 16Z" fill="url(#trIndoor-g1)"/>',

  trDribbling:
    '<defs><linearGradient id="trDribbling-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient><linearGradient id="trDribbling-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient></defs><path d="M2 14L5 6L8 14ZM15.5 22L18.5 14L21.5 22Z" fill="url(#trDribbling-g1)"/><circle cx="18" cy="5" r="3.5" fill="url(#trDribbling-g2)"/><path d="M3 21Q11 20 9 15Q7 11 12 9" fill="none" stroke="url(#trDribbling-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',

  // Passspiel — zwei weisse Spieler, Akzent-Pass
  trPassing:
    '<defs><linearGradient id="trPassing-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient><linearGradient id="trPassing-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M8 5A3 3 0 1 1 2 5A3 3 0 1 1 8 5ZM1.5 20V14Q1.5 10 5 10Q8.5 10 8.5 14V20Z" fill="url(#trPassing-g1)"/><path d="M22 5A3 3 0 1 1 16 5A3 3 0 1 1 22 5ZM15.5 20V14Q15.5 10 19 10Q22.5 10 22.5 14V20Z" fill="url(#trPassing-g2)"/><path d="M10 12H14M12 10L14 12L12 14" fill="none" stroke="url(#trPassing-g1)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',

  // Flanken — weisses Tor, Akzent-Flugkurve
  trCrossing:
    '<defs><linearGradient id="trCrossing-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient><linearGradient id="trCrossing-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M3 21V9H21V21M3 16H21" fill="none" stroke="url(#trCrossing-g1)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 3Q13 1.5 16 13M12.5 11L16 13L18 9.5" fill="none" stroke="url(#trCrossing-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',

  // Torschuss — weisses Tor mit Netz, Akzent-Ball im Winkel
  trShooting:
    '<defs><linearGradient id="trShooting-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient><linearGradient id="trShooting-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient></defs><path d="M3 6H21Q22.5 6 22.5 7.5V21H1.5V7.5Q1.5 6 3 6ZM4 9V12.5H8V9ZM10 9V12.5H14V9ZM16 9V12.5H20V9ZM4 14.5V18.5H8V14.5ZM10 14.5V18.5H14V14.5ZM16 14.5V18.5H20V14.5Z" fill="url(#trShooting-g1)" fill-rule="evenodd"/><circle cx="18" cy="5" r="3.5" fill="url(#trShooting-g2)"/>',

  // Kopfball — weisser Kopf, Akzent-Ball
  trHeading:
    '<defs><linearGradient id="trHeading-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="trHeading-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M5 22V17Q2 14 2 9Q2 2 9 2Q16 2 16 8L19 12Q19.5 13 18 13H16V16Q16 18 14 18H11V22Z" fill="url(#trHeading-g1)"/><path d="M22.5 5A3.5 3.5 0 1 1 15.5 5A3.5 3.5 0 1 1 22.5 5ZM20.2 5A1.2000000000000002 1.2000000000000002 0 1 1 17.8 5A1.2000000000000002 1.2000000000000002 0 1 1 20.2 5Z" fill="url(#trHeading-g2)" fill-rule="evenodd"/>',

  // Verteidigung — weisses Schild mit Akzent-Riegel
  trDefending:
    '<defs><linearGradient id="trDefending-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="trDefending-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient></defs><path d="M3 3Q12 0 21 3V10Q21 17 12 22Q3 17 3 10Z" fill="url(#trDefending-g1)"/><rect x="5" y="9.5" width="14" height="4" rx="1.5" fill="url(#trDefending-g2)"/>',

  // Taktik — weisse Taktiktafel (X/O) mit Akzent-Laufweg
  trTactics:
    '<defs><linearGradient id="trTactics-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient><linearGradient id="trTactics-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M3.5 2H20.5Q22 2 22 3.5V20.5Q22 22 20.5 22H3.5Q2 22 2 20.5V3.5Q2 2 3.5 2ZM4.5 4.5V19.5H19.5V4.5Z" fill="url(#trTactics-g1)" fill-rule="evenodd"/><path d="M6 6L9 9M9 6L6 9" fill="none" stroke="url(#trTactics-g2)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.9 16.5A2.4 2.4 0 1 1 5.1 16.5A2.4 2.4 0 1 1 9.9 16.5ZM8.1 16.5A0.5999999999999999 0.5999999999999999 0 1 1 6.9 16.5A0.5999999999999999 0.5999999999999999 0 1 1 8.1 16.5Z" fill="url(#trTactics-g2)" fill-rule="evenodd"/><path d="M13 17Q19 15 16 7M13 8L16 6L18.5 8.5" fill="none" stroke="url(#trTactics-g2)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',

  // Spielform — weisses Spielfeld mit Akzent-Anstoßpunkt
  trMatch:
    '<defs><linearGradient id="trMatch-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient></defs><path d="M3.5 2H20.5Q22 2 22 3.5V20.5Q22 22 20.5 22H3.5Q2 22 2 20.5V3.5Q2 2 3.5 2ZM4.5 4.5V19.5H19.5V4.5Z" fill="url(#trMatch-g1)" fill-rule="evenodd"/><path d="M2.5 12H21.5" fill="none" stroke="url(#trMatch-g1)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12ZM14 12A2 2 0 1 1 10 12A2 2 0 1 1 14 12Z" fill="url(#trMatch-g1)" fill-rule="evenodd"/><circle cx="12" cy="12" r="1" fill="url(#trMatch-g1)"/>',

  // Torwart — weisser Handschuh mit Akzent-Bündchen
  trGoalkeeper:
    '<defs><linearGradient id="trGoalkeeper-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient><linearGradient id="trGoalkeeper-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M6 17L2 12Q1 10 3 9Q4 8.5 5 10L6 11V5Q6 3 8 3Q9.5 3 9.5 5V8H11V3Q11 1.5 12.5 1.5Q14 1.5 14 3V8H15.5V4Q15.5 2.5 17 2.5Q18.5 2.5 18.5 4V9H20V7Q20 5.5 21.5 6Q22.5 6 22.5 7.5V12Q22.5 16 19 19H8Z" fill="url(#trGoalkeeper-g1)"/><rect x="7" y="18" width="13" height="4.5" rx="1.5" fill="url(#trGoalkeeper-g2)"/>',

  // Standards — weisse Eckfahne mit Akzent-Fahne
  trSetpiece:
    '<defs><linearGradient id="trSetpiece-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient><linearGradient id="trSetpiece-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M5 3V22M2.5 22H11" fill="none" stroke="url(#trSetpiece-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.5 2H21L17 7L21 12H6.5Z" fill="url(#trSetpiece-g1)"/>',

  // Mentaltraining — weisser Kopf mit Akzent-Gedanke
  trMental:
    '<defs><linearGradient id="trMental-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient><linearGradient id="trMental-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M5 22V17Q2 14 2 9Q2 2 9 2Q16 2 16 8L19 12Q19.5 13 18 13H16V16Q16 18 14 18H11V22Z" fill="url(#trMental-g1)"/><path d="M14 2H19.5Q22.5 2 22.5 5Q22.5 8 19.5 8H17L14 10V8Q11 8 11 5Q11 2 14 2Z" fill="url(#trMental-g2)"/>',

  // Regeneration — weisse Batterie, Akzent-Ladung
  trRecovery:
    '<defs><linearGradient id="trRecovery-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient><linearGradient id="trRecovery-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M3 5H18.5Q20 5 20 6.5V8.5H22.5V15.5H20V17.5Q20 19 18.5 19H3Q1.5 19 1.5 17.5V6.5Q1.5 5 3 5ZM4 8V16H17.5V8Z" fill="url(#trRecovery-g1)" fill-rule="evenodd"/><path d="M12 6L7 13H10L9 18L15 10H12Z" fill="url(#trRecovery-g2)"/>',

  // Pressing — weisse Pfeile auf den Akzent-Ball
  trPressing:
    '<defs><linearGradient id="trPressing-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFB21A"/><stop offset="1" stop-color="#F27A00"/></linearGradient><linearGradient id="trPressing-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FF5A6E"/><stop offset="1" stop-color="#E0284A"/></linearGradient></defs><circle cx="12" cy="12" r="3.5" fill="url(#trPressing-g2)"/><path d="M12 2V6M9.5 4L12 6L14.5 4M3 20L6.5 16M3.5 16L6.5 16L7 19M21 20L17.5 16M17 19L17.5 16L20.5 16" fill="none" stroke="url(#trPressing-g1)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',

  // Videoanalyse — weisser Bildschirm mit Akzent-Play
  trVideo:
    '<defs><linearGradient id="trVideo-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="trVideo-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient></defs><path d="M3 2H21Q22.5 2 22.5 3.5V16Q22.5 17.5 21 17.5H3Q1.5 17.5 1.5 16V3.5Q1.5 2 3 2ZM4 4.5V15H20V4.5Z" fill="url(#trVideo-g1)" fill-rule="evenodd"/><path d="M10 6L16 9.75L10 13.5Z" fill="url(#trVideo-g2)"/><path d="M10.5 17.5H13.5V20H17V22.5H7V20H10.5Z" fill="url(#trVideo-g2)"/>',

  // Athletik — weisse Kettlebell mit Akzent-Griff
  trAthletics:
    '<defs><linearGradient id="trAthletics-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFB21A"/><stop offset="1" stop-color="#F27A00"/></linearGradient><linearGradient id="trAthletics-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient></defs><path d="M5 8V6Q5 1.5 12 1.5Q19 1.5 19 6V8H16V6Q16 4 12 4Q8 4 8 6V8Z" fill="url(#trAthletics-g2)" fill-rule="evenodd"/><path d="M12 7Q21 7 21 16Q21 21.5 18 22H6Q3 21.5 3 16Q3 7 12 7Z" fill="url(#trAthletics-g1)"/>',

  // Frei — gestricheltes Feld mit Akzent-Strich
  trFree:
    '<defs><linearGradient id="trFree-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M5 3H19Q21 3 21 5V19Q21 21 19 21H5Q3 21 3 19V5Q3 3 5 3Z" fill="none" stroke="url(#trFree-g1)" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="3 4"/><path d="M9 12H15" fill="none" stroke="url(#trFree-g1)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',

  // ---- Spielerprofil: Knöpfe + Trend (einfarbig über currentColor) ----
  navPrev:
    '<path d="M16 3.5L7.5 12L16 20.5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  navNext:
    '<path d="M8 3.5L16.5 12L8 20.5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  close:
    '<path d="M4 4L20 20M20 4L4 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  // Auswahlliste (ui/Select.tsx): Pfeil nach unten + Haken der gewählten Zeile
  navDown:
    '<path d="M3.5 8L12 16.5L20.5 8" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  // Gesperrte Wahl (Taktik: noch nicht bekannt / schließt sich aus) – einfarbig
  lockMono:
    '<path d="M7 10V7A5 5 0 0 1 17 7V10" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 9.5H19.5Q21 9.5 21 11V20.5Q21 22 19.5 22H4.5Q3 22 3 20.5V11Q3 9.5 4.5 9.5ZM5.5 12V19.5H18.5V12Z" fill="currentColor" fill-rule="evenodd"/>',
  // Spielerinfo-Box im Transfermarkt: Beobachten (Auge) und Scouten (Lupe) – einfarbig
  eyeMono:
    '<path d="M1.5 12Q12 -3 22.5 12Q12 27 1.5 12ZM4.8 12Q12 3 19.2 12Q12 21 4.8 12Z" fill="currentColor" fill-rule="evenodd"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
  search:
    '<path d="M18.5 10A8.5 8.5 0 1 1 1.5 10A8.5 8.5 0 1 1 18.5 10ZM16 10A6 6 0 1 1 4 10A6 6 0 1 1 16 10Z" fill="currentColor" fill-rule="evenodd"/><path d="M16 16L21.5 21.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  check:
    '<path d="M3 12L9 18L21 5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  trendUp:
    '<path d="M12 21V3M4.5 10.5L12 3L19.5 10.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  medCross:
    '<path d="M4.5 1.5H19.5Q22.5 1.5 22.5 4.5V19.5Q22.5 22.5 19.5 22.5H4.5Q1.5 22.5 1.5 19.5V4.5Q1.5 1.5 4.5 1.5ZM5.5 4Q4 4 4 5.5V18.5Q4 20 5.5 20H18.5Q20 20 20 18.5V5.5Q20 4 18.5 4Z" fill="currentColor" fill-rule="evenodd"/><path d="M7 12H17M12 7V17" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  // Spieler-Infokarte (Listen: Knopf zwischen Gesicht und Name) – einfarbig
  info:
    '<path d="M22.5 12A10.5 10.5 0 1 1 1.5 12A10.5 10.5 0 1 1 22.5 12ZM13.5 7A1.5 1.5 0 1 1 10.5 7A1.5 1.5 0 1 1 13.5 7ZM10.5 11H13.5V18H10.5Z" fill="currentColor" fill-rule="evenodd"/>',
  // Warnung (Textmodus: Grund der Spielunterbrechung) – einfarbig
  warn:
    '<path d="M10.7 2.5Q12 .5 13.3 2.5L22 18.5Q23.5 21.5 20.5 21.5H3.5Q.5 21.5 2 18.5ZM10.5 7V13.5H13.5V7ZM13.5 17.5A1.5 1.5 0 1 1 10.5 17.5A1.5 1.5 0 1 1 13.5 17.5Z" fill="currentColor" fill-rule="evenodd"/>',
  // Würfel (Neues Spiel: anderes Gesicht)
  dice:
    '<path d="M4.5 1.5H19.5Q22.5 1.5 22.5 4.5V19.5Q22.5 22.5 19.5 22.5H4.5Q1.5 22.5 1.5 19.5V4.5Q1.5 1.5 4.5 1.5ZM8.75 7A1.75 1.75 0 1 1 5.25 7A1.75 1.75 0 1 1 8.75 7ZM18.75 7A1.75 1.75 0 1 1 15.25 7A1.75 1.75 0 1 1 18.75 7ZM13.75 12A1.75 1.75 0 1 1 10.25 12A1.75 1.75 0 1 1 13.75 12ZM8.75 17A1.75 1.75 0 1 1 5.25 17A1.75 1.75 0 1 1 8.75 17ZM18.75 17A1.75 1.75 0 1 1 15.25 17A1.75 1.75 0 1 1 18.75 17Z" fill="currentColor" fill-rule="evenodd"/>',

  // ---- Neuer Satz 12/2026: Wetterarten (components/WeatherGlyph.tsx), Nachricht offen (Kopfzeile), Schloss Verhandlung ----
  wxSunny:
    '<defs><linearGradient id="wetter-sonnig-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><circle cx="12" cy="12" r="5" fill="url(#wetter-sonnig-g1)"/><path d="M12 2.75V4M12 20V21.25M2.75 12H4M20 12H21.25M5.5 5.5L6.4 6.4M17.6 17.6L18.5 18.5M18.5 5.5L17.6 6.4M6.4 17.6L5.5 18.5" fill="none" stroke="url(#wetter-sonnig-g1)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  wxCloudy:
    '<defs><linearGradient id="wetter-bewoelkt-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient><linearGradient id="wetter-bewoelkt-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><circle cx="9" cy="8" r="4.2" fill="url(#wetter-bewoelkt-g1)"/><path d="M9 2.75V3M3.3 3.3L3.8 3.8M2.75 9H3M15 3L14.4 3.6" fill="none" stroke="url(#wetter-bewoelkt-g1)" stroke-width="2.5" stroke-linecap="round"/><path d="M6.5 21Q1.5 21 1.5 16.5Q1.5 12.5 5.7 12Q6.8 7.5 11.5 7.5Q16 7.5 17.3 12Q22.5 12 22.5 16.6Q22.5 21 18 21Z" fill="url(#wetter-bewoelkt-g2)" fill-opacity="0.9"/>',
  wxRain:
    '<defs><linearGradient id="wetter-regen-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="wetter-regen-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient></defs><path d="M6 15Q1.5 15 1.5 11Q1.5 7.5 5.5 7Q6.5 2 11.5 2Q16 2 17.5 7Q22.5 7 22.5 11Q22.5 15 18 15Z" fill="url(#wetter-regen-g1)"/><path d="M7 18L5 21M13 18L11 21M19 18L17 21" fill="none" stroke="url(#wetter-regen-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  wxSnow:
    '<defs><linearGradient id="wetter-schnee-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M6 15Q1.5 15 1.5 11Q1.5 7.5 5.5 7Q6.5 2 11.5 2Q16 2 17.5 7Q22.5 7 22.5 11Q22.5 15 18 15Z" fill="url(#wetter-schnee-g1)"/><path d="M7.25 20A1.75 1.75 0 1 1 3.75 20A1.75 1.75 0 1 1 7.25 20ZM13.75 20A1.75 1.75 0 1 1 10.25 20A1.75 1.75 0 1 1 13.75 20ZM20.25 20A1.75 1.75 0 1 1 16.75 20A1.75 1.75 0 1 1 20.25 20Z" fill="url(#wetter-schnee-g1)"/>',
  wxHeat:
    '<defs><linearGradient id="wetter-hitze-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient><linearGradient id="wetter-hitze-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFB21A"/><stop offset="1" stop-color="#F27A00"/></linearGradient></defs><circle cx="12" cy="7" r="4.5" fill="url(#wetter-hitze-g1)"/><path d="M4 5L3 4.5M20 5L21 4.5M4 10L3 10.5M20 10L21 10.5" fill="none" stroke="url(#wetter-hitze-g1)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 15Q3 16.5 5 18Q7 19.5 5 21M12 15Q10 16.5 12 18Q14 19.5 12 21M19 15Q17 16.5 19 18Q21 19.5 19 21" fill="none" stroke="url(#wetter-hitze-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  wxWind:
    '<defs><linearGradient id="wetter-wind-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="wetter-wind-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient></defs><path d="M5.5 13Q1.5 13 1.5 9.5Q1.5 6 5 6Q6 1.5 10 1.5Q14 1.5 15.5 6Q20 6 20 9.5Q20 13 16 13Z" fill="url(#wetter-wind-g1)"/><path d="M3 16.5H18Q22.5 16.5 21 13.5M3 21H11Q15 21 14 18.5" fill="none" stroke="url(#wetter-wind-g2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  wxFog:
    '<defs><linearGradient id="wetter-nebel-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient><linearGradient id="wetter-nebel-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient></defs><path d="M6 12Q2 12 2 8.5Q2 5.5 5.5 5.5Q7 1.5 11.5 1.5Q16 1.5 17 5.5Q22 5.5 22 9Q22 12 18 12Z" fill="url(#wetter-nebel-g1)"/><path d="M3 14.5H21M5 18H19M7 21.5H17" fill="none" stroke="url(#wetter-nebel-g2)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  mail:
    '<defs><linearGradient id="brief-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#2E9BEA"/><stop offset="1" stop-color="#0B5DA8"/></linearGradient><linearGradient id="brief-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M3.5 4H20.5Q22 4 22 5.5V19.5Q22 21 20.5 21H3.5Q2 21 2 19.5V5.5Q2 4 3.5 4ZM4.5 6.5V9L12 15L19.5 9V6.5L12 12.5Z" fill="url(#brief-g1)" fill-rule="evenodd"/><circle cx="18.5" cy="5" r="3.5" fill="url(#brief-g2)"/>',
  lockClosed:
    '<defs><linearGradient id="schloss-zu-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#C06BEA"/><stop offset="1" stop-color="#7E3CC2"/></linearGradient><linearGradient id="schloss-zu-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M7 11V7A5 5 0 0 1 17 7V11" fill="none" stroke="url(#schloss-zu-g1)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 10H19.5Q21 10 21 11.5V20.5Q21 22 19.5 22H4.5Q3 22 3 20.5V11.5Q3 10 4.5 10ZM13.5 14H10.5V18.5H13.5Z" fill="url(#schloss-zu-g2)" fill-rule="evenodd"/>',
  lockOpen:
    '<defs><linearGradient id="schloss-offen-g1" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#A6E01A"/><stop offset="1" stop-color="#4FA300"/></linearGradient><linearGradient id="schloss-offen-g2" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop stop-color="#FFD31F"/><stop offset="1" stop-color="#F5A800"/></linearGradient></defs><path d="M7 11V7A5 5 0 0 1 17 7" fill="none" stroke="url(#schloss-offen-g1)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 10H19.5Q21 10 21 11.5V20.5Q21 22 19.5 22H4.5Q3 22 3 20.5V11.5Q3 10 4.5 10ZM13.5 14H10.5V18.5H13.5Z" fill="url(#schloss-offen-g2)" fill-rule="evenodd"/>',
};

/** Gültige Icon-Namen (englische Keys). */
export type IconName = keyof typeof RAW;

/** Roh-Markup mit Farb-Tokens (für den React-Einsatz; .svg-Dateien behalten die festen Werte). */
export const ICON_MARKUP: Record<string, string> = Object.fromEntries(
  Object.entries(RAW).map(([k, v]) => [
    k,
    // Farben über Tokens (styles/00-base.css + 30-theme.css); Rückfall = feste Werte des Sets.
    v.replace(/%BASE%/g, `var(--icon-base, ${BASE})`).replace(/%ACCENT%/g, `var(--icon-accent, ${ACCENT})`)
      // Neuer Satz (12/2026, Wunsch Pascal: Farben nach Bedeutung statt nur zweifarbig)
      .replace(/%CLUB%/g, 'var(--icon-club, #e0646f)').replace(/%GREEN%/g, 'var(--icon-green, #2f9e5e)')
      .replace(/%BLUE%/g, 'var(--icon-blue, #3f7fc4)').replace(/%RED%/g, 'var(--icon-red, #d23a3f)')
      .replace(/%GREY%/g, 'var(--icon-grey, #8d97a4)')
      .replace(/%YELLOW%/g, 'var(--icon-yellow, #e8b730)').replace(/%GOLD%/g, 'var(--icon-gold, #d9a21b)')
      .replace(/%BROWN%/g, 'var(--icon-brown, #9c6b3f)')
      .replace(/"#14171d"/g, '"var(--icon-knock, #14171d)"').replace(/"#0c0f15"/g, '"var(--icon-knock, #0c0f15)"'),
  ]),
);

// =============================================================================
// ZUSTANDS-SYMBOLE (Frische / Form / Moral) — einfarbig über `currentColor`
// =============================================================================
// Nicht Teil des festen Duotone-Sets oben: Die Farbe kommt aus der Zustands-
// Skala (`--st-1 … --st-5`, siehe components/status/statusScale.ts). viewBox 0 0 24 24.
export const STATUS_SHAPES = {
  /** Batterie-Gehäuse (Frische); der Füllstand wird in FreshnessIcon gezeichnet. */
  batteryBody: 'M3.2 5.6h15.6a2.2 2.2 0 0 1 2.2 2.2v8.4a2.2 2.2 0 0 1-2.2 2.2H3.2A2.2 2.2 0 0 1 1 16.2V7.8a2.2 2.2 0 0 1 2.2-2.2Z',
  batteryTip: 'M21.6 9.4h.6a.8.8 0 0 1 .8.8v3.6a.8.8 0 0 1-.8.8h-.6Z',
  /** Daumen hoch als Umriss (Form): Ärmel + Hand, gedreht je Stufe um (12, 12). Nach Lucide „thumbs-up“ (ISC). */
  thumbCuff: 'M7 10v12',
  thumb: 'M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z',
  /** Hantel (Fitness): Stange, innere und äußere Scheiben. */
  dumbbellBar: 'M7.2 12h9.6',
  dumbbellPlates: 'M4.3 5h2.9v14H4.3Zm12.5 0h2.9v14h-2.9Z',
  dumbbellOuter: 'M1.3 8.2h3v7.6h-3Zm18.4 0h3v7.6h-3Z',
  /** Smiley (Moral): Kopf, Augen und Mund je Stufe 1–5. */
  face: 'M12 2.6a9.4 9.4 0 1 1 0 18.8 9.4 9.4 0 0 1 0-18.8Z',
  eyes: 'M8.9 8.7a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Zm6.2 0a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Z',
  mouth: [
    'M7.8 17.2Q12 12.6 16.2 17.2',
    'M8.4 16.4Q12 14.2 15.6 16.4',
    'M8.4 15.4H15.6',
    'M8.4 14.4Q12 17 15.6 14.4',
    'M7.6 13.6Q12 19.4 16.4 13.6Z',
  ],
} as const;

/** Macht `id="…"` und `url(#…)` im Markup eindeutig (Masken der neuen Symbole), damit dasselbe Symbol mehrfach im DOM stehen kann. */
export function uniqueSvgIds(markup: string, prefix: string): string {
  if (!markup.includes('id="')) return markup;
  return markup.replace(/id="([^"]+)"/g, `id="${prefix}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${prefix}$1)`);
}
