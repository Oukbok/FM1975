// =============================================================================
// LÄNDER DER WELT ohne eigene Liga im Spiel (Wunsch Pascal 12/2026: alle
// Nationalmannschaften der Welt, data/worldNations.ts). Vereinfachte Flaggen im
// 30×20-Raster wie data/countryFlags.ts – gedämpfte Töne, aber mit dem
// unterscheidenden Zeichen (Stern, Halbmond, Scheibe, Dreieck …), damit keine zwei
// Länder gleich aussehen. Frühere Flaggen über `eras` (Obervolta, Dahome, Libyen …).
// Schlüssel = deutscher Ländername; eingemischt in COUNTRY_INFO (bestehende
// Einträge haben Vorrang).
// =============================================================================
import type { CountryInfo, FlagMark } from './countryFlags';
import { R, W, B, G, Y, K, NAVY, SKY, ORANGE, star, circle, rect, path, line, crescent, unionJack, shield } from './flagParts';

const MAROON = '#7a1f35', TEAL = '#2a9a9a', CRIMSON = '#a3283a', LBLUE = '#5aa6dc', BROWN = '#8a5a2b', GOLD = '#c9a23a';

/** Blaue Dienstflagge (Union Jack oben am Mast + Wappen rechts) – britische Überseegebiete. */
const ensign = (crest: FlagMark[], bg = NAVY): CountryInfo['flag'] => ({ kind: 'plain', bg, marks: [...unionJack(0, 0, 15, 10), ...crest] });
/** Kleines Wappen rechts in der Dienstflagge. */
const crestAt = (fill: string, rim: string, inner?: FlagMark): FlagMark[] =>
  [{ t: 'path', d: shield(19.5, 5, 6, 8.4), fill, stroke: rim, sw: 0.5 }, ...(inner ? [inner] : [])];
/** Schrägband von links unten nach rechts oben. */
const diag = (c: string, w: number): FlagMark => line('M-2 22L32 -2', c, w);
const tri = (c: string, to = 12): FlagMark => path(`M0 0L${to} 10L0 20Z`, c);

const I = (name: string, code: string, flag: CountryInfo['flag'], eras?: CountryInfo['eras']): CountryInfo => ({ name, code, flag, ...(eras ? { eras } : {}) });

export const WORLD_COUNTRY_INFO: Record<string, CountryInfo> = {
  // ---- Europa ---------------------------------------------------------------
  Faeroeer: I('Färöer', 'FRO', { kind: 'nordic', bg: W, cross: LBLUE, inner: R }),
  Liechtenstein: I('Liechtenstein', 'LIE', { kind: 'h', c: [B, R], marks: [path('M5 7.4L5.4 5.2L6.6 6.2L7.5 4.6L8.4 6.2L9.6 5.2L10 7.4Z', Y)] }),
  'San Marino': I('San Marino', 'SMR', { kind: 'h', c: [W, SKY], marks: [{ t: 'path', d: shield(13, 6.4, 4, 5.4), fill: SKY, stroke: Y, sw: 0.5 }, rect(14.6, 7.4, 0.8, 2.6, W)] }),
  Andorra: I('Andorra', 'AND', { kind: 'v', c: [B, Y, R], w: [8, 9, 8], marks: [{ t: 'path', d: shield(13.4, 7, 3.2, 4.6), fill: Y, stroke: BROWN, sw: 0.5 }, rect(14, 7.6, 0.8, 3, R), rect(15.2, 7.6, 0.8, 3, R)] }),
  Gibraltar: I('Gibraltar', 'GIB', { kind: 'h', c: [W, R], w: [2, 1], marks: [rect(11.6, 5.4, 6.8, 6, R), rect(12.6, 3.8, 1.4, 1.8, R), rect(14.3, 3.8, 1.4, 1.8, R), rect(16, 3.8, 1.4, 1.8, R), path('M14.6 17.6H15.4V13.4H14.6Z', Y)] }),
  Kosovo: I('Kosovo', 'KOS', { kind: 'plain', bg: B, marks: [path('M11.4 9.2L13 7.6L15.4 7.4L17.6 8.2L19 9.8L18.2 12L16.4 13.8L14 13.6L12.4 12Z', Y),
    ...[9.4, 11.8, 14.2, 16.6, 19, 21.4].map((x, i) => star(x - 0.4, 5.6 - Math.sin((i + 0.5) / 6 * Math.PI) * 1.4, 0.8, W))] }),
  // Ab 7.6.1995 Rot-Grün mit Ornament am Mast; 1991–1995 Weiß-Rot-Weiß
  Belarus: I('Belarus', 'BLR', { kind: 'h', c: [R, G], w: [2, 1], marks: [rect(0, 0, 3, 20, W), ...[2, 6, 10, 14, 18].map((y) => path(`M1.5 ${y - 1.4}L2.6 ${y}L1.5 ${y + 1.4}L0.4 ${y}Z`, R))] },
    [{ until: '1995-06-07', flag: { kind: 'h', c: [W, R, W] } }]),
  Moldau: I('Moldau', 'MDA', { kind: 'v', c: ['#2d5fb0', '#e8c43a', '#c8323c'], marks: [path('M13.6 7.6L15 6.4L16.4 7.6L16.6 11L15 12.8L13.4 11Z', BROWN), rect(14.3, 8.6, 1.4, 2.2, R)] }),
  Estland: I('Estland', 'EST', { kind: 'h', c: ['#3b7bc8', K, W] }),
  Lettland: I('Lettland', 'LVA', { kind: 'h', c: ['#9e2a35', W, '#9e2a35'], w: [2, 1, 2] }),
  Litauen: I('Litauen', 'LTU', { kind: 'h', c: [Y, G, R] }),
  Armenien: I('Armenien', 'ARM', { kind: 'h', c: [R, B, ORANGE] }),
  Aserbaidschan: I('Aserbaidschan', 'AZE', { kind: 'h', c: [LBLUE, R, G], marks: [crescent(14, 10, 2.6, 14.7, 2.1, W), star(17, 10, 1.1, W, { n: 8, rot: -90 })] }),
  Kasachstan: I('Kasachstan', 'KAZ', { kind: 'plain', bg: '#3fa9c8', marks: [star(15, 8.6, 3, Y, { n: 16, inner: 0.6 }), circle(15, 8.6, 1.8, Y), path('M10.6 13.4Q15 11 19.4 13.4Q15 12.4 10.6 13.4Z', Y), rect(1.6, 0, 1.4, 20, '#7fd0e0')] }),

  // ---- Südamerika -----------------------------------------------------------
  Bolivien: I('Bolivien', 'BOL', { kind: 'h', c: [R, Y, G] }),
  // Bogen aus 7 (ab 2006: 8) weißen Sternen
  Venezuela: I('Venezuela', 'VEN', { kind: 'h', c: [Y, B, R], marks: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => star(15 + Math.cos(Math.PI * (1 - (k + 0.5) / 8)) * 4.6, 11.4 - Math.sin(Math.PI * (k + 0.5) / 8) * 3, 0.7, W)) },
    [{ until: '2006-03-12', flag: { kind: 'h', c: [Y, B, R], marks: [0, 1, 2, 3, 4, 5, 6].map((k) => star(15 + Math.cos(Math.PI * (1 - (k + 0.5) / 7)) * 4.6, 11.4 - Math.sin(Math.PI * (k + 0.5) / 7) * 3, 0.75, W)) } }]),

  // ---- Nord- und Mittelamerika, Karibik ---------------------------------------
  Honduras: I('Honduras', 'HON', { kind: 'h', c: ['#3a7cc8', W, '#3a7cc8'], marks: [[15, 10], [11.6, 8.6], [18.4, 8.6], [11.6, 11.4], [18.4, 11.4]].map(([x, y]) => star(x, y, 0.8, '#3a7cc8')) }),
  'El Salvador': I('El Salvador', 'SLV', { kind: 'h', c: [B, W, B], marks: [{ t: 'circle', x: 15, y: 10, r: 2.4, fill: W, stroke: GOLD, sw: 0.4 }, path('M13.4 11L15 8.2L16.6 11Z', G)] }),
  Guatemala: I('Guatemala', 'GUA', { kind: 'v', c: [LBLUE, W, LBLUE], marks: [line('M12.8 11.4Q15 14.2 17.2 11.4', G, 0.7), path('M14 9.8Q15 7.6 16.4 8.8Q15.6 9.6 15.8 11Q14.6 10.8 14 9.8Z', G)] }),
  Panama: I('Panama', 'PAN', { kind: 'plain', bg: W, marks: [rect(15, 0, 15, 10, R), rect(0, 10, 15, 10, B), star(7.5, 5, 2, B), star(22.5, 15, 2, R)] }),
  Haiti: I('Haiti', 'HAI', { kind: 'h', c: [B, R], marks: [rect(11, 6.6, 8, 6.8, W), path('M13 12.4L15 8L17 12.4Z', G), rect(14.7, 7.6, 0.6, 3, BROWN)] }),
  'Trinidad und Tobago': I('Trinidad und Tobago', 'TRI', { kind: 'plain', bg: R, marks: [line('M-1 -1L31 21', W, 7.6), line('M-1 -1L31 21', K, 5.4)] }),
  Kuba: I('Kuba', 'CUB', { kind: 'h', c: [B, W, B, W, B], marks: [path('M0 0L13 10L0 20Z', R), star(4.4, 10, 2.2, W)] }),
  Nicaragua: I('Nicaragua', 'NCA', { kind: 'h', c: ['#2f6fc0', W, '#2f6fc0'], marks: [{ t: 'path', d: 'M12.8 11.6L15 7.8L17.2 11.6Z', fill: LBLUE, stroke: GOLD, sw: 0.45 }, line('M13.4 11.2H16.6', G, 0.5)] }),
  Suriname: I('Suriname', 'SUR', { kind: 'h', c: [G, W, R, W, G], w: [2, 1, 4, 1, 2], marks: [star(15, 10, 2.6, Y)] }),
  Guyana: I('Guyana', 'GUY', { kind: 'plain', bg: G, marks: [path('M0 0L30 10L0 20Z', W), path('M0 0.9L28 10L0 19.1Z', Y), path('M0 0L15 10L0 20Z', K), path('M0 1L13.4 10L0 19Z', R)] }),
  Belize: I('Belize', 'BLZ', { kind: 'h', c: [R, '#1f4fa0', R], w: [1, 8, 1], marks: [circle(15, 10, 5, W), { t: 'circle', x: 15, y: 10, r: 4.4, stroke: G, sw: 0.6 }, rect(13.6, 8.4, 2.8, 3, '#1f4fa0')] }),
  // Niederländische Antillen bis 10.10.2010
  'Niederländische Antillen': I('Niederländische Antillen', 'ANT', { kind: 'plain', bg: W, marks: [rect(12.5, 0, 5, 20, R), rect(0, 7.5, 30, 5, '#2c4f9e'), ...[[12, 9], [15, 8.4], [18, 9], [13.3, 11.4], [16.7, 11.4]].map(([x, y]) => star(x, y, 0.7, W))] }),
  'Curaçao': I('Curaçao', 'CUW', { kind: 'h', c: ['#2c4f9e', '#2c4f9e', Y, '#2c4f9e'], w: [5, 3, 1, 3], marks: [star(4, 4, 1, W), star(7.2, 7.2, 1.4, W)] }),
  Aruba: I('Aruba', 'ARU', { kind: 'h', c: [LBLUE, LBLUE, Y, LBLUE, Y, LBLUE], w: [12, 1, 1, 1, 1, 4], marks: [star(4, 4.4, 2.4, R, { n: 4, inner: 0.35, stroke: W, sw: 0.4 })] }),
  Bermuda: I('Bermuda', 'BER', ensign(crestAt(W, GOLD, path('M20.4 9.6L22.5 8.2L24.6 9.6L24 12L21 12Z', R)), R)),
  Bahamas: I('Bahamas', 'BAH', { kind: 'h', c: [TEAL, Y, TEAL], marks: [path('M0 0L12 10L0 20Z', K)] }),
  Barbados: I('Barbados', 'BRB', { kind: 'v', c: [B, Y, B], marks: [line('M15 6V15M12.6 7Q12.6 10.6 15 10.6Q17.4 10.6 17.4 7', K, 0.9)] }),
  'Antigua und Barbuda': I('Antigua und Barbuda', 'ATG', { kind: 'plain', bg: R, marks: [path('M0 0H30L15 20Z', K), path('M5.6 7.6H24.4L15 20Z', B), path('M9.2 12.4H20.8L15 20Z', W), star(15, 7.6, 3, Y, { n: 12, inner: 0.55 }), rect(5, 7.6, 20, 0.1, K)] }),
  Dominica: I('Dominica', 'DMA', { kind: 'plain', bg: G, marks: [rect(12, 0, 2, 20, Y), rect(14, 0, 2, 20, K), rect(16, 0, 2, 20, W), rect(0, 8, 30, 2, Y), rect(0, 10, 30, 2, K), rect(0, 12, 30, 2, W), circle(15, 10, 3.6, R), path('M14.2 9L15.6 8.6L15.8 11.4L14.6 11Z', '#5a2a7a')] }),
  Grenada: I('Grenada', 'GRN', { kind: 'plain', bg: R, marks: [path('M2.6 2.6H27.4L15 10Z', Y), path('M2.6 17.4H27.4L15 10Z', Y), path('M2.6 2.6V17.4L15 10Z', G), path('M27.4 2.6V17.4L15 10Z', G), circle(15, 10, 2, R), star(15, 10, 1.1, Y)] }),
  'St. Lucia': I('St. Lucia', 'LCA', { kind: 'plain', bg: '#66c0e8', marks: [path('M15 3.4L20.6 16.6H9.4Z', W), path('M15 5.4L19.4 16.6H10.6Z', K), path('M15 10L19.4 16.6H10.6Z', Y)] }),
  'St. Vincent und die Grenadinen': I('St. Vincent und die Grenadinen', 'VIN', { kind: 'v', c: [B, Y, G], w: [1, 2, 1], marks: [[12.4, 9], [17.6, 9], [15, 13]].map(([x, y]) => path(`M${x} ${y - 2.2}L${x + 1.4} ${y}L${x} ${y + 2.2}L${x - 1.4} ${y}Z`, G)) }),
  'St. Kitts und Nevis': I('St. Kitts und Nevis', 'SKN', { kind: 'plain', bg: G, marks: [path('M30 0V20H0Z', R), diag(Y, 9), diag(K, 6.4), star(11.4, 12.2, 1.3, W, { rot: -36 }), star(18.6, 7.8, 1.3, W, { rot: -36 })] }),
  'Dominikanische Republik': I('Dominikanische Republik', 'DOM', { kind: 'cross', bg: '#1f4fa0', cross: W, marks: [rect(17, 0, 13, 8.5, R), rect(0, 11.5, 13, 8.5, R), circle(15, 10, 1.2, G)] }),
  'Puerto Rico': I('Puerto Rico', 'PUR', { kind: 'h', c: [R, W, R, W, R], marks: [path('M0 0L13 10L0 20Z', LBLUE), star(4.4, 10, 2.2, W)] }),
  Kaimaninseln: I('Kaimaninseln', 'CAY', ensign(crestAt(W, R, path('M20.4 10.4Q22.5 8.6 24.6 10.4V12Q22.5 13.6 20.4 12Z', LBLUE)))),
  'Turks- und Caicosinseln': I('Turks- und Caicosinseln', 'TCA', ensign(crestAt(Y, Y, circle(22.5, 9.4, 1, R)))),
  'Britische Jungferninseln': I('Britische Jungferninseln', 'VGB', ensign(crestAt(G, W, rect(22, 7, 1, 4, W)))),
  'Amerikanische Jungferninseln': I('Amerikanische Jungferninseln', 'VIR', { kind: 'plain', bg: W, marks: [path('M10.8 6.6Q15 9.6 19.2 6.6Q18.6 10 15 10.4Q11.4 10 10.8 6.6Z', Y), { t: 'path', d: shield(13.6, 9, 2.8, 3.6), fill: B, stroke: R, sw: 0.4 }, line('M6 8L7.2 12L8.4 8', B, 0.6), line('M22.2 8V12', B, 0.6)] }),
  Anguilla: I('Anguilla', 'AIA', ensign([{ t: 'path', d: shield(19.5, 5, 6, 8.4), fill: W, stroke: W, sw: 0.3 }, rect(19.5, 11, 6, 2.4, '#5aa6dc'), ...[[21.2, 7.4], [23.8, 7.4], [22.5, 9.4]].map(([x, y]) => circle(x, y, 0.8, ORANGE))])),
  Montserrat: I('Montserrat', 'MSR', ensign(crestAt(LBLUE, W, path('M21 12.6H24V10.4L22.5 7.6L21 10.4Z', BROWN)))),

  // ---- Afrika ---------------------------------------------------------------
  Guinea: I('Guinea', 'GUI', { kind: 'v', c: [R, Y, G] }),
  // Burkina Faso ab 4.8.1984; Obervolta davor Schwarz-Weiß-Rot
  'Burkina Faso': I('Burkina Faso', 'BFA', { kind: 'h', c: [R, G], marks: [star(15, 10, 2.8, Y)] }, [{ until: '1984-08-04', flag: { kind: 'h', c: [K, W, R] } }]),
  // Benin: 1975–1990 Grün mit rotem Stern, davor und danach Grün-Gelb-Rot
  Benin: I('Benin', 'BEN', { kind: 'h', c: [Y, R], marks: [rect(0, 0, 12, 20, G)] }, [{ until: '1975-11-30', flag: { kind: 'h', c: [Y, R], marks: [rect(0, 0, 12, 20, G)] } }, { until: '1990-08-01', flag: { kind: 'plain', bg: G, marks: [star(5, 4, 2.6, R)] } }]),
  Niger: I('Niger', 'NIG', { kind: 'h', c: [ORANGE, W, G], marks: [circle(15, 10, 2.2, ORANGE)] }),
  // Ab 1992 Blau mit Streifen und Sternenkranz; 1975–1992 Gelb/Grün mit rotem Band
  'Kap Verde': I('Kap Verde', 'CPV', { kind: 'h', c: [B, B, W, R, W, B], w: [6, 1, 1, 1, 1, 4], marks: Array.from({ length: 10 }, (_, k) => star(11 + Math.cos(k / 10 * 2 * Math.PI) * 4, 12.5 + Math.sin(k / 10 * 2 * Math.PI) * 4, 0.6, Y)) },
    [{ until: '1992-09-25', flag: { kind: 'h', c: [Y, G], marks: [rect(0, 0, 10, 20, R), star(5, 7.6, 1.6, K), line('M2.6 11Q5 14 7.4 11', Y, 0.6)] } }]),
  'Guinea-Bissau': I('Guinea-Bissau', 'GNB', { kind: 'h', c: [Y, G], marks: [rect(0, 0, 10, 20, R), star(5, 10, 2.2, K)] }),
  Gambia: I('Gambia', 'GAM', { kind: 'h', c: [R, W, B, W, G], w: [6, 1, 4, 1, 6] }),
  'Sierra Leone': I('Sierra Leone', 'SLE', { kind: 'h', c: [G, W, '#3a7cc8'] }),
  // Ab 2017 mit roten Streifen oben und unten
  Mauretanien: I('Mauretanien', 'MTN', { kind: 'h', c: [R, G, R], w: [1, 6, 1], marks: [path('M10.4 8.6Q15 16.4 19.6 8.6Q15 13.6 10.4 8.6Z', Y), star(15, 7.8, 1.4, Y)] }, [{ until: '2017-08-15', flag: { kind: 'plain', bg: G, marks: [path('M10.4 8.6Q15 16.4 19.6 8.6Q15 13.6 10.4 8.6Z', Y), star(15, 7.8, 1.4, Y)] } }]),
  // Republik Kongo: ab 1991 Grün-Gelb-Rot schräg; davor Rot mit Wappen oben am Mast
  'Kongo': I('Kongo', 'CGO', { kind: 'plain', bg: Y, marks: [path('M0 0H20L0 20Z', G), path('M30 0V20H10Z', R)] }, [{ until: '1991-06-10', flag: { kind: 'plain', bg: R, marks: [star(3.6, 2.6, 1.2, Y), line('M2 5.6Q3.6 7.6 5.2 5.6', G, 0.6)] } }]),
  'Zentralafrikanische Republik': I('Zentralafrikanische Republik', 'CTA', { kind: 'h', c: [B, W, G, Y], marks: [rect(13, 0, 4, 20, R), star(4, 2.5, 1.6, Y)] }),
  Tschad: I('Tschad', 'CHA', { kind: 'v', c: [NAVY, '#f0c832', '#c42f38'] }),
  'Äquatorialguinea': I('Äquatorialguinea', 'EQG', { kind: 'h', c: [G, W, R], marks: [path('M0 0L7 10L0 20Z', '#3a6fc0'), { t: 'path', d: shield(13.8, 7.6, 2.4, 3.6), fill: W, stroke: '#7a7f86', sw: 0.3 }, rect(14.8, 8.4, 0.4, 2.4, G)] }),
  'São Tomé und Príncipe': I('São Tomé und Príncipe', 'STP', { kind: 'h', c: [G, Y, G], w: [1, 1.5, 1], marks: [path('M0 0L9 10L0 20Z', R), star(14, 10, 1.6, K), star(21, 10, 1.6, K)] }),
  Angola: I('Angola', 'ANG', { kind: 'h', c: [R, K], marks: [line('M12.6 12Q16.6 11.4 17.6 7', Y, 0.9), { t: 'path', d: 'M14.2 7.4A3.2 3.2 0 1 0 18.4 11.6', stroke: Y, sw: 0.8 }, star(15.6, 8.2, 0.9, Y)] }),
  Mosambik: I('Mosambik', 'MOZ', { kind: 'h', c: [G, W, K, W, Y], w: [6, 0.6, 6, 0.6, 6], marks: [path('M0 0L12 10L0 20Z', R), star(4.6, 10, 2.4, Y), line('M3.4 10.4L5.8 8.8M3.4 8.8L5.8 10.4', K, 0.5)] }),
  Simbabwe: I('Simbabwe', 'ZIM', { kind: 'h', c: [G, Y, R, K, R, Y, G], marks: [{ t: 'path', d: 'M0 0L11 10L0 20Z', fill: W, stroke: K, sw: 0.6 }, star(3.6, 10, 2.2, R), path('M3 7.8L4.6 8.6V12H3Z', Y)] }),
  Malawi: I('Malawi', 'MWI', { kind: 'h', c: [K, R, G], marks: [star(15, 6.8, 4, R, { n: 31, inner: 0.7 }), rect(9, 6.8, 12, 0.1, K)] }),
  Tansania: I('Tansania', 'TAN', { kind: 'plain', bg: G, marks: [path('M30 0V20H0Z', '#3fa0d8'), diag(Y, 8.6), diag(K, 5.6)] }),
  Kenia: I('Kenia', 'KEN', { kind: 'h', c: [K, W, R, W, G], w: [6, 1, 6, 1, 6], marks: [path('M15 4.6Q18 10 15 15.4Q12 10 15 4.6Z', R), line('M15 4.6Q18 10 15 15.4Q12 10 15 4.6Z', W, 0.5), rect(14.6, 7, 0.8, 6, W)] }),
  Uganda: I('Uganda', 'UGA', { kind: 'h', c: [K, Y, R, K, Y, R], marks: [circle(15, 10, 3.2, W), path('M14.2 8.4L15.6 8L16.2 9.6L15.2 12L14.4 11.2Z', '#7a7f86')] }),
  // Ab 1996 mit blauer Scheibe und Pentagramm; vorher schlichte Trikolore
  'Äthiopien': I('Äthiopien', 'ETH', { kind: 'h', c: [G, Y, R], marks: [circle(15, 10, 4, '#2d5fb0'), star(15, 10.2, 2.6, 'none', { pentagram: true, stroke: Y, sw: 0.5 })] }, [{ until: '1996-10-31', flag: { kind: 'h', c: [G, Y, R] } }]),
  Sudan: I('Sudan', 'SUD', { kind: 'h', c: [R, W, K], marks: [path('M0 0L10 10L0 20Z', G)] }),
  'Südsudan': I('Südsudan', 'SSD', { kind: 'h', c: [K, W, R, W, G], w: [6, 1, 6, 1, 6], marks: [path('M0 0L13 10L0 20Z', '#2d5fb0'), star(4.4, 10, 2.2, Y)] }),
  Eritrea: I('Eritrea', 'ERI', { kind: 'h', c: [G, '#3fa0d8'], marks: [path('M0 0L30 10L0 20Z', R), { t: 'circle', x: 7, y: 10, r: 2.8, stroke: Y, sw: 0.6 }, line('M7 7.6V12.4', Y, 0.5)] }),
  Dschibuti: I('Dschibuti', 'DJI', { kind: 'h', c: ['#6ab2e0', G], marks: [path('M0 0L15 10L0 20Z', W), star(5, 10, 1.8, R)] }),
  Somalia: I('Somalia', 'SOM', { kind: 'plain', bg: '#4a8fd8', marks: [star(15, 10.4, 4.4, W)] }),
  // Ruanda ab 25.10.2001 Blau-Gelb-Grün mit Sonne; vorher Rot-Gelb-Grün mit „R“
  Ruanda: I('Ruanda', 'RWA', { kind: 'h', c: ['#3fa0d8', '#3fa0d8', Y, G], marks: [star(24.6, 5, 2.6, Y, { n: 24, inner: 0.6 }), circle(24.6, 5, 1.2, '#3fa0d8')] }, [{ until: '2001-10-25', flag: { kind: 'v', c: [R, Y, G], marks: [line('M13.6 13.4V6.6H15.6Q17 6.6 17 8.4Q17 10 15.6 10H13.6M15.4 10L17 13.4', K, 0.8)] } }]),
  Burundi: I('Burundi', 'BDI', { kind: 'saltire', bg: R, cross: W, marks: [path('M0 2.6L11 10L0 17.4Z', G), path('M30 2.6L19 10L30 17.4Z', G), circle(15, 10, 4.2, W), ...[[15, 8.2], [13.4, 11], [16.6, 11]].map(([x, y]) => star(x, y, 0.95, R, { n: 6, stroke: G, sw: 0.25 }))] }),
  Madagaskar: I('Madagaskar', 'MAD', { kind: 'h', c: [R, G], marks: [rect(0, 0, 10, 20, W)] }),
  Mauritius: I('Mauritius', 'MRI', { kind: 'h', c: [R, '#2c4f9e', Y, G] }),
  Seychellen: I('Seychellen', 'SEY', { kind: 'plain', bg: G, marks: [path('M0 20L0 0H10Z', '#2c4f9e'), path('M0 20L10 0H20Z', Y), path('M0 20L20 0H30V6.6Z', R), path('M0 20L30 6.6V13.4Z', W)] }),
  Komoren: I('Komoren', 'COM', { kind: 'h', c: [Y, W, R, '#2c4f9e'], marks: [path('M0 0L13 10L0 20Z', G), crescent(4.6, 10, 2.8, 5.6, 2.4, W), ...[7.6, 9.2, 10.8, 12.4].map((y) => star(5.6, y, 0.45, W))] }),
  Namibia: I('Namibia', 'NAM', { kind: 'plain', bg: G, marks: [path('M0 0H30L0 20Z', '#2c4f9e'), line('M-2 22L32 -2', W, 6), line('M-2 22L32 -2', R, 4.4), star(5.6, 5, 2.4, Y, { n: 12, inner: 0.6 })] }),
  Botswana: I('Botswana', 'BOT', { kind: 'h', c: ['#7fb8e0', W, K, W, '#7fb8e0'], w: [9, 1, 4, 1, 9] }),
  // Ab 4.10.2006 Blau-Weiß-Grün mit Basotho-Hut; vorher Weiß/Blau/Grün schräg mit Schild
  Lesotho: I('Lesotho', 'LES', { kind: 'h', c: ['#2c4f9e', W, G], w: [3, 4, 3], marks: [path('M12.6 12.6Q15 6.8 17.4 12.6Z', K), rect(14.6, 7, 0.8, 1, K)] }, [{ until: '2006-10-04', flag: { kind: 'plain', bg: W, marks: [path('M30 0V20H0Z', G), path('M30 7.4V20H18Z', '#2c4f9e'), path('M5 6.6Q7 3.8 9 6.6V8Q7 10.6 5 8Z', BROWN)] } }]),
  Eswatini: I('Eswatini', 'SWZ', { kind: 'h', c: ['#3a5fb0', Y, '#b8323a', Y, '#3a5fb0'], w: [3, 1, 6, 1, 3], marks: [path('M8.6 10Q15 5.6 21.4 10Q15 14.4 8.6 10Z', W), path('M15 6.6Q21.4 10 15 13.4Z', K)] }),
  // Libyen: bis 1977 Rot-Weiß-Schwarz, 1977–2011 einfarbig Grün, ab 2011 Rot-Schwarz-Grün mit Halbmond
  Libyen: I('Libyen', 'LBY', { kind: 'h', c: [R, K, K, G], marks: [crescent(14, 10, 2.6, 14.8, 2.1, W), star(16.6, 10, 1, W, { rot: -90 })] },
    [{ until: '1977-11-19', flag: { kind: 'h', c: [R, W, K], marks: [path('M13.8 8.4L15 9.4L16.2 8.4L15.8 11.4H14.2Z', GOLD)] } }, { until: '2011-08-03', flag: { kind: 'plain', bg: '#3a9a46' } }]),

  // ---- Asien ----------------------------------------------------------------
  // Irak: drei grüne Sterne (bis 2008, ab 1991 mit Schriftzug), danach nur Schriftzug
  Irak: I('Irak', 'IRQ', { kind: 'h', c: [R, W, K], marks: [line('M10.4 10.6q1 -1.2 2 0t2 0t2 0t2 0t2 0', G, 0.7), line('M10.4 11.6H19.6', G, 0.4)] },
    [{ until: '2008-01-22', flag: { kind: 'h', c: [R, W, K], marks: [star(10, 10, 1.4, G), star(15, 10, 1.4, G), star(20, 10, 1.4, G)] } }]),
  Kuwait: I('Kuwait', 'KUW', { kind: 'h', c: [G, W, R], marks: [path('M0 0L7.5 6.67V13.33L0 20Z', K)] }),
  Bahrain: I('Bahrain', 'BHR', { kind: 'plain', bg: '#b8283a', marks: [path(`M0 0H8${[0, 1, 2, 3, 4].map((i) => `L11.2 ${(i * 4 + 2).toFixed(1)}L8 ${(i * 4 + 4).toFixed(1)}`).join('')}H0Z`, W)] }),
  Oman: I('Oman', 'OMA', { kind: 'h', c: [W, R, G], marks: [rect(0, 0, 8, 20, R), line('M2.4 2.4L5.6 5.6M5.6 2.4L2.4 5.6', W, 0.6)] }),
  // Jemen ab 22.5.1990 (Nord- und Südjemen vereinigt)
  Jemen: I('Jemen', 'YEM', { kind: 'h', c: [R, W, K] }),
  Nordjemen: I('Nordjemen', 'YAR', { kind: 'h', c: [R, W, K], marks: [star(15, 10, 1.9, G)] }),
  'Südjemen': I('Südjemen', 'YMD', { kind: 'h', c: [R, W, K], marks: [path('M0 0L10 10L0 20Z', '#3fa0d8'), star(3.6, 10, 1.7, R)] }),
  Jordanien: I('Jordanien', 'JOR', { kind: 'h', c: [K, W, G], marks: [path('M0 0L15 10L0 20Z', R), star(5, 10, 1.4, W, { n: 7 })] }),
  Syrien: I('Syrien', 'SYR', { kind: 'h', c: [R, W, K], marks: [star(11.6, 10, 1.6, G), star(18.4, 10, 1.6, G)] }),
  Libanon: I('Libanon', 'LIB', { kind: 'h', c: [R, W, R], w: [1, 2, 1], marks: [path('M15 6L18.6 12.4H11.4Z', G), path('M15 8L17.6 13.4H12.4Z', G), rect(14.6, 13, 0.8, 1.2, BROWN)] }),
  'Palästina': I('Palästina', 'PLE', { kind: 'h', c: [K, W, G], marks: [path('M0 0L11 10L0 20Z', R)] }),
  Indien: I('Indien', 'IND', { kind: 'h', c: ['#e8913a', W, '#2f8a4e'], marks: [{ t: 'circle', x: 15, y: 10, r: 2.4, stroke: NAVY, sw: 0.5 }, circle(15, 10, 0.5, NAVY)] }),
  Pakistan: I('Pakistan', 'PAK', { kind: 'plain', bg: '#1f6a3a', marks: [rect(0, 0, 7.5, 20, W), crescent(18.4, 10, 5, 20, 4.2, W), star(21.6, 8, 1.4, W, { rot: -60 })] }),
  Bangladesch: I('Bangladesch', 'BAN', { kind: 'plain', bg: '#1f6a3a', marks: [circle(13.5, 10, 5, R)] }),
  'Sri Lanka': I('Sri Lanka', 'SRI', { kind: 'plain', bg: Y, marks: [rect(1, 1, 3.6, 18, G), rect(4.6, 1, 3.6, 18, ORANGE), rect(9.2, 1, 19.8, 18, MAROON), path('M14.2 13.6L16.6 7L19.8 8L22.4 13.6Z', Y)] }),
  // Doppelwimpel (vereinfacht in das 3:2-Feld gesetzt)
  Nepal: I('Nepal', 'NEP', { kind: 'plain', bg: W, marks: [{ t: 'path', d: 'M7 1L21 10H11L21 19H7Z', fill: CRIMSON, stroke: NAVY, sw: 0.8 }, circle(10.6, 7, 1, W), star(10.6, 14.4, 1.4, W, { n: 12, inner: 0.6 })] }),
  Bhutan: I('Bhutan', 'BHU', { kind: 'plain', bg: Y, marks: [path('M30 0V20H0Z', ORANGE), path('M9 13Q12 8 15 11Q18 14 21 8Q18 15 15 13Q12 11 9 13Z', W)] }),
  Malediven: I('Malediven', 'MDV', { kind: 'plain', bg: R, marks: [rect(5, 5, 20, 10, '#1f6a3a'), crescent(15, 10, 3.6, 16.4, 3, W)] }),
  Afghanistan: I('Afghanistan', 'AFG', { kind: 'v', c: [K, R, G], marks: [{ t: 'circle', x: 15, y: 10, r: 3, stroke: W, sw: 0.5 }, rect(13.8, 8.6, 2.4, 2.2, W)] }),
  Nordkorea: I('Nordkorea', 'PRK', { kind: 'h', c: ['#2c4f9e', W, R, W, '#2c4f9e'], w: [6, 1, 16, 1, 6], marks: [circle(10, 10, 3.4, W), star(10, 10.2, 3, R)] }),
  // Hongkong ab 1.7.1997 Rot mit Bauhinia-Blüte; vorher britische Dienstflagge
  Hongkong: I('Hongkong', 'HKG', { kind: 'plain', bg: R, marks: [0, 1, 2, 3, 4].map((k) => ({ t: 'path', d: 'M15 10Q13.6 7.4 15 5.4Q16.6 7.6 15 10Z', fill: W, rot: k * 72 } as FlagMark)) },
    [{ until: '1997-07-01', flag: ensign(crestAt(W, W, circle(22.5, 9, 1.6, '#3fa0d8'))) }]),
  Macau: I('Macau', 'MAC', { kind: 'plain', bg: '#1f8a5e', marks: [path('M11 11Q15 6 19 11Q15 9.6 11 11Z', W), line('M10.6 13H19.4M11.6 14.2H18.4', W, 0.5), star(15, 4.4, 1.1, Y), ...[[11.6, 5.6], [13.2, 4.8], [16.8, 4.8], [18.4, 5.6]].map(([x, y]) => star(x, y, 0.6, Y))] }),
  // Auftritt unter der Olympia-Flagge (Blüte mit Sonne)
  'Chinesisch Taipeh': I('Chinesisch Taipeh', 'TPE', { kind: 'plain', bg: W, marks: [star(15, 8.6, 4.6, R, { n: 5, inner: 0.7 }), circle(15, 8.6, 2.4, B), star(15, 8.6, 1.6, W, { n: 12, inner: 0.6 }), ...[11.4, 13.2, 15, 16.8, 18.6].map((x) => ({ t: 'circle', x, y: 15.2, r: 0.8, stroke: B, sw: 0.25 } as FlagMark))] }),
  Mongolei: I('Mongolei', 'MNG', { kind: 'v', c: ['#b8283a', '#2c5fb0', '#b8283a'], marks: [circle(5, 5.4, 1, Y), rect(4.2, 7.2, 1.6, 5.6, Y), rect(3.4, 7.2, 0.4, 5.6, Y), rect(6.2, 7.2, 0.4, 5.6, Y)] }),
  Thailand: I('Thailand', 'THA', { kind: 'h', c: [R, W, NAVY, W, R], w: [1, 1, 2, 1, 1] }),
  Malaysia: I('Malaysia', 'MAS', { kind: 'h', c: [R, W, R, W, R, W, R, W, R, W, R, W, R, W], canton: { bg: NAVY, w: 0.5, rows: 8 }, marks: [crescent(5.6, 5.7, 3.6, 6.6, 3, Y), star(10.4, 5.7, 2, Y, { n: 14, inner: 0.5 })] }),
  Singapur: I('Singapur', 'SIN', { kind: 'h', c: [R, W], marks: [crescent(5.6, 5, 3.2, 6.8, 2.9, W), ...[[9.4, 3.2], [8, 4.6], [10.8, 4.6], [8.6, 6.4], [10.2, 6.4]].map(([x, y]) => star(x, y, 0.6, W))] }),
  Indonesien: I('Indonesien', 'IDN', { kind: 'h', c: ['#d43c3c', '#f2f2f0'] }),
  Philippinen: I('Philippinen', 'PHI', { kind: 'h', c: ['#2c4fa8', R], marks: [path('M0 0L17 10L0 20Z', W), star(5.2, 10, 2.4, Y, { n: 8, inner: 0.45 }), star(1.8, 2.8, 0.6, Y), star(1.8, 17.2, 0.6, Y), star(13.2, 10, 0.6, Y)] }),
  Vietnam: I('Vietnam', 'VIE', { kind: 'plain', bg: '#d33a2e', marks: [star(15, 10.4, 5, Y)] }),
  Laos: I('Laos', 'LAO', { kind: 'h', c: [R, '#2c3f90', R], w: [1, 2, 1], marks: [circle(15, 10, 3, W)] }),
  Kambodscha: I('Kambodscha', 'CAM', { kind: 'h', c: [NAVY, R, NAVY], w: [1, 2, 1], marks: [path('M10.6 13H19.4V12L18.6 11.4V9.8L17.6 9.2V8.4L16.6 7.8L15.6 5.6H14.4L13.4 7.8L12.4 8.4V9.2L11.4 9.8V11.4L10.6 12Z', W)] }),
  // Myanmar ab 21.10.2010 Gelb-Grün-Rot mit weißem Stern; vorher Rot mit blauem Feld
  Myanmar: I('Myanmar', 'MYA', { kind: 'h', c: [Y, G, R], marks: [star(15, 10.6, 5.6, W)] }, [{ until: '2010-10-21', flag: { kind: 'h', c: [R, R], canton: { bg: '#2c3f90', w: 0.5, rows: 1 }, marks: [{ t: 'circle', x: 7.5, y: 5, r: 2.6, stroke: W, sw: 0.7 }, star(7.5, 5, 1.2, W, { n: 14 })] } }]),
  Brunei: I('Brunei', 'BRU', { kind: 'plain', bg: Y, marks: [line('M-1 3.4L31 14.2', W, 4.2), line('M-1 7.4L31 18.2', K, 4.2), path('M12.8 13Q15 15 17.2 13L16.4 9.4H13.6Z', R), rect(14.6, 6.6, 0.8, 3, R)] }),
  Osttimor: I('Osttimor', 'TLS', { kind: 'plain', bg: '#d33a2e', marks: [path('M0 0L15 10L0 20Z', Y), path('M0 0L10 10L0 20Z', K), star(3.6, 10, 1.9, W, { rot: -20 })] }),
  Guam: I('Guam', 'GUM', { kind: 'plain', bg: R, marks: [rect(1, 1, 28, 18, '#1f3f8a'), path('M15 5.2Q18.4 10 15 14.8Q11.6 10 15 5.2Z', '#6ab2e0'), rect(12.6, 11.2, 4.8, 1.4, '#c9b48a')] }),
  Usbekistan: I('Usbekistan', 'UZB', { kind: 'h', c: ['#2f8fc8', R, W, R, G], w: [6, 0.4, 6, 0.4, 6], marks: [crescent(4.2, 3.2, 2.2, 4.9, 1.8, W), ...[[8.6, 1.8], [10.2, 1.8], [11.8, 1.8], [8.6, 3.2], [10.2, 3.2], [11.8, 3.2], [10.2, 4.6], [11.8, 4.6]].map(([x, y]) => star(x, y, 0.45, W))] }),
  Tadschikistan: I('Tadschikistan', 'TJK', { kind: 'h', c: [R, W, G], w: [2, 3, 2], marks: [path('M12.8 11L13.2 9L14.2 9.8L15 8.6L15.8 9.8L16.8 9L17.2 11Z', Y), ...[0, 1, 2, 3, 4, 5, 6].map((k) => star(15 + Math.cos(Math.PI * (1 - k / 6)) * 3.2, 8.6 - Math.sin(Math.PI * k / 6) * 1.6, 0.45, Y))] }),
  Turkmenistan: I('Turkmenistan', 'TKM', { kind: 'plain', bg: '#2a8a4a', marks: [rect(3, 0, 5, 20, '#b8283a'), ...[3, 7, 11, 15].map((y) => circle(5.5, y + 1, 1.2, ORANGE)), crescent(12, 4.4, 2.4, 13, 2.1, W), ...[[14.6, 2.6], [15.4, 4], [14.6, 5.4], [16.4, 3], [16.4, 5]].map(([x, y]) => star(x, y, 0.45, W))] }),
  Kirgistan: I('Kirgistan', 'KGZ', { kind: 'plain', bg: '#d33a2e', marks: [star(15, 10, 5.4, Y, { n: 40, inner: 0.65 }), circle(15, 10, 3, Y), { t: 'circle', x: 15, y: 10, r: 2.6, stroke: R, sw: 0.4 }, line('M12.6 10H17.4M13.2 8.6Q15 9.6 16.8 8.6M13.2 11.4Q15 10.4 16.8 11.4', R, 0.35)] }),

  // ---- Ozeanien -------------------------------------------------------------
  Fidschi: I('Fidschi', 'FIJ', { kind: 'plain', bg: '#6ab2e0', marks: [...unionJack(0, 0, 15, 10), { t: 'path', d: shield(19.5, 6, 6, 8), fill: W, stroke: W, sw: 0.3 }, rect(19.5, 6, 6, 2.2, R), rect(22.1, 8.2, 0.8, 5.6, R), rect(19.5, 10.6, 6, 0.8, R)] }),
  Tahiti: I('Tahiti', 'TAH', { kind: 'h', c: [R, W, R], w: [1, 2, 1], marks: [circle(15, 9.6, 2.4, Y), path('M12 11.8Q15 13.6 18 11.8L17.2 13H12.8Z', R), line('M12.4 12.6H17.6', '#3a6fc0', 0.5)] }),
  Neukaledonien: I('Neukaledonien', 'NCL', { kind: 'h', c: ['#2c4fa8', R, G], marks: [circle(11, 10, 5, Y), { t: 'circle', x: 11, y: 10, r: 5, stroke: K, sw: 0.4 }, rect(10.6, 5.6, 0.8, 8.8, K), path('M9.4 8.6H12.6L11 6.2Z', K)] }),
  'Papua-Neuguinea': I('Papua-Neuguinea', 'PNG', { kind: 'plain', bg: K, marks: [path('M0 0H30V20Z', R), path('M19 4.6Q22.6 3 25.2 5.6Q23 5.6 22 7.6L19.6 6.6Z', Y), ...[[6.4, 10.4], [9, 12.4], [6.4, 16], [4, 13]].map(([x, y]) => star(x, y, 0.95, W)), star(7.6, 14, 0.5, W)] }),
  Salomonen: I('Salomonen', 'SOL', { kind: 'plain', bg: '#1f6ab0', marks: [path('M30 0V20H0Z', G), line('M-1 21L31 -1', Y, 1.6), ...[[3, 2.6], [8, 2.6], [5.5, 4.6], [3, 6.6], [8, 6.6]].map(([x, y]) => star(x, y, 0.95, W))] }),
  Vanuatu: I('Vanuatu', 'VAN', { kind: 'h', c: [R, G], marks: [line('M0 0L15 10L0 20M15 10H30', K, 3.6), line('M0 0L15 10L0 20M15 10H30', Y, 1.4), path('M0 1.6L12.6 10L0 18.4Z', K), { t: 'circle', x: 4.6, y: 10, r: 2, stroke: Y, sw: 0.6 }] }),
  Samoa: I('Samoa', 'SAM', { kind: 'plain', bg: '#c8323c', marks: [rect(0, 0, 15, 10, '#1f3f8a'), ...[[7.5, 2], [5, 5], [10, 4.4], [7.5, 8], [8.6, 6.2]].map(([x, y], i) => star(x, y, i === 4 ? 0.5 : 1, W))] }),
  Tonga: I('Tonga', 'TGA', { kind: 'plain', bg: '#c42f38', marks: [rect(0, 0, 12, 10, W), rect(5.2, 1.6, 1.6, 6.8, '#c42f38'), rect(2.6, 4.2, 6.8, 1.6, '#c42f38')] }),
  'Amerikanisch-Samoa': I('Amerikanisch-Samoa', 'ASA', { kind: 'plain', bg: NAVY, marks: [path('M30 0V20L0 10Z', R), path('M30 1.4V18.6L4 10Z', W), path('M14 9.4L22 7.6L24 9.2L22 11.2L15.6 10.8Z', BROWN)] }),
  Cookinseln: I('Cookinseln', 'COK', { kind: 'plain', bg: NAVY, marks: [...unionJack(0, 0, 15, 10), ...Array.from({ length: 15 }, (_, k) => star(22.5 + Math.cos(k / 15 * 2 * Math.PI) * 4.4, 10 + Math.sin(k / 15 * 2 * Math.PI) * 4.4, 0.55, W))] }),
};
