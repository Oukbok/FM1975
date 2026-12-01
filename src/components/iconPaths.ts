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
// Neuer Satz ab 12/2026 (Wunsch Pascal, Vorlagen aus ChatGPT, Liste im Projektordner
// symbole/symbolliste-chatgpt.md): Farben nach Bedeutung über weitere Platzhalter
// %GREEN% %BLUE% %RED% %GREY% %YELLOW% %GOLD% %BROWN% und %CLUB% (= Vereinsfarbe); einfarbige
// Bedienzeichen nutzen currentColor. Gruppe 1 (newGame … skip) liegt in
// <g transform="translate(1.68 1.68) scale(0.86)">, Gruppe 2 bringt ihre Skalierung selbst mit.
// Masken-IDs macht <Icon> je Einsatz eindeutig (uniqueSvgIds), damit doppelte Symbole im DOM gehen.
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
    '<g transform="translate(1.68 1.68) scale(0.86)"><path fill="%GREEN%" d="M4 2.7Q4 1.3 5.2 2L21.2 11Q23 12 21.2 13L5.2 22Q4 22.7 4 21.3Z"/></g>',

  // Spiel laden — offener Ordner, blauer Pfeil nach unten
  loadGame:
    '<g transform="translate(1.68 1.68) scale(0.86)"><path fill="%BASE%" d="M2 8V4Q2 3 3 3H8Q8.6 3 9 3.5L10.3 5H20Q21 5 21 6V8Z"/><path fill="%BASE%" d="M2 10H22Q23 10 22.8 11L21.2 20Q21 21 20 21H4Q3 21 2.8 20L1.2 11Q1 10 2 10Z"/><path fill="none" stroke="%BLUE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 12V18M8.8 14.8L12 18L15.2 14.8"/></g>',

  // Einstellungen — Zahnrad mit echtem Loch (evenodd-Ring statt Maske, damit keine doppelten IDs im DOM), grauer Innenring
  settings:
    '<g transform="translate(1.68 1.68) scale(0.86)"><g fill="%BASE%"><path fill-rule="evenodd" d="M12 4a8 8 0 1 1 0 16a8 8 0 1 1 0-16ZM12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10Z"/><rect x="10" y="1.5" width="4" height="5" rx="0.8" transform="rotate(0 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="0.8" transform="rotate(45 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="0.8" transform="rotate(90 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="0.8" transform="rotate(135 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="0.8" transform="rotate(180 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="0.8" transform="rotate(225 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="0.8" transform="rotate(270 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="0.8" transform="rotate(315 12 12)"/></g><circle cx="12" cy="12" r="4" fill="none" stroke="%GREY%" stroke-width="2"/></g>',

  // Spiel verlassen — rotes Power-Symbol
  quit:
    '<g transform="translate(1.68 1.68) scale(0.86)"><g fill="none" stroke="%RED%" stroke-width="2" stroke-linecap="round"><path d="M5.28 5.28A9.5 9.5 0 1 0 18.72 5.28"/><path d="M12 1.5V10"/></g></g>',

  // 5) Spielplan — weißer Kalender mit türkisen Tages-Kacheln
  schedule:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut3" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><rect x="4" y="8" width="16" height="2" rx="1" fill="black"/></mask></defs><g mask="url(#cut3)"><rect x="2" y="4" width="20" height="18" rx="2" fill="%BASE%"/><path d="M7 2V6M17 2V6" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g><rect x="4" y="13" width="4" height="5" rx="0.7" fill="%GREEN%"/><rect x="10" y="13" width="4" height="5" rx="0.7" fill="%GREEN%"/><rect x="16" y="13" width="4" height="5" rx="0.7" fill="%GREEN%"/></g>',

  // 6) Kader — drei Personen, vordere türkis, hintere weiß
  squad:
    '<g transform="translate(1 1) scale(0.9166666667)"><circle cx="5.5" cy="5" r="2.5" fill="%BASE%"/><path d="M1.5 15V12Q1.5 9 5.5 9Q9.5 9 9.5 12V15Z" fill="%BASE%"/><circle cx="18.5" cy="5" r="2.5" fill="%BASE%"/><path d="M14.5 15V12Q14.5 9 18.5 9Q22.5 9 22.5 12V15Z" fill="%BASE%"/><defs><mask id="cut5" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/></mask></defs><g mask="url(#cut5)"><circle cx="12" cy="10" r="2.5" fill="%CLUB%"/><path d="M8 20V17Q8 14 12 14Q16 14 16 17V20Z" fill="%CLUB%"/></g></g>',

  // 7) Aufstellung — weißes Spielfeld mit türkisen Formationspunkten
  lineup:
    '<g transform="translate(1 1) scale(0.9166666667)"><rect x="3" y="1.5" width="18" height="21" rx="1.5" fill="%GREEN%"/><path d="M3 12H21" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="5" r="1.5" fill="%BASE%"/><circle cx="7" cy="17" r="1.5" fill="%BASE%"/><circle cx="17" cy="17" r="1.5" fill="%BASE%"/><circle cx="12" cy="21" r="1.5" fill="%BASE%"/></g>',

  // 8) Transfers — türkise Kreis-Pfeile um weißen Münzstapel
  transfers:
    '<g transform="translate(1 1) scale(0.9166666667)"><ellipse cx="12" cy="9.5" rx="5" ry="1" fill="%GOLD%"/><ellipse cx="12" cy="13.5" rx="5" ry="1" fill="%GOLD%"/><ellipse cx="12" cy="17.5" rx="5" ry="1" fill="%GOLD%"/><path d="M3 9C6 1 17 1 21 7M17 7H21V3M21 15C18 23 7 23 3 17M7 17H3V21" fill="none" stroke="%GREEN%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // 9) Pokal — weiße Trophäe mit türkisem Stern
  trophy:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M6 4H2V7Q2 12 7 12M18 4H22V7Q22 12 17 12" fill="none" stroke="%GOLD%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 2H18V9Q18 15 13 16V19H11V16Q6 15 6 9Z" fill="%GOLD%"/><rect x="7" y="20" width="10" height="2" rx="1" fill="%GREY%"/></g>',

  // 10) Finanzen — weiße Münzstapel + türkises Balkendiagramm
  finances:
    '<g transform="translate(1 1) scale(0.9166666667)"><ellipse cx="4" cy="12.5" rx="3" ry="1" fill="%GOLD%"/><ellipse cx="4" cy="16.5" rx="3" ry="1" fill="%GOLD%"/><ellipse cx="4" cy="20.5" rx="3" ry="1" fill="%GOLD%"/><ellipse cx="12" cy="8.5" rx="3" ry="1" fill="%GOLD%"/><ellipse cx="12" cy="12.5" rx="3" ry="1" fill="%GOLD%"/><ellipse cx="12" cy="16.5" rx="3" ry="1" fill="%GOLD%"/><ellipse cx="12" cy="20.5" rx="3" ry="1" fill="%GOLD%"/><rect x="17" y="16" width="1.5" height="6" rx="0.5" fill="%GREEN%"/><rect x="19.5" y="12" width="1.5" height="10" rx="0.5" fill="%GREEN%"/><rect x="22" y="7" width="1.5" height="15" rx="0.5" fill="%GREEN%"/></g>',

  // 11) Stadion — weiße Stadionschüssel mit türkisen Flutlichtern + Eingang
  stadium:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M4 11V3M20 11V3" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="1" y="1" width="6" height="3" rx="1" fill="%YELLOW%"/><rect x="17" y="1" width="6" height="3" rx="1" fill="%YELLOW%"/><defs><mask id="cut11" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><ellipse cx="12" cy="10" rx="7" ry="2" fill="black"/><rect x="10" y="17" width="4" height="6" rx="1" fill="black"/></mask></defs><g mask="url(#cut11)"><path d="M2 9Q12 5 22 9V18Q12 25 2 18Z" fill="%BASE%"/></g></g>',

  // 12) Nachrichten — weiße Zeitung mit türkisem Bild-Block (Textzeilen ausgestanzt)
  news:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut1" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><rect x="12" y="5" width="4" height="2" rx="1" fill="black"/><rect x="12" y="9" width="4" height="2" rx="1" fill="black"/><rect x="5" y="14" width="11" height="2" rx="1" fill="black"/><rect x="5" y="18" width="11" height="2" rx="1" fill="black"/></mask></defs><g mask="url(#cut1)"><rect x="2" y="2" width="17" height="20" rx="1.5" fill="%BASE%"/><path d="M19 8H22V19Q22 22 19 22Z" fill="%BASE%"/></g><rect x="5" y="5" width="5" height="6" rx="1" fill="%BLUE%"/></g>',

  // Speichern — Diskette, Etikett ausgestanzt, blauer Schieber
  save:
    '<g transform="translate(1.68 1.68) scale(0.86)"><path fill="%BASE%" fill-rule="evenodd" d="M3 1.5H18L22.5 6V21Q22.5 22.5 21 22.5H3Q1.5 22.5 1.5 21V3Q1.5 1.5 3 1.5ZM6 13H18Q19 13 19 14V18Q19 19 18 19H6Q5 19 5 18V14Q5 13 6 13Z"/><path fill="%BLUE%" d="M6 1.5H16V9Q16 10 15 10H7Q6 10 6 9Z"/></g>',

  // 14) Spiel/Anpfiff — klassischer Fußball: weiße Kugel mit türkisen Fünfecken
  matchball:
    '<g transform="translate(1 1) scale(0.9166666667)"><circle cx="12" cy="12" r="10" fill="%BASE%"/><path d="M12 7L16.2 10L14.6 15H9.4L7.8 10Z" fill="%GREY%"/><path d="M4 4L7 3L6 7L2 9ZM17 3L20 5L22 9L18 7ZM3 17L7 16L8 21L5 20ZM16 21L17 16L21 17L19 20Z" fill="%GREY%"/></g>',

  // 14b) Spiel (Kalender) — rein weisser Fussball: weisse Kugel, Muster als feine dunkle Nahtlinien
  matchballwhite:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut15" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><path d="M12 7L16.2 10L14.6 15H9.4L7.8 10Z" fill="black"/><path d="M4 4L7 3L6 7L2 9ZM17 3L20 5L22 9L18 7ZM3 17L7 16L8 21L5 20ZM16 21L17 16L21 17L19 20Z" fill="black"/><path d="M8 9L5 6M16 9L19 6M10 15L7 19M14 15L18 19" fill="none" stroke="black" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></mask></defs><g mask="url(#cut15)"><circle cx="12" cy="12" r="10" fill="%BASE%"/></g></g>',

  // 15) Zentrale — 2x2-Kachelraster, obere linke Kachel türkis
  zentrale:
    '<g transform="translate(1 1) scale(0.9166666667)"><rect x="2" y="2" width="9" height="9" rx="1.3" fill="%CLUB%"/><rect x="13" y="2" width="9" height="9" rx="1.3" fill="%BASE%"/><rect x="2" y="13" width="9" height="9" rx="1.3" fill="%BASE%"/><rect x="13" y="13" width="9" height="9" rx="1.3" fill="%BASE%"/></g>',

  // 16) Presse — türkises Mikrofon mit weißem Ständer/Bügel
  presse:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M5 9V11Q5 18 12 18Q19 18 19 11V9M12 18V22M7 22H17" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="8" y="1.5" width="8" height="13" rx="4" fill="%BLUE%"/></g>',

  // 17) Kalender — weißer Kalenderrahmen mit einem türkisen markierten Tag
  kalender:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut2" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><rect x="4" y="8" width="16" height="2" rx="1" fill="black"/></mask></defs><g mask="url(#cut2)"><rect x="2" y="4" width="20" height="18" rx="2" fill="%BASE%"/><path d="M7 2V6M17 2V6" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g><rect x="9" y="13" width="6" height="6" rx="1" fill="%RED%"/></g>',

  // 18) Training — weiße Zielscheibe mit türkisem Zentrum
  training:
    '<g transform="translate(1 1) scale(0.9166666667)"><circle cx="12" cy="12" r="10" fill="none" stroke="%BASE%" stroke-width="2"/><circle cx="12" cy="12" r="6" fill="none" stroke="%BASE%" stroke-width="2"/><circle cx="12" cy="12" r="2" fill="%RED%"/></g>',

  // 19) Jugend — weißes Wappen mit türkisem Stern
  youth:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M3 2H21V10C21 16 17 20 12 22C7 20 3 16 3 10Z" fill="%BASE%"/><path d="M12 4.5L13.587020181189677 8.315654115187641L17.706339097770922 8.645898033750315L14.567852593996914 11.334345884812357L15.526711513754838 15.354101966249685L12 13.2L8.473288486245162 15.354101966249685L9.432147406003086 11.334345884812357L6.293660902229078 8.645898033750317L10.412979818810323 8.315654115187641Z" fill="%GOLD%"/></g>',

  // 20) Mitarbeiter — weiße Person mit türkiser Krawatte
  staff:
    '<g transform="translate(1 1) scale(0.9166666667)"><circle cx="12" cy="5" r="4" fill="%BASE%"/><path d="M3 22V17Q3 12 9 12H15Q21 12 21 17V22Z" fill="%BASE%"/><path d="M10 13H14L13 16L14 20L12 22L10 20L11 16Z" fill="%CLUB%"/></g>',

  // 21) Vereinsgelände — zwei Gebäude, das größere türkis
  facilities:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut7" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><rect x="13" y="5" width="3" height="3" rx="1" fill="black"/><rect x="18" y="5" width="2" height="3" rx="1" fill="black"/><rect x="13" y="11" width="3" height="3" rx="1" fill="black"/><rect x="18" y="11" width="2" height="3" rx="1" fill="black"/><rect x="4" y="13" width="2" height="3" rx="1" fill="black"/></mask></defs><g mask="url(#cut7)"><rect x="10" y="2" width="12" height="20" rx="1" fill="%CLUB%"/><rect x="2" y="10" width="6" height="12" rx="1" fill="%BASE%"/></g></g>',

  // 22) Statistiken/Tabelle — weißer Tabellenrahmen mit türkiser Kopfzeile
  stats:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut9" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><rect x="5" y="10" width="14" height="2" rx="1" fill="black"/><rect x="5" y="15" width="14" height="2" rx="1" fill="black"/><rect x="5" y="19" width="14" height="2" rx="1" fill="black"/></mask></defs><g mask="url(#cut9)"><rect x="2" y="2" width="20" height="20" rx="1.5" fill="%BASE%"/></g><rect x="2" y="2" width="20" height="5" rx="1.5" fill="%BLUE%"/></g>',

  // 23) Chronik — weiße Schriftrolle mit türkisen Textzeilen
  chronicle:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M5 2H19Q22 2 22 6H18V18Q18 22 14 22H4Q1 22 1 18H5Z" fill="%BASE%"/><path d="M8 7H15M8 12H15M8 17H13" fill="none" stroke="%BROWN%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // 24) Wiki — aufgeschlagenes Buch mit türkisem Buchrücken
  wiki:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M2 3Q7 1 11 4V22Q7 19 2 21ZM22 3Q17 1 13 4V22Q17 19 22 21Z" fill="%BASE%"/><rect x="11" y="4" width="2" height="18" rx="0.5" fill="%BLUE%"/></g>',

  // Menü — drei Balken, der mittlere in Vereinsfarbe
  menu:
    '<g transform="translate(1.68 1.68) scale(0.86)"><rect x="1.5" y="3" width="21" height="4" rx="1" fill="%BASE%"/><rect x="1.5" y="10" width="21" height="4" rx="1" fill="%CLUB%"/><rect x="1.5" y="17" width="21" height="4" rx="1" fill="%BASE%"/></g>',

  // Hauptmenü — Haus, Tür in Vereinsfarbe
  mainmenu:
    '<g transform="translate(1.68 1.68) scale(0.86)"><path fill="%BASE%" d="M1.8 10.1L11.3 1.8Q12 1.2 12.7 1.8L22.2 10.1Q23 10.8 22.2 11.6Q21.6 12.2 20.8 11.6L20 10.9V21Q20 22 19 22H5Q4 22 4 21V10.9L3.2 11.6Q2.4 12.2 1.8 11.6Q1 10.8 1.8 10.1Z"/><path fill="%CLUB%" d="M9 22V15Q9 14 10 14H14Q15 14 15 15V22Z"/></g>',

  // 27) Verträge — weißes Dokument mit türkiser Unterschrift
  contracts:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut6" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><rect x="6" y="11" width="11" height="2" rx="1" fill="black"/><rect x="6" y="15" width="6" height="2" rx="1" fill="black"/></mask></defs><g mask="url(#cut6)"><defs><mask id="cut0" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><path d="M14 1.5V8.5H21" fill="black"/></mask></defs><g mask="url(#cut0)"><path d="M4 1.5H15L21 7.5V21Q21 22.5 19.5 22.5H4Q3 22.5 3 21V3Q3 1.5 4 1.5Z" fill="%BASE%"/></g><path d="M16 2L21 7H16Z" fill="%BASE%"/></g><path d="M9 20Q11 16 12 19T16 19T20 19" fill="none" stroke="%BLUE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // 28) Beobachtungsliste — weißes Auge mit türkiser Iris
  // Ort / Stadion — Stecknadel
  pin:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M12 23C9 19 3 13 3 9A9 9 0 0 1 21 9C21 13 15 19 12 23Z" fill="%BASE%"/><circle cx="12" cy="9" r="4" fill="%RED%"/></g>',

  watchlist:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M1.5 12Q12 -3 22.5 12Q12 27 1.5 12Z" fill="%BASE%"/><circle cx="12" cy="12" r="4" fill="%BLUE%"/></g>',

  // 29) Verhandlungen — zwei Sprechblasen, eine türkis
  negotiations:
    '<g transform="translate(1 1) scale(0.9166666667)"><g transform="translate(0 -1) scale(.8)"><path d="M4 3H20Q22 3 22 5V15Q22 17 20 17H10L4 22V17Q2 17 2 15V5Q2 3 4 3Z" fill="%BASE%"/></g><g transform="translate(6 6) scale(.75)"><path d="M4 3H20Q22 3 22 5V15Q22 17 20 17H10L4 22V17Q2 17 2 15V5Q2 3 4 3Z" fill="%BLUE%"/></g></g>',

  // 30) Sponsoring — weißes Preisschild mit türkisem Loch
  sponsoring:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut10" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><circle cx="7" cy="7" r="2" fill="black"/></mask></defs><g mask="url(#cut10)"><path d="M2 2H12L22 12Q23 13 22 14L14 22Q13 23 12 22L2 12Z" fill="%GOLD%"/></g><circle cx="7" cy="7" r="2" fill="none" stroke="%BASE%" stroke-width="2"/></g>',

  // 31) Fans — weißes Herz mit türkiser Herzschlaglinie
  // Fanartikel: Fan-Trikot (Akzent = Brustring)
  merch:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M7 2L2 5L1 11L5 12V22H19V12L23 11L22 5L17 2Q12 6 7 2Z" fill="%BASE%"/><rect x="5" y="10" width="14" height="4" rx="0" fill="%CLUB%"/></g>',

  fans:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M12 22L2.8 12.8C-2 7.8 3.8-.2 9.2 3.8L12 6L14.8 3.8C20.2-.2 26 7.8 21.2 12.8Z" fill="%RED%"/><path d="M3 12H7L9 8L12 17L15 10L17 12H21" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // 32) International — weiße Weltkugel mit türkisen Meridianen
  international:
    '<g transform="translate(1 1) scale(0.9166666667)"><circle cx="12" cy="12" r="10" fill="%BASE%"/><path d="M2 12H22M4 6H20M4 18H20" fill="none" stroke="%BLUE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="12" cy="12" rx="4" ry="10" fill="none" stroke="%BLUE%" stroke-width="2"/></g>',

  // 33) Marketing — weißes Megafon mit türkisen Schallwellen
  marketing:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M2 8H8L16 3V19L8 14H2Z" fill="%BASE%"/><path d="M5 14H9L11 22H6Z" fill="%BASE%"/><path d="M19 8Q21 11 19 14M21 5Q24 11 21 17" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // 34) Taktik — weißes Taktikboard mit türkisem gestricheltem Laufweg
  tactics:
    '<g transform="translate(1 1) scale(0.9166666667)"><rect x="1.5" y="3" width="21" height="18" rx="1.5" fill="%GREEN%"/><rect x="1.5" y="3" width="21" height="18" rx="1" fill="none" stroke="%BASE%" stroke-width="2"/><path d="M5 7L8 10M8 7L5 10M5 15L8 18M8 15L5 18" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="17" cy="16" r="2" fill="none" stroke="%BASE%" stroke-width="2"/><path d="M11 17Q17 12 19 7" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 3"/><path d="M15 7H19V11" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // 35) Wetter — türkise Sonne mit Strahlen, davor weisse Wolke (leicht bewoelkt)
  weather:
    '<g transform="translate(1 1) scale(0.9166666667)"><g transform="translate(1 1)"><circle cx="8" cy="8" r="3" fill="%YELLOW%"/><path d="M14 8L16 8" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.242640687119286 12.242640687119284L13.65685424949238 13.65685424949238" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 14L8 16" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.7573593128807152 12.242640687119286L2.3431457505076203 13.65685424949238" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 8L0 8.000000000000002" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.7573593128807143 3.7573593128807152L2.3431457505076185 2.3431457505076203" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.999999999999999 2L7.999999999999998 0" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.242640687119284 3.7573593128807143L13.65685424949238 2.3431457505076185" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="translate(1 6) scale(.9)"><path d="M5 18C.5 18 .5 11 5 11C4 4 14 2 16 9C23 7 26 18 19 18Z" fill="%BASE%"/></g></g>',

  // =========================================================================
  // DASHBOARD-KOPFSYMBOLE (Zentrale) — solide, monochrom weiße Glyphen,
  // exakt nach Mockup "Variante 12". Bewusst EINFARBIG (nur %BASE% + dunkle
  // Aussparung #14171d), damit sie 1:1 wie in der Vorlage aussehen.
  // =========================================================================

  // Vereinsüberblick — antikes Gebäude (Säulen + Giebel), wie Mockup
  dashVerein:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M1 7L12 1L23 7Z" fill="%BASE%"/><rect x="2" y="10" width="2" height="9" rx="1" fill="%BASE%"/><rect x="8" y="10" width="2" height="9" rx="1" fill="%BASE%"/><rect x="14" y="10" width="2" height="9" rx="1" fill="%BASE%"/><rect x="20" y="10" width="2" height="9" rx="1" fill="%BASE%"/><rect x="1" y="21" width="22" height="2" rx="1" fill="%BASE%"/></g>',

  // Tabelle — massiver Pokal (rein weiß), wie Mockup
  dashTabelle:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M6 4H2V7Q2 12 7 12M18 4H22V7Q22 12 17 12" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 2H18V9Q18 15 13 16V19H11V16Q6 15 6 9Z" fill="%BASE%"/><rect x="7" y="20" width="10" height="2" rx="1" fill="%BASE%"/></g>',

  // Nächstes Spiel — Fußball (weiß mit dunklen Segmenten), wie Mockup
  dashBall:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut16" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><path d="M12 7L16.2 10L14.6 15H9.4L7.8 10Z" fill="black"/><path d="M4 4L7 3L6 7L2 9ZM17 3L20 5L22 9L18 7ZM3 17L7 16L8 21L5 20ZM16 21L17 16L21 17L19 20Z" fill="black"/></mask></defs><g mask="url(#cut16)"><circle cx="12" cy="12" r="10" fill="%BASE%"/></g></g>',

  // Finanzen — zwei Münzstapel (weiße Scheiben), wie Mockup
  dashFinanzen:
    '<g transform="translate(1 1) scale(0.9166666667)"><ellipse cx="6" cy="11.5" rx="5" ry="1" fill="%BASE%"/><ellipse cx="6" cy="15.5" rx="5" ry="1" fill="%BASE%"/><ellipse cx="6" cy="19.5" rx="5" ry="1" fill="%BASE%"/><ellipse cx="18" cy="3.5" rx="5" ry="1" fill="%BASE%"/><ellipse cx="18" cy="7.5" rx="5" ry="1" fill="%BASE%"/><ellipse cx="18" cy="11.5" rx="5" ry="1" fill="%BASE%"/><ellipse cx="18" cy="15.5" rx="5" ry="1" fill="%BASE%"/><ellipse cx="18" cy="19.5" rx="5" ry="1" fill="%BASE%"/></g>',

  // Kader — zwei Personen (weiß), wie Mockup
  dashKader:
    '<g transform="translate(1 1) scale(0.9166666667)"><circle cx="6" cy="5" r="2.5" fill="%BASE%"/><path d="M2 15V12Q2 9 6 9Q10 9 10 12V15Z" fill="%BASE%"/><circle cx="18" cy="5" r="2.5" fill="%BASE%"/><path d="M14 15V12Q14 9 18 9Q22 9 22 12V15Z" fill="%BASE%"/></g>',

  // Termine — Kalender mit Punkteraster, wie Mockup
  dashTermine:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut17" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><rect x="4" y="8" width="16" height="2" rx="1" fill="black"/><circle cx="6" cy="13" r="1.5" fill="black"/><circle cx="6" cy="19" r="1.5" fill="black"/><circle cx="12" cy="13" r="1.5" fill="black"/><circle cx="12" cy="19" r="1.5" fill="black"/><circle cx="18" cy="13" r="1.5" fill="black"/><circle cx="18" cy="19" r="1.5" fill="black"/></mask></defs><g mask="url(#cut17)"><rect x="2" y="4" width="20" height="18" rx="2" fill="%BASE%"/><path d="M7 2V6M17 2V6" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g></g>',

  // Nachrichten — Zeitung (weiß) mit Bild- und Textbloecken, im dash-Stil
  dashNews:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut18" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><rect x="5" y="5" width="6" height="6" rx="1" fill="black"/><rect x="14" y="5" width="5" height="2" rx="1" fill="black"/><rect x="14" y="9" width="5" height="2" rx="1" fill="black"/><rect x="5" y="14" width="14" height="2" rx="1" fill="black"/><rect x="5" y="18" width="14" height="2" rx="1" fill="black"/></mask></defs><g mask="url(#cut18)"><rect x="2" y="2" width="20" height="20" rx="1.5" fill="%BASE%"/></g></g>',

  // Kartenverkauf — weisse Eintrittskarte mit Kerben, Bernstein-Abrisslinie
  ticket:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut12" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><circle cx="1.5" cy="12" r="2.5" fill="black"/><circle cx="22.5" cy="12" r="2.5" fill="black"/></mask></defs><g mask="url(#cut12)"><rect x="1.5" y="5" width="21" height="14" rx="1.5" fill="%BASE%"/></g><path d="M16 7V17" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 3"/></g>',

  // Catering / Wuerstchenbude — weisser Imbissstand mit tuerkiser Markise
  catering:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut13" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><rect x="6" y="11" width="12" height="6" rx="1" fill="black"/></mask></defs><g mask="url(#cut13)"><rect x="3" y="8" width="18" height="14" rx="1" fill="%BASE%"/></g><path d="M3 2H21L23 8H1Z" fill="%BASE%"/><path d="M3 2H6L7 8H3Z" fill="%RED%"/><path d="M9 2H12L13 8H9Z" fill="%RED%"/><path d="M15 2H18L19 8H15Z" fill="%RED%"/><path d="M2 19H22" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // Textmodus: Trillerpfeife (Zuruf) — weisser Korpus, tuerkise Schallwellen
  whistle:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut8" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><circle cx="8" cy="15" r="3" fill="black"/></mask></defs><g mask="url(#cut8)"><path d="M3 10H15V14Q15 21 8 21Q1 21 1 14V12Q1 10 3 10Z" fill="%BASE%"/></g><circle cx="3" cy="21" r="1.5" fill="none" stroke="%BASE%" stroke-width="2"/><path d="M10 10V7H16V11L14 13Z" fill="%BASE%"/><path d="M18 5Q20 7 18 9M21 2Q25 7 21 12" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // Textmodus: Auswechslung — weisser Pfeil raus, tuerkiser Pfeil rein
  // Textmodus: Verletzung — Kreuz im Kreis
  injury:
    '<g transform="translate(1 1) scale(0.9166666667)"><circle cx="12" cy="12" r="10" fill="%BASE%"/><rect x="10" y="6" width="4" height="12" rx="0.5" fill="%RED%"/><rect x="6" y="10" width="12" height="4" rx="0.5" fill="%RED%"/></g>',

  // Textmodus: Aufwärmen — laufende Figur mit Bewegungsstrichen
  warmup:
    '<g transform="translate(1 1) scale(0.9166666667)"><circle cx="16" cy="3" r="2.5" fill="%BASE%"/><path d="M13 8L10 13L15 16L17 22M10 13L7 19L3 20M13 8L17 11L21 9M12 8L8 7L5 10" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 3H8M1 14H5" fill="none" stroke="%GREEN%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  swap:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M2 6L22 6M19.43908895894163 8.38573566008167L22 6L19.43908895894163 3.6142643399183307" fill="none" stroke="%GREEN%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 18L2 18M4.560911041058373 15.61426433991833L2 18L4.5609110410583735 20.385735660081668" fill="none" stroke="%RED%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // Spielergespräch — weisse Sprechblase, Akzent-Antwortblase
  talk:
    '<g transform="translate(1 1) scale(0.9166666667)"><g transform="scale(.9)"><path d="M4 3H20Q22 3 22 5V15Q22 17 20 17H10L4 22V17Q2 17 2 15V5Q2 3 4 3Z" fill="%BASE%"/></g><g transform="translate(12 13) scale(.45)"><path d="M4 3H20Q22 3 22 5V15Q22 17 20 17H10L4 22V17Q2 17 2 15V5Q2 3 4 3Z" fill="%BLUE%"/></g></g>',

  // Textmodus: Pause — zwei Balken
  pause:
    '<g transform="translate(1.68 1.68) scale(0.86)"><g fill="%BASE%"><rect x="5" y="1.5" width="4" height="21" rx="1"/><rect x="15" y="1.5" width="4" height="21" rx="1"/></g></g>',

  // Textmodus: Abspielen — grünes Dreieck
  play:
    '<g transform="translate(1.68 1.68) scale(0.86)"><path fill="%GREEN%" d="M4 2.7Q4 1.3 5.2 2L21.2 11Q23 12 21.2 13L5.2 22Q4 22.7 4 21.3Z"/></g>',

  // Textmodus: Vorspulen — helles + grünes Dreieck
  skip:
    '<g transform="translate(1.68 1.68) scale(0.86)"><path fill="%BASE%" d="M1.5 5Q1.5 3.5 2.7 4.5L10.4 11.2Q11.3 12 10.4 12.8L2.7 19.5Q1.5 20.5 1.5 19Z"/><path fill="%GREEN%" d="M13 5Q13 3.5 14.2 4.5L21.9 11.2Q22.8 12 21.9 12.8L14.2 19.5Q13 20.5 13 19Z"/></g>',

  // Stadionumfeld: Anreise — weisse Straßenbahn mit Akzent-Fensterband
  transit:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut14" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><circle cx="8" cy="17" r="1.5" fill="black"/><circle cx="16" cy="17" r="1.5" fill="black"/></mask></defs><g mask="url(#cut14)"><rect x="4" y="3" width="16" height="18" rx="3" fill="%BASE%"/></g><rect x="6" y="7" width="12" height="6" rx="1" fill="%YELLOW%"/><path d="M8 22L6 23M16 22L18 23M9 3L12 1L15 3" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // Stadionumfeld: Sicherheit — weisses Schild mit Akzent-Haken
  shield:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M3 2H21V10C21 16 17 20 12 22C7 20 3 16 3 10Z" fill="%BASE%"/><path d="M7 11L11 15L18 7" fill="none" stroke="%GREEN%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // Kapitän — weiße Armbinde (leicht gebogenes Band) mit Akzent-Streifen
  captain:
    '<path d="M4 8.2c5.3-1.6 10.7-1.6 16 0v7.6c-5.3-1.6-10.7-1.6-16 0Z" fill="%BASE%"/>' +
    '<path d="M9.6 7.4v8.2M14.4 7.4v8.2" fill="none" stroke="%ACCENT%" stroke-width="2.2"/>',

  // Saison-Briefing — weisses Klemmbrett mit Akzent-Klammer und Zeilen
  briefing:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut4" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><rect x="6" y="11" width="12" height="2" rx="1" fill="black"/><rect x="6" y="16" width="10" height="2" rx="1" fill="black"/></mask></defs><g mask="url(#cut4)"><rect x="3" y="3" width="18" height="19" rx="1.5" fill="%BASE%"/></g><rect x="7" y="1.5" width="10" height="6" rx="1.5" fill="%GOLD%"/></g>',

  // Briefing-Thema Politik — weisses Säulengebäude mit Akzent-Giebel
  politics:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M2 7L12 1L22 7Z" fill="%GREY%"/><rect x="4" y="10" width="4" height="9" rx="1" fill="%BASE%"/><rect x="10" y="10" width="4" height="9" rx="1" fill="%BASE%"/><rect x="16" y="10" width="4" height="9" rx="1" fill="%BASE%"/><rect x="1" y="21" width="22" height="2" rx="1" fill="%BASE%"/></g>',

  // Briefing-Thema Alltag — weisses Haus mit Akzent-Tür
  home:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M2 11L12 2L22 11H20V22H4V11Z" fill="%BASE%"/><rect x="9" y="14" width="6" height="8" rx="1" fill="%BROWN%"/></g>',

  // Briefing-Thema Kultur — weisse Doppelnote mit Akzent-Balken
  music:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M9 18V6M21 15V3" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 3L22 1V6L8 8Z" fill="%BLUE%"/><ellipse cx="5.5" cy="19" rx="4.5" ry="3" fill="%BASE%"/><ellipse cx="17.5" cy="17" rx="4.5" ry="3" fill="%BASE%"/></g>',

  // Damals & heute — weisse Sanduhr mit Akzent-Sand
  hourglass:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M4 2H20M4 22H20M6 2V6Q6 9 12 12Q18 15 18 18V22M18 2V6Q18 9 12 12Q6 15 6 18V22" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 20L12 15L16 20Z" fill="%YELLOW%"/></g>',

  // Neu im Spiel — weisses offenes Schloss mit Akzent-Bügel
  unlock:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M8 11V6Q8 1 13 1Q18 1 18 5" fill="none" stroke="%GREEN%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="4" y="11" width="16" height="12" rx="2" fill="%BASE%"/></g>',

  // ---- Trainingsbausteine (Training › Trainingsplan) ----
  // Ausdauer — weisses Herz mit Akzent-Puls
  trEndurance:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M12 22L2.8 12.8C-2 7.8 3.8-.2 9.2 3.8L12 6L14.8 3.8C20.2-.2 26 7.8 21.2 12.8Z" fill="%RED%"/><path d="M3 12H7L9 8L12 17L15 10L17 12H21" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // Kondition — weisse Stoppuhr mit Akzent-Zeiger
  trCircuit:
    '<g transform="translate(1 1) scale(0.9166666667)"><circle cx="12" cy="13" r="9" fill="none" stroke="%BASE%" stroke-width="2"/><rect x="9" y="1" width="6" height="2" rx="1" fill="%BASE%"/><path d="M18 5L20 3" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 13L16 8" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // Schnelligkeit — weisser Blitz mit Akzent-Tempolinien
  trSpeed:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M16 1L7 13H13L10 23L23 9H16Z" fill="%BASE%"/><path d="M2 4H8M1 10H5M2 19H6" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // Koordination — weisse Koordinationsleiter mit Akzent-Schritten
  trAgility:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M3 22L10 2M14 22L21 2M6 17H16M8 11H18M10 5H20" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="9" y="13" width="2.5" height="3" rx="1" fill="%YELLOW%"/><rect x="14" y="7" width="2.5" height="3" rx="1" fill="%YELLOW%"/></g>',

  // Kraft — weisse Hantelscheiben, Akzent-Stange
  trStrength:
    '<g transform="translate(1 1) scale(0.9166666667)"><rect x="1" y="10" width="22" height="4" rx="1" fill="%GREY%"/><rect x="2" y="6" width="3" height="12" rx="1" fill="%BASE%"/><rect x="7" y="3" width="3" height="18" rx="1" fill="%BASE%"/><rect x="14" y="3" width="3" height="18" rx="1" fill="%BASE%"/><rect x="19" y="6" width="3" height="12" rx="1" fill="%BASE%"/></g>',

  // Technik — weisser Ball mit Akzent-Bogen (Jonglieren)
  trTechnique:
    '<g transform="translate(1 1) scale(0.9166666667)"><g transform="translate(5 10) scale(.6)"><defs><mask id="cut19" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><path d="M12 7L16.2 10L14.6 15H9.4L7.8 10Z" fill="black"/><path d="M4 4L7 3L6 7L2 9ZM17 3L20 5L22 9L18 7ZM3 17L7 16L8 21L5 20ZM16 21L17 16L21 17L19 20Z" fill="black"/></mask></defs><g mask="url(#cut19)"><circle cx="12" cy="12" r="10" fill="%BASE%"/></g></g><path d="M3 9Q12 -3 21 9" fill="none" stroke="%GREEN%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // Dribbling — weisse Hütchen + Ball, Akzent-Laufweg
  trIndoor:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M2 20H22" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 7H5L7 17H0Z" fill="%YELLOW%"/><path d="M10 7H13L15 17H8Z" fill="%YELLOW%"/><path d="M18 7H21L23 17H16Z" fill="%YELLOW%"/></g>',

  trDribbling:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M4 3H7L9 10H2Z" fill="%YELLOW%"/><path d="M15 14H18L21 21H12Z" fill="%YELLOW%"/><circle cx="5" cy="18" r="3" fill="%BASE%"/><path d="M12 2C23 5 9 10 12 13" fill="none" stroke="%GREEN%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // Passspiel — zwei weisse Spieler, Akzent-Pass
  trPassing:
    '<g transform="translate(1 1) scale(0.9166666667)"><circle cx="5" cy="4" r="2.5" fill="%BASE%"/><path d="M1 14V11Q1 8 5 8Q9 8 9 11V14Z" fill="%BASE%"/><circle cx="19" cy="4" r="2.5" fill="%BASE%"/><path d="M15 14V11Q15 8 19 8Q23 8 23 11V14Z" fill="%BASE%"/><path d="M4 20L20 20M17.43908895894163 22.385735660081668L20 20L17.43908895894163 17.614264339918332" fill="none" stroke="%GREEN%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // Flanken — weisses Tor, Akzent-Flugkurve
  trCrossing:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M3 22V6H21V22" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 16C6 3 19 12 17 17M13 15L17 18L20 14" fill="none" stroke="%GREEN%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // Torschuss — weisses Tor mit Netz, Akzent-Ball im Winkel
  trShooting:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut20" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><rect x="4" y="6" width="7" height="6" rx="1" fill="black"/><rect x="13" y="6" width="7" height="6" rx="1" fill="black"/><rect x="4" y="14" width="7" height="6" rx="1" fill="black"/><rect x="13" y="14" width="7" height="6" rx="1" fill="black"/></mask></defs><g mask="url(#cut20)"><rect x="2" y="4" width="20" height="18" rx="1" fill="%BASE%"/></g><circle cx="18" cy="7" r="4" fill="%GREEN%"/></g>',

  // Kopfball — weisser Kopf, Akzent-Ball
  trHeading:
    '<g transform="translate(1 1) scale(0.9166666667)"><g transform="translate(0 3) scale(.85)"><path d="M6 22V17Q2 14 3 8Q4 1 11 1Q18 1 18 8L22 12H18V17H14V22Z" fill="%BASE%"/></g><circle cx="20" cy="5" r="3.5" fill="%GREEN%"/></g>',

  // Verteidigung — weisses Schild mit Akzent-Riegel
  trDefending:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M3 2H21V10C21 16 17 20 12 22C7 20 3 16 3 10Z" fill="%BASE%"/><rect x="5" y="9" width="14" height="4" rx="1" fill="%BLUE%"/></g>',

  // Taktik — weisse Taktiktafel (X/O) mit Akzent-Laufweg
  trTactics:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut21" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><path d="M5 7L8 10M8 7L5 10" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7" cy="16" r="1.7" fill="none" stroke="black" stroke-width="2"/></mask></defs><g mask="url(#cut21)"><rect x="1.5" y="3" width="21" height="17" rx="1" fill="%BASE%"/></g><path d="M11 17Q17 16 19 8M15 8H19V12" fill="none" stroke="%GREEN%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 22H17" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // Spielform — weisses Spielfeld mit Akzent-Anstoßpunkt
  trMatch:
    '<g transform="translate(1 1) scale(0.9166666667)"><rect x="2" y="2" width="20" height="20" rx="1.5" fill="%GREEN%"/><path d="M2 12H22" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="5" fill="none" stroke="%BASE%" stroke-width="2"/><circle cx="12" cy="12" r="1.5" fill="%BASE%"/></g>',

  // Torwart — weisser Handschuh mit Akzent-Bündchen
  trGoalkeeper:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M6 17L2 12Q1 10 3 9Q4 8 6 11V4Q6 1 8 2L9 9V2Q10 0 12 2L13 9V3Q15 1 16 4V10L17 6Q19 4 20 7L19 15L17 19H8Z" fill="%BASE%"/><rect x="7" y="18" width="11" height="5" rx="1" fill="%YELLOW%"/></g>',

  // Standards — weisse Eckfahne mit Akzent-Fahne
  trSetpiece:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M6 2V22M2 22H12" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="7" y="2" width="14" height="10" rx="0.5" fill="%YELLOW%"/><rect x="7" y="2" width="7" height="5" rx="0" fill="%RED%"/><rect x="14" y="7" width="7" height="5" rx="0" fill="%RED%"/></g>',

  // Mentaltraining — weisser Kopf mit Akzent-Gedanke
  trMental:
    '<g transform="translate(1 1) scale(0.9166666667)"><g transform="translate(0 4) scale(.8)"><path d="M6 22V17Q2 14 3 8Q4 1 11 1Q18 1 18 8L22 12H18V17H14V22Z" fill="%BASE%"/></g><circle cx="18" cy="5" r="4" fill="%BLUE%"/><circle cx="16" cy="12" r="1.5" fill="%BLUE%"/></g>',

  // Regeneration — weisse Batterie, Akzent-Ladung
  trRecovery:
    '<g transform="translate(1 1) scale(0.9166666667)"><rect x="1.5" y="6" width="18" height="12" rx="2" fill="none" stroke="%BASE%" stroke-width="2"/><rect x="21" y="9" width="2" height="6" rx="1" fill="%BASE%"/><path d="M11 8L6 13H10L8 17L15 11H11Z" fill="%GREEN%"/></g>',

  // Pressing — weisse Pfeile auf den Akzent-Ball
  trPressing:
    '<g transform="translate(1 1) scale(0.9166666667)"><circle cx="12" cy="12" r="3" fill="%RED%"/><path d="M12 1L12 6M9.61426433991833 3.4390889589416274L12 6L14.38573566008167 3.439088958941627" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 21L7 16M6.876132300214436 19.49780742651019L7 16L3.5021925734898107 16.123867699785563" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 21L17 16M20.49780742651019 16.123867699785563L17 16L17.123867699785563 19.49780742651019" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // Videoanalyse — weisser Bildschirm mit Akzent-Play
  trVideo:
    '<g transform="translate(1 1) scale(0.9166666667)"><rect x="2" y="2" width="20" height="15" rx="1.5" fill="%BASE%"/><path d="M12 17V22M7 22H17" fill="none" stroke="%BASE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 5L16 9.5L9 14Z" fill="%BLUE%"/></g>',

  // Athletik — weisse Kettlebell mit Akzent-Griff
  trAthletics:
    '<g transform="translate(1 1) scale(0.9166666667)"><circle cx="12" cy="6" r="4" fill="none" stroke="%GREY%" stroke-width="3"/><path d="M7 10Q12 8 17 10L20 17Q21 22 17 22H7Q3 22 4 17Z" fill="%BASE%"/></g>',

  // Frei — gestricheltes Feld mit Akzent-Strich
  trFree:
    '<g transform="translate(1 1) scale(0.9166666667)"><rect x="2" y="2" width="20" height="20" rx="3" fill="none" stroke="%BASE%" stroke-width="2" stroke-dasharray="3 3"/><path d="M9 12H15" fill="none" stroke="%GREY%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',

  // ---- Spielerprofil: Knöpfe + Trend (einfarbig über currentColor) ----
  navPrev:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M16 2L6 12L16 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  navNext:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M8 2L18 12L8 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  close:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M3 3L21 21M21 3L3 21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  // Auswahlliste (ui/Select.tsx): Pfeil nach unten + Haken der gewählten Zeile
  navDown:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M2 7L12 17L22 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  // Gesperrte Wahl (Taktik: noch nicht bekannt / schließt sich aus) – einfarbig
  lockMono:
    '<g transform="translate(1 1) scale(0.9166666667)"><rect x="3" y="10" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 10V6A5 5 0 0 1 17 6V10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  // Spielerinfo-Box im Transfermarkt: Beobachten (Auge) und Scouten (Lupe) – einfarbig
  eyeMono:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M2 12Q12 -2 22 12Q12 26 2 12Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="currentColor"/></g>',
  search:
    '<g transform="translate(1 1) scale(0.9166666667)"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16L22 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  check:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M2 12L9 20L22 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  trendUp:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M12 22V2M4 10L12 2L20 10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  medCross:
    '<g transform="translate(1 1) scale(0.9166666667)"><rect x="2" y="2" width="20" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 12H17M12 7V17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  // Spieler-Infokarte (Listen: Knopf zwischen Gesicht und Name) – einfarbig
  info:
    '<g transform="translate(1 1) scale(0.9166666667)"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="7" r="1.5" fill="currentColor"/><path d="M12 12V18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  // Warnung (Textmodus: Grund der Spielunterbrechung) – einfarbig
  warn:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M11 3Q12 1 13 3L22 20Q23 22 21 22H3Q1 22 2 20Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 8V13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="18" r="1.4" fill="currentColor"/></g>',
  // Würfel (Neues Spiel: anderes Gesicht)
  dice:
    '<g transform="translate(1 1) scale(0.9166666667)"><rect x="2" y="2" width="20" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="7" cy="7" r="1.5" fill="currentColor"/><circle cx="17" cy="7" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="7" cy="17" r="1.5" fill="currentColor"/><circle cx="17" cy="17" r="1.5" fill="currentColor"/></g>',

  // ---- Neuer Satz 12/2026: Wetterarten (components/WeatherGlyph.tsx), Nachricht offen (Kopfzeile), Schloss Verhandlung ----
  wxSunny:
    '<g transform="translate(1 1) scale(0.9166666667)"><circle cx="12" cy="12" r="5" fill="%YELLOW%"/><path d="M20 12L22 12" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.65685424949238 17.65685424949238L19.071067811865476 19.071067811865476" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 20L12 22" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.34314575050762 17.65685424949238L4.928932188134525 19.071067811865476" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 12.000000000000002L2 12.000000000000002" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.3431457505076185 6.34314575050762L4.928932188134523 4.928932188134525" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.999999999999998 4L11.999999999999998 2" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.65685424949238 6.3431457505076185L19.071067811865476 4.928932188134523" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  wxCloudy:
    '<g transform="translate(1 1) scale(0.9166666667)"><g transform="translate(1 1)"><circle cx="8" cy="8" r="3" fill="%YELLOW%"/><path d="M14 8L16 8" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.242640687119286 12.242640687119284L13.65685424949238 13.65685424949238" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 14L8 16" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.7573593128807152 12.242640687119286L2.3431457505076203 13.65685424949238" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 8L0 8.000000000000002" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.7573593128807143 3.7573593128807152L2.3431457505076185 2.3431457505076203" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.999999999999999 2L7.999999999999998 0" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.242640687119284 3.7573593128807143L13.65685424949238 2.3431457505076185" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="translate(0 6) scale(.95)"><path d="M5 18C.5 18 .5 11 5 11C4 4 14 2 16 9C23 7 26 18 19 18Z" fill="%BASE%"/></g></g>',
  wxRain:
    '<g transform="translate(1 1) scale(0.9166666667)"><g transform="translate(0 -3)"><path d="M5 18C.5 18 .5 11 5 11C4 4 14 2 16 9C23 7 26 18 19 18Z" fill="%BASE%"/></g><path d="M6 18L4 22M13 18L11 22M20 18L18 22" fill="none" stroke="%BLUE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  wxSnow:
    '<g transform="translate(1 1) scale(0.9166666667)"><g transform="translate(0 -3)"><path d="M5 18C.5 18 .5 11 5 11C4 4 14 2 16 9C23 7 26 18 19 18Z" fill="%BASE%"/></g><circle cx="5" cy="21" r="1.5" fill="%BLUE%"/><circle cx="12" cy="21" r="1.5" fill="%BLUE%"/><circle cx="19" cy="21" r="1.5" fill="%BLUE%"/></g>',
  wxHeat:
    '<g transform="translate(1 1) scale(0.9166666667)"><g transform="translate(0 0)"><circle cx="12" cy="9" r="3" fill="%YELLOW%"/><path d="M18 9L20 9" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16.242640687119284 13.242640687119284L17.65685424949238 14.65685424949238" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 15L12 17" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.757359312880715 13.242640687119286L6.34314575050762 14.65685424949238" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 9L4 9.000000000000002" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.757359312880714 4.757359312880715L6.3431457505076185 3.3431457505076203" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.999999999999998 3L11.999999999999998 1" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16.242640687119284 4.757359312880714L17.65685424949238 3.3431457505076185" fill="none" stroke="%YELLOW%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M5 17Q3 19 5 21M12 17Q10 19 12 21M19 17Q17 19 19 21" fill="none" stroke="%RED%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  wxWind:
    '<g transform="translate(1 1) scale(0.9166666667)"><g transform="translate(0 -4)"><path d="M5 18C.5 18 .5 11 5 11C4 4 14 2 16 9C23 7 26 18 19 18Z" fill="%BASE%"/></g><path d="M2 18H16Q21 18 19 15M5 22H20Q24 22 22 19" fill="none" stroke="%BLUE%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  wxFog:
    '<g transform="translate(1 1) scale(0.9166666667)"><g transform="translate(3 -2.5) scale(.75)"><path d="M5 18C.5 18 .5 11 5 11C4 4 14 2 16 9C23 7 26 18 19 18Z" fill="%BASE%"/></g><path d="M2 14H20M4 18H22M2 22H20" fill="none" stroke="%GREY%" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>',
  mail:
    '<g transform="translate(1 1) scale(0.9166666667)"><defs><mask id="cut22" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="white"/><path d="M3 7L12 14L21 7" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></mask></defs><g mask="url(#cut22)"><rect x="2" y="5" width="20" height="16" rx="2" fill="%BASE%"/></g><circle cx="20" cy="4" r="3.5" fill="%RED%"/></g>',
  lockClosed:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M7 11V6A5 5 0 0 1 17 6V11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="3" y="10" width="18" height="13" rx="2" fill="currentColor"/></g>',
  lockOpen:
    '<g transform="translate(1 1) scale(0.9166666667)"><path d="M7 11V6Q7 1 12 1Q17 1 17 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="3" y="10" width="18" height="13" rx="2" fill="currentColor"/></g>',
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
