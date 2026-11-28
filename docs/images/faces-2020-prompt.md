# Spielergesichter Epoche 2020 – Prompt und Paketplan

Epoche 2020 = Spieler, die in den 2020ern etwa 25 sind (Jahrgänge 1995–2004). 300 Bilder in 30 Paketen à 10.

## Verteilung (passend zum Spiel)

Gemessen am 28.11.2026 im Spiel an allen Spielern der Jahrgänge 1995–2004 (Vorlage „Test 50 Jahre“, Stand 2025, 17 584 Spieler aller Ligen und des Weltpools). Gegenprobe „Test 60 Jahre“ (2035, 5 232 Spieler): gleiche Reihenfolge, Westafrika dort 17,8 %. Kleine Gruppen haben mindestens 10 Bilder.

| Gruppe | Anteil im Spiel | Bilder | Pakete | Nummern |
|---|---|---|---|---|
| mitteleuropa | 22,6 % | 70 | 01–07 | 001–070 |
| osteuropa | 16,5 % | 50 | 08–12 | 071–120 |
| westafrika | 16,0 % | 50 | 13–17 | 121–170 |
| suedeuropa | 14,2 % | 40 | 18–21 | 171–210 |
| balkan | 10,2 % | 30 | 22–24 | 211–240 |
| nordeuropa | 8,5 % | 20 | 25–26 | 241–260 |
| tuerkei | 4,0 % | 10 | 27 | 261–270 |
| nordafrika | 3,0 % | 10 | 28 | 271–280 |
| lateinamerika | 3,3 % | 10 | 29 | 281–290 |
| ostasien | 1,6 % | 10 | 30 | 291–300 |

Gegenüber den 2010ern: Westafrika +4 Punkte (von 11,6 auf 16,0 %), Mitteleuropa und Osteuropa etwa gleich, Balkan −2, Nordeuropa −2, Nordafrika, Lateinamerika und Ostasien leicht höher.

**Gemischte Herkunft:** Einordnen nach dem Aussehen, nicht nach dem Pass. Die Herkunft darf als Zusatz im Dateinamen stehen.

**Westafrika-Pakete 13–17:** etwa drei Fünftel europäische Spieler mit afrikanischen oder karibischen Wurzeln (französisch, englisch, niederländisch, belgisch, portugiesisch, deutsch, schweizerisch, italienisch, spanisch, skandinavisch), zwei Fünftel Spieler aus Nigeria, Ghana, Kamerun, der Elfenbeinküste, dem Senegal, Mali, Guinea und dem Kongo. Hauttöne bewusst von hellbraun bis sehr dunkel streuen.

## Dateien

- Name: `2020_<nr>_<gruppe>[_<herkunft>].png`, z. B. `2020_133_westafrika_franzoesisch-senegalesisch.png`.
- Format: PNG mit transparentem Hintergrund, 1024 × 1200 px.
- Nur Kopf und Hals, ohne Trikot und ohne Schultern; unterhalb des Halses durchsichtig.
- Je Paket eine ZIP-Datei `faces_2020_batch_<NN>_<gruppe>.zip` mit genau 10 Bildern; gern mehrere Pakete in einer ZIP bis etwa 300 MB.

## Prompt (für jedes Paket; nur den Block „PAKET“ anpassen)

```
Create 10 separate photorealistic portrait images of fictional professional male football players from the 2020s (born 1995–2004, age about 25). They must NOT resemble any real person. Output 10 single images, never a grid or collage.

TECHNICAL (identical for all 10):
- One person per image, 1024 x 1200 px, PNG with fully transparent background (no backdrop, no shadow, no white).
- ONLY the head and the neck – NO shirt, NO collar, NO clothing, NO shoulders. The neck ends in a soft, slightly curved cut just below the Adam's apple, like a cut-out portrait sticker; everything below the cut is transparent.
- Framing: top of the hair about 50 px below the top edge, bottom of the neck cut at about 89 % of the image height (about 1070 px), head centred, the head (incl. hair) about 75–80 % of the image width. Leave transparent space left and right of the head – do NOT fill the frame.
- Frontal to slightly angled (max 15°), eyes looking into the camera.
- Soft, even studio light from the front, no hard shadows, no coloured light.
- Natural skin texture with pores, typical 2020s media-day look (very sharp, high detail, natural slightly warm colours).
- Fit professional athletes: lean faces, no excess weight, no visible illness.
- No jewellery except at most small earring studs, no headbands, no hats, no glasses, no text, no watermark, no logos.

PAKET:
- Package number: <PAKET-NR>
- Group: <GRUPPE> – <HERKUNFT-LISTE>
- Skin tone and hair colour: <HAUTTON / HAAR>
- Numbers: <NR-VON> to <NR-BIS>, file names 2020_<nr>_<gruppe>_<herkunft>.png

VARIATION (very important – every face must look like a different person):
- For image k (k = 1…10) in package P, take from EVERY list below the entry with number ((P × 10 + k) × S) mod 50 + 1, where S is the list's step: Hairstyle 7, Facial hair 11, Face shape 13, Nose 17, Eyes 19, Eyebrows 23, Mouth and chin 29, Ears 31, Skin and details 37, Expression 41.
- If the picked hairstyle does not fit the hair type (marked afro-textured or straight/wavy), take the next entry down the list that fits. Same for facial hair that does not fit the age or hair colour.
- Within a package no two images may share the same hairstyle, facial hair or face shape.
- Vary skin tone, hair colour and eye colour inside the range given in PAKET – never make all 10 look alike.
```

Unter den Prompt die Merkmal-Listen hängen (in ChatGPT reicht es, die Listen einmal mitzuschicken und für jedes weitere Paket nur „PAKET“ zu ändern). Die Schritte S sorgen dafür, dass sich die Kombinationen über alle 30 Pakete nicht wiederholen.

### Frisur (2020er)
1. Low Taper Fade, oben kurze Textur nach vorn
2. Mid Fade mit Crop-Pony, Textur gesprüht („French Crop“)
3. High Fade mit flachem Crew Cut
4. Burst Fade um das Ohr, oben lockig
5. Drop Fade, oben mittellang nach hinten (straight/wavy)
6. Modern Mullet, Seiten kurz, Nacken länger (straight/wavy)
7. Mullet mit Locken im Nacken
8. Curtains / Mittelscheitel, Strähnen bis zu den Augenbrauen (straight/wavy)
9. Broccoli Cut: dichte Locken oben, Seiten Skin Fade
10. Messy Fringe, Pony locker in die Stirn
11. Textured Quiff, matt, nicht glänzend
12. Buzzcut 6 mm mit sauberer Kontur
13. Buzzcut blondiert („Bleached Buzz“)
14. Buzzcut mit eingefärbtem Muster (dezent, eine Farbe)
15. ganz kahl rasiert, matt
16. Kurzhaar platinblond blondiert, dunkler Ansatz sichtbar
17. Silbergrau gefärbt, kurz
18. Kurze Twists, Seiten Taper (afro-textured)
19. Sponge Twists mittellang (afro-textured)
20. Freeform-Dreadlocks bis zum Kinn (afro-textured)
21. Starter Locs kurz, Seiten Fade (afro-textured)
22. Dreadlocks hochgebunden, Spitzen blondiert (afro-textured)
23. Cornrows gerade nach hinten (afro-textured)
24. Cornrows in Zickzack-Muster (afro-textured)
25. Box Braids schulterlang, zurückgebunden (afro-textured)
26. Afro rund, mittellang (afro-textured)
27. Afro kurz mit Taper und scharfer Kontur (afro-textured)
28. Waves 360 mit sehr kurzem Schnitt (afro-textured)
29. Fade mit eingeschnittener Linie über dem Ohr
30. Undercut mit langem Deckhaar zum Knoten gebunden (straight/wavy)
31. Man Bun locker, Seiten nicht rasiert (straight/wavy)
32. schulterlang offen, gewellt (straight/wavy)
33. halblang, hinter die Ohren, leicht feucht gestylt (straight/wavy)
34. Middle Part kurz, 90er-Comeback (straight/wavy)
35. Edgar Cut: gerader Pony, Seiten Skin Fade
36. Caesar Cut kurz, gerader kurzer Pony
37. Ivy League mit Seitenscheitel, matt
38. Slick Back kurz, natürlich, kaum Glanz (straight/wavy)
39. Wolf Cut: Stufen, Volumen oben, längerer Nacken (straight/wavy)
40. Locken mittellang, natürlich, Seiten etwas kürzer
41. Locken kurz, eng am Kopf, ungestylt
42. Taper mit natürlichen Locken oben, blondierte Spitzen
43. Kurzhaar mit Wirbel und hoher Stirn
44. Geheimratsecken, kurz und ordentlich geschoren
45. Pompadour flach, matt, Seiten Taper
46. Faux-Hawk kurz mit Textur
47. Spiky Textur kurz, leicht nach oben
48. kurzer Seitenscheitel mit rasierter Scheitellinie
49. Kurzhaar mit gefärbter Strähne vorn (dezent)
50. Kurzhaar natürlich, frisch vom Friseur, ohne Styling

### Bart
1. glatt rasiert
2. Drei-Tage-Bart, gleichmäßig
3. kurzer Vollbart mit scharfer Wangenlinie
4. Vollbart mittellang, gepflegt
5. Vollbart mit Skin Fade an den Koteletten
6. kurzer Bart nur am Kinn und unter der Lippe
7. Schnurrbart schmal, Rest glatt („Pornstache“-Comeback, dezent)
8. Schnurrbart mit kurzem Kinnbart
9. Linienbart entlang der Kieferkante
10. Bartschatten, morgens rasiert
11. Stoppeln wenige Tage, ungleichmäßig
12. Jugendbart, lückenhaft an den Wangen
13. Wangenflaum, kaum Bartwuchs
14. Goatee kurz
15. Goatee mit dünnem Schnurrbart, verbunden
16. Ankerbart kurz
17. kurzer Bart mit rasierter Linie (Design im Bart)
18. dichter Kinnbart, Wangen Drei-Tage
19. Van-Dyke kurz
20. Vollbart breit, kastig geschnitten
21. Vollbart kurz mit hellerer Kinnpartie
22. Vollbart rötlich (bei passender Haarfarbe)
23. Vollbart blond (bei passender Haarfarbe)
24. Drei-Tage-Bart mit sauber rasiertem Hals
25. Drei-Tage-Bart nur an Kinn und Oberlippe dichter
26. Koteletten bis zum Kieferwinkel, Rest rasiert
27. Bart nur am Kinn, Wangen glatt
28. Ringbart (Circle Beard) dicht
29. Ringbart dünn
30. schmaler Kinnstreifen unter der Lippe
31. kurzer Bart mit Fade zur Wange
32. Bart mit scharf gezogener Linie am Hals
33. Schnurrbart dicht mit Bartstoppeln
34. glatt rasiert, kleine Narbe an der Oberlippe
35. glatt rasiert, leichte Rasurrötung am Hals
36. kurzer Vollbart, sehr dicht und dunkel
37. Vollbart mittellang, leicht ungestutzt
38. Spitzbart kurz, Wangen rasiert
39. Henriquatre gepflegt
40. Bart nur entlang Kiefer und Kinn, Oberlippe frei
41. Oberlippe frei, kurzer Kinnbart breit
42. Bartstoppeln mit einzelnen kahlen Stellen
43. Kinnbart kurz, Schnurrbart getrennt
44. Vollbart kurz mit grauen Einzelhaaren (nur ab 28)
45. Drei-Tage-Bart sehr fein, hell
46. Koteletten kurz, Kinn Drei-Tage
47. Wangenbart verbunden mit Koteletten, Kinn rasiert
48. kurzer Bart mit Linie in der Augenbraue passend
49. Kinnbart spitz, gepflegt
50. glatt rasiert, Grübchen im Kinn

### Gesichtsform
1. oval
2. rund, jugendlich
3. eckig mit breitem Kiefer
4. lang und schmal
5. herzförmig
6. rautenförmig, hohe Wangenknochen
7. breit, kräftig
8. kantig, markantes Kinn
9. schmal mit spitzem Kinn
10. weiche Züge, leicht volle Wangen
11. hager, eingefallene Wangen
12. breite Stirn, schmales Kinn
13. kurzes Gesicht, breiter Mund
14. lang mit kräftigem Kinn
15. athletisch, definierte Kieferlinie
16. leicht asymmetrisch
17. hohe Stirn, schmale Wangen
18. niedrige Stirn, breite Wangen
19. dreieckig, breiter Kiefer
20. markante Jochbeine, schmaler Kiefer
21. eckig, flache Wangen
22. oval mit zurückweichendem Kinn
23. oval mit vorstehendem Kinn
24. kantig mit tiefliegender Augenpartie
25. breit mit flachem Profil
26. schmal mit großer Stirn
27. kompakt, kräftiger Nacken
28. starke Brauenwülste
29. Babyface, weiche Konturen
30. lang mit hohen Wangenknochen
31. quadratisch, stämmig
32. herzförmig mit Wangengrübchen
33. oval, sehr symmetrisch
34. rund mit spitzem Kinn
35. breiter Unterkiefer, schmale Stirn
36. schmal mit kantigem Kinn
37. hohe Wangen, schmale Schläfen
38. kurzes Kinn, breiter Hals
39. länglich mit weicher Kieferlinie
40. robust, große Gesichtszüge
41. fein, kleine Gesichtszüge
42. breites Gesicht, schmale Augenpartie
43. kantig mit kurzer Mittelpartie
44. lang mit kurzer Nasen-Mund-Partie
45. oval mit breiter Kieferkante
46. schmales Gesicht, breiter Hals (Ringer-Typ)
47. eckiges Kinn, runde Wangen
48. lange Mittelpartie, kleines Kinn
49. kräftige Kieferwinkel, schmale Wangen
50. ebenmäßig, unauffällig („Jedermann-Gesicht“)

### Nase
1. gerade, mittelgroß
2. schmal und lang
3. breit und flach
4. Hakennase
5. Stupsnase
6. Höckernase
7. gebrochen wirkend, leicht schief
8. breiter Nasenrücken
9. schmaler Rücken, breite Flügel
10. kurz und rund
11. lang mit hängender Spitze
12. römische Nase
13. kleine, feine Nase
14. kräftige, fleischige Nase
15. leicht nach oben gebogen
16. gerade mit breiter Spitze
17. markante Adlernase
18. platte Boxernase
19. schmal mit spitzer Spitze
20. weite Nasenlöcher
21. schmale Nasenlöcher
22. gerade, leicht zur Seite geneigt
23. tiefe Nasenwurzel
24. hohe Nasenwurzel
25. Knollennase, klein
26. kurze breite Nase
27. lange gerade Nase
28. sanft gewölbter Rücken
29. kantige Spitze
30. runde Spitze
31. kleiner Höcker in der Mitte
32. leicht gespaltene Spitze
33. breit mit kurzem Rücken
34. schmal und hoch
35. kleine Narbe auf dem Rücken
36. groß und gerade
37. klein und flach
38. leicht asymmetrische Flügel
39. griechisches Profil
40. schmal, leicht gebogen
41. breite Flügel, gerader Rücken
42. Spitze zeigt leicht nach unten
43. Spitze zeigt leicht nach oben
44. lang, schmal, mit Höcker
45. kompakt, mittelbreit
46. gerade mit tiefen Nasolabialfalten
47. flacher Rücken, breite Spitze
48. hoch und schmal mit feinen Flügeln
49. kräftig, gerade, breite Basis
50. fein geschnitten, kurze Spitze

### Augen
1. mandelförmig
2. rund
3. schmal
4. tiefliegend
5. leicht hervorstehend
6. weit auseinander
7. eng zusammen
8. Schlupflider
9. Außenwinkel leicht hängend
10. Außenwinkel leicht steigend
11. groß
12. klein
13. schwere Oberlider
14. leichte Augenringe
15. kleine Tränensäcke
16. Lachfältchen
17. stechend
18. müde nach dem Training
19. wach und offen
20. Monolid
21. tiefliegend unter kräftigen Brauenknochen
22. leicht asymmetrisch
23. hellblau
24. graublau
25. grün
26. haselnussbraun
27. hellbraun
28. dunkelbraun
29. fast schwarz
30. grau
31. bernsteinfarben
32. blau mit dunklem Rand
33. kurze Wimpern
34. lange, dichte Wimpern
35. entspannt, halb geschlossen
36. leicht zusammengekniffen
37. ernst und fokussiert
38. freundlich
39. rund mit hohem Lid
40. schmal und tief
41. leicht schräg gestellt
42. weit geöffnet
43. feine Fältchen in den Winkeln
44. dunkle Schatten darunter
45. helle Iris mit dunklem Ring
46. braun mit grünlichem Schimmer
47. eng stehend, intensiv
48. weit stehend, sanft
49. Iris leicht unterschiedlich gefärbt (subtil)
50. mandelförmig, leicht schläfrig

### Augenbrauen
1. gerade, dicht
2. gerade, dünn
3. gewölbt, mittel
4. stark gewölbt
5. buschig
6. sehr buschig, fast zusammengewachsen
7. hoch angesetzt
8. tief angesetzt
9. kurz
10. lang bis zur Schläfe
11. mit einem rasierten Schlitz (2020er)
12. mit zwei rasierten Schlitzen
13. mit drei kurzen Schlitzen am Ende
14. kantig, Knick in der Mitte
15. weich gebogen
16. hell, kaum sichtbar
17. dunkel, kontrastreich
18. rötlich
19. leicht asymmetrisch
20. innen hoch, außen flach
21. innen tief, außen hoch
22. mit Narbe durch die Braue
23. dicht innen, dünn außen
24. gleichmäßig breit
25. schräg nach unten
26. schräg nach oben
27. gepflegt, sauber konturiert
28. struppig, ungepflegt
29. weit auseinander
30. eng zusammen
31. kräftige Brauenknochen darunter
32. flach, waagerecht
33. außen leicht hängend
34. kurz und kräftig
35. fein, gebogen
36. dunkel, gerade, breit
37. blond, buschig
38. dunkelbraun, mittel
39. schwarz, dicht
40. leicht zusammengezogen
41. leicht angehoben
42. eine Braue minimal höher
43. Wirbel am Brauenanfang
44. licht mit kleinen Lücken
45. dick, Mitte gezupft
46. natürlich geschwungen
47. kantig, sportlich
48. nach oben gebürstet („Brushed-up“)
49. blondiert passend zum Haar
50. breit, waagerecht, kräftig

### Mund und Kinn
1. volle Lippen
2. schmale Lippen
3. breiter Mund
4. kleiner Mund
5. ausgeprägter Amorbogen
6. Oberlippe schmal, Unterlippe voll
7. Mundwinkel leicht nach unten
8. Mundwinkel leicht nach oben
9. geschlossenes leichtes Lächeln
10. Lächeln mit sichtbaren Zähnen
11. Kinngrübchen klein
12. Kinngrübchen tief (Cleft)
13. vorstehendes Kinn
14. zurückweichendes Kinn
15. breites Kinn
16. spitzes Kinn
17. kräftige Kieferwinkel
18. weiche Kieferlinie
19. markante Nasolabialfalten
20. kleine Narbe an der Lippe
21. Lippen leicht geöffnet
22. schiefes Lächeln
23. gerade, ernste Mundlinie
24. breite Unterlippe
25. Lippen dunkler pigmentiert
26. Zahnlücke vorn (beim Lächeln)
27. leicht schiefe Schneidezähne
28. sehr gerade, helle Zähne (Veneers-Look)
29. kleine Narbe am Kinn
30. Kinn mit leichter Kerbe
31. kurze Oberlippe
32. lange Oberlippe
33. schmaler Mund, kräftiges Kinn
34. voller Mund, kleines Kinn
35. Lippen leicht trocken, rissig
36. Mund leicht schief
37. Kiefer leicht vorgeschoben
38. breiter Kiefer, kleines Kinn
39. eckiges Kinn, schmale Lippen
40. rundes Kinn, volle Lippen
41. hervorstehende Kaumuskeln
42. Grübchen in beiden Wangen beim Lächeln
43. Grübchen in einer Wange
44. weiche Kinnpartie
45. flaches Kinnprofil
46. markante Kinnspitze
47. kurzes Kinn
48. langes Kinn
49. Unterlippe leicht vorgeschoben
50. ausgeglichener, unauffälliger Mund

### Ohren
1. anliegend, mittelgroß
2. leicht abstehend
3. deutlich abstehend
4. klein
5. groß
6. angewachsene Ohrläppchen
7. freie Ohrläppchen
8. Blumenkohlohr (eines, leicht)
9. ein Ohrstecker links
10. ein Ohrstecker rechts
11. Ohrstecker beidseitig, klein
12. kleiner Ring im Ohrläppchen
13. Helix-Piercing, kleiner Stecker
14. spitze Oberkante
15. runde Oberkante
16. tief sitzend
17. hoch sitzend
18. schmal und lang
19. breit und kurz
20. leicht asymmetrisch
21. großes Ohrläppchen
22. kleines Ohrläppchen
23. Ohrmuschel stark ausgeprägt
24. Ohrmuschel flach
25. Narbe am Ohrrand
26. Ohren halb vom Haar verdeckt
27. Ohren ganz frei durch Fade
28. leicht gerötet
29. eng anliegend, kaum sichtbar
30. kräftige Ohrmuschel, kleines Läppchen
31. ohne Schmuck, frei
32. kleiner Stecker oben am Ohr
33. zwei kleine Stecker in einem Ohr
34. abstehend nur oben
35. Ohren nach hinten geneigt
36. schmale Läppchen
37. ausgeprägter Tragus
38. sichtbare Adern am Ohr
39. kleine Kerbe im Ohrrand
40. Ohren gleich groß, sehr symmetrisch
41. Läppchen mit verheiltem Loch, ohne Schmuck
42. Ohren leicht nach vorn gedreht
43. kleine, feine Ohren
44. große, flache Ohren
45. Ohren mit hellerer Haut als das Gesicht
46. kurze Ohren mit runden Läppchen
47. lange Läppchen
48. Ohrmuschel mit kleinem Knick
49. Ohren dicht am Kopf, hoch
50. unauffällig, natürlich

### Haut und Gesichtsdetails
1. glatte, ebenmäßige Haut
2. Sommersprossen auf Nase und Wangen
3. vereinzelte Sommersprossen
4. kleines Muttermal auf der Wange
5. Muttermal über der Lippe
6. Muttermal neben dem Auge
7. kleine Narbe an der Augenbraue
8. Narbe am Kinn
9. Narbe an der Stirn, verheilt
10. leichte Aknenarben auf den Wangen
11. einzelner Pickel (nur bis 23)
12. leicht gerötete Wangen
13. Sonnenbräune vom Trainingslager
14. heller Teint, kaum gebräunt
15. leichter Glanz auf der Stirn (nach dem Training)
16. feine Fältchen an den Augen (ab 28)
17. tiefe Stirnfalte, eine
18. sichtbare Poren auf der Nase
19. Bartschatten auf hellem Teint
20. ungleichmäßige Pigmentierung am Kinn
21. kleine Brandnarbe an der Schläfe
22. Schramme am Wangenknochen, verheilend
23. kleines Pflaster über der Augenbraue
24. Feuchtigkeit auf der Haut, frisch gewaschen
25. kleines Tattoo hinter dem Ohr
26. kleines Tattoo am Hals (Schriftzug unleserlich, dezent)
27. Tattoo-Ansatz am Hals (Linien, angedeutet)
28. Halsadern leicht sichtbar
29. ausgeprägter Adamsapfel
30. kräftiger, muskulöser Hals
31. schlanker Hals
32. leichte Rötung um die Nase
33. glänzende Haut, gut gepflegt
34. matte Haut, natürlich
35. Narbe in der Kopfhaut sichtbar durch den Fade
36. kleiner Leberfleck auf der Stirn
37. Grübchen in der Wange
38. Lachfalten deutlich
39. Kinnhaut mit leichtem Rasurbrand
40. hohe, glatte Stirn
41. kleines Geburtsmal am Hals
42. Augenbrauen mit kleiner Narbe
43. heller Fleck (Vitiligo, klein, am Kinn)
44. sehr gleichmäßiger dunkler Teint
45. warmer, goldener Unterton
46. kühler, rosiger Unterton
47. olivfarbener Unterton
48. Teint mit leichten Schatten unter den Wangenknochen
49. Spuren von Gesichtsschweiß am Haaransatz
50. ohne besondere Merkmale

### Ausdruck
1. neutral
2. freundlich
3. leichtes Lächeln
4. breites Lächeln
5. entschlossen
6. selbstbewusst
7. konzentriert
8. ernst
9. nachdenklich
10. gelassen
11. verschmitzt
12. stolz
13. zurückhaltend
14. offen
15. skeptisch
16. motiviert
17. entspannt
18. müde nach dem Training
19. neugierig
20. ruhig
21. ehrgeizig
22. sanft
23. distanziert
24. zufrieden
25. fokussiert
26. selbstsicheres Halblächeln
27. unbeeindruckt
28. herausfordernd
29. höflich
30. ausgeglichen
31. kämpferisch
32. sympathisch
33. kritisch
34. erwartungsvoll
35. lässig
36. bescheiden
37. energisch
38. leicht amüsiert
39. aufmerksam
40. reserviert
41. optimistisch
42. respektvoll
43. kühl professionell
44. fröhlich
45. ruhig entschlossen
46. etwas schüchtern
47. leicht genervt (Medientag)
48. verträumt
49. angespannt vor dem Spiel
50. gut gelaunt

## Gruppenblöcke (in „PAKET“ einsetzen)

| Paket | Gruppe | Herkunft (abwechseln) | Hautton / Haar |
|---|---|---|---|
| 01–07 | mitteleuropa | deutsch, österreichisch, schweizerdeutsch, niederländisch, flämisch, wallonisch, französisch, englisch, schottisch, walisisch, irisch, luxemburgisch | hell bis leicht gebräunt; blond, dunkelblond, braun, rotblond, schwarz; 2020er: auch blondiert |
| 08–12 | osteuropa | polnisch, tschechisch, slowakisch, ungarisch, ukrainisch, rumänisch, bulgarisch, litauisch, lettisch, estnisch, georgisch, russisch | hell; aschblond, braun, dunkelbraun, schwarz |
| 13–17 | westafrika | nigerianisch, ghanaisch, kamerunisch, ivorisch, senegalesisch, malisch, guineisch, kongolesisch; drei Fünftel französisch-/englisch-/niederländisch-/belgisch-/portugiesisch-/deutsch-/schweizerisch-/italienisch-/spanisch-/skandinavisch-afrikanisch bzw. -karibisch | hellbraun bis sehr dunkel, bewusst gestreut; schwarz, kraus bis lockig, teils blondiert |
| 18–21 | suedeuropa | italienisch, spanisch, portugiesisch, griechisch, südfranzösisch, maltesisch, zypriotisch, katalanisch, baskisch | oliv bis gebräunt, teils hell; dunkelbraun, schwarz, selten hellbraun |
| 22–24 | balkan | serbisch, kroatisch, bosnisch, slowenisch, montenegrinisch, nordmazedonisch, albanisch, kosovarisch | hell bis oliv; dunkelbraun, schwarz, selten blond |
| 25–26 | nordeuropa | dänisch, schwedisch, norwegisch, finnisch, isländisch | sehr hell; hellblond, blond, rotblond, hellbraun |
| 27 | tuerkei | türkisch, deutsch-türkisch, niederländisch-türkisch, kurdisch, aserbaidschanisch | oliv bis hell; schwarz, dunkelbraun |
| 28 | nordafrika | marokkanisch, algerisch, tunesisch, ägyptisch; französisch-/niederländisch-/belgisch-/spanisch-maghrebinisch | oliv bis hellbraun; schwarz, lockig bis kraus |
| 29 | lateinamerika | brasilianisch (auch afrobrasilianisch), argentinisch, uruguayisch, kolumbianisch, ecuadorianisch, chilenisch, venezolanisch, mexikanisch | sehr hell bis dunkel gemischt; braun, schwarz, lockig oder glatt |
| 30 | ostasien | japanisch, koreanisch, chinesisch | hell bis leicht gelblich; schwarz, teils gefärbt (braun, blond, silber) |

## Nach dem Erzeugen

Die ZIPs hier hochladen; das Einspielen läuft wie bei den 2010ern: `python3 -I scripts/faces-import.py <ordner>`, danach `node scripts/faces-register.mjs`, Sichtung nach Aussehen mit `python3 scripts/faces-sheet.py` (Ablauf in `IMAGES.md`, Abschnitt 2).
