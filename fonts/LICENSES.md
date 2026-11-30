# Schriften im Spiel

Alle Schriften stehen unter der **SIL Open Font License 1.1** (OFL). Sie dürfen mit dem Spiel – auch einem
verkauften Spiel, etwa auf Steam – ausgeliefert werden, solange der Lizenztext beiliegt und die Schriftdateien
nicht allein verkauft werden. Nur UnifrakturMaguntia hat einen „Reserved Font Name“: die Datei wird unverändert
(so wie von Google Fonts/Fontsource) ausgeliefert, nie verändert unter diesem Namen.

Quelle der Dateien: Fontsource-Pakete der npm-Registry (identisch mit Google Fonts), übernommen mit
`node scripts/fonts-vendor.mjs`. Nur die Zeichensätze Latin und Latin-Ext (unicode-range).

| Schrift | Verwendung | Schnitte | Paket | Lizenztext |
|---|---|---|---|---|
| Antonio | Titel, Menüs, Knöpfe, große Kennzahlen (`--font-display`) | 500, 600, 700 | `@fontsource/antonio@5.3.0` | [LICENSE-antonio.txt](LICENSE-antonio.txt) |
| Archivo | Text, Tabellen, Zahlen (`--font-ui`) | 400, 500, 600, 700, 800 | `@fontsource/archivo@5.3.0` | [LICENSE-archivo.txt](LICENSE-archivo.txt) |
| Roboto Serif | Zeitung/Presse (`--np-serif`) | full, full-italic | `@fontsource-variable/roboto-serif@5.3.0` | [LICENSE-roboto-serif.txt](LICENSE-roboto-serif.txt) |
| UnifrakturMaguntia | Zeitungskopf der Presse (`--np-mast`) | 400 | `@fontsource/unifrakturmaguntia@5.3.0` | [LICENSE-unifrakturmaguntia.txt](LICENSE-unifrakturmaguntia.txt) |
| Libre Caslon Text | Text und Schlagzeilen der Presse (`--np-text`) | 400, 400-italic, 700 | `@fontsource/libre-caslon-text@5.3.0` | [LICENSE-libre-caslon-text.txt](LICENSE-libre-caslon-text.txt) |

- Antonio: Copyright 2013 The Antonio Project Authors (https://github.com/googlefonts/antonioFont)
- Archivo: Copyright 2020 The Archivo Project Authors (https://github.com/Omnibus-Type/Archivo) Archivo-Italic[wdth,wght].ttf: Copyright 2020 The Archivo Project Authors (https://github.com/Omnibus-Type/Archivo)
- Roboto Serif: Copyright 2020 The Roboto Serif Project Authors (https://github.com/googlefonts/RobotoSerif) RobotoSerif-Italic[GRAD,opsz,wdth,wght].ttf: Copyright 2020 The Roboto Serif Project Authors (https://github.com/googlefonts/RobotoSerif)
- UnifrakturMaguntia: Copyright (c) 2010 j. 'mach' wust (j.mach.wust@gmail.com) with Reserved Font Name UnifrakturMaguntia. Copyright (c) 2009 Peter Wiegel (wiegel@peter-wiegel.de). This Font Software is licensed under the SIL Open Font License, Version 1.1.
- Libre Caslon Text: Copyright 2012 The Libre Caslon Text Project Authors (https://github.com/impallari/Libre-Caslon-Text) LibreCaslonText-Italic.ttf: Copyright 2012 The Libre Caslon Text Project Authors (https://github.com/impallari/Libre-Caslon-Text) LibreCaslonText-Bold.ttf: Copyright 2012 The Libre Caslon Text Project Authors (https://github.com/impallari/Libre-Caslon-Text)
