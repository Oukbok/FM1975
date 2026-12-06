# Landespokale je Land und Epoche (Recherche 12/2026)

Wunsch Pascal (6.12.2026): „Landespokale sind individuell pro Land unterschiedlich. Recherchiere und passe es entsprechend an.“
Daten: `src/data/nationalCups/` (`europe.ts`, `world.ts`, `leagueCups.ts`, Abfrage `index.ts`). Namen erfunden, landestypisch, keine echten Namen (test:realnames).

## Quellen (Abruf 12/2026)
- Italien: https://en.wikipedia.org/wiki/Coppa_Italia – Gruppen bis Ende der 1980er, Halbfinale Hin/Rück, Finale Hin/Rück bis 2006/07, ab 2007/08 ein Finale in Rom; die besten acht steigen im Achtelfinale ein.
- Spanien: https://en.wikipedia.org/wiki/Copa_del_Rey – bis 2018/19 Hin/Rück ab dem Einstieg der Erstligisten, ab 2019/20 ein Spiel beim Klassentieferen, nur Halbfinale Hin/Rück, Supercup-Teilnehmer steigen in der Runde der letzten 32 ein, Finale 2019– in Sevilla; B-Teams bis 1990.
- Niederlande: https://en.wikipedia.org/wiki/KNVB_Cup – Finale fest in Rotterdam seit 1989, Finale 1981/82 und 1982/83 mit Hin- und Rückspiel, Final-Wiederholungen in den 1970ern.
- Portugal: https://en.wikipedia.org/wiki/Ta%C3%A7a_de_Portugal – Finale in Lissabon (Jamor), Wiederholungsspiele bis 2001/02; Halbfinale Hin/Rück (laut Seite erst 2023/24 neu geregelt, in den 2010ern bereits mit Hin/Rück gespielt – im Spiel ab 2010/11).
- Österreich: https://en.wikipedia.org/wiki/Austrian_Cup – Finale mit Hin- und Rückspiel 1971/72–1983/84 und 1986/87–1988/89.
- Türkei: https://en.wikipedia.org/wiki/Turkish_Cup – Hin/Rück bis 1998/99 (auch das Finale), 2012/13 Gruppenphase, heute 164 Vereine.
- Belgien: https://en.wikipedia.org/wiki/Belgian_Cup – ~350 Vereine, Erstligisten ab Runde der letzten 32, Halbfinale Hin/Rück, Finale in Brüssel.
- Frankreich: https://en.wikipedia.org/wiki/Coupe_de_France – offen für alle (über 7.000), Wiederholungen nach 1974/75 abgeschafft, Erstligisten ab Runde der letzten 64, Klassentiefere zu Hause, Finale in Paris.
- Schottland: https://en.wikipedia.org/wiki/Scottish_Cup – Wiederholungen nur vor der vierten Runde, ab 2022/23 keine; Erstligisten ab vierter Runde; Finale in Glasgow.
- England (Wissen + Wikipedia „FA Cup“): Wiederholungen bis zur Entscheidung bis 1990/91, ab 1991/92 eine Wiederholung + Elfmeterschießen; Halbfinal-/Final-Wiederholungen bis 1998/99; Viertelfinale ohne Wiederholung ab 2016/17, fünfte Runde ab 2019/20, ab 2024/25 gar keine; Finale London (2000/01–2005/06 Cardiff).
- Deutschland: wie bisher (data/euroFormats.ts, DFB-Pokal-Regeln): 128 Teilnehmer bis 1981/82, 64 danach, Wiederholungen bis 1990/91 (Finale bis 1976/77), Finale in Berlin ab 1985.
- Übersee (Wissen, grob): Brasilien Pokal ab 1989 (Hin/Rück), Argentinien ab 2011/12 (neutrale Plätze), Kolumbien ab 2008, Uruguay ab 2022, Paraguay/Ecuador ab 2018, Mexiko 1975–1996 und 2012–2019, Australien 1977–1996 und ab 2014, Südkorea ab 1996, China 1995–2006 und ab 2011, Iran mit Pause 1978–1986, Japan durchgehend (Finale Neujahr in Tokio).
- Pokal der Liga: England (seit 1960, alle 92 Ligavereine, Halbfinale Hin/Rück), Schottland, Frankreich 1994/95–2019/20, Portugal ab 2007/08, Spanien 1982/83–1985/86, Japan (ab 1976), Südkorea 1986–2011. Deutschland: Ligapokal 1997–2007 läuft als „Auftaktpokal“ (data/superCups.ts, Format `six`).

## Vereinfachungen
- Höchstens 64 Vereine je Pokal (`CUP_FIELD_CAP`): große Pokale beginnen im Spiel mit den späteren Runden; die Rundennummern zählen die echten Vorrunden mit (`LeanCup.f` „o…“).
- Gruppenphasen (Italien bis 1988, Schweden ab 2013, Türkei 2012–2018, Pokal der Liga in Schottland/Portugal/Japan) laufen als K.-o.-Runden; der Modus-Text nennt sie.
- Hin/Rück: Gleichstand → Auswärtstore → Verlängerung im Rückspiel → Elfmeterschießen (für alle Epochen gleich).
- Beide Spiele einer Runde werden im Hintergrund am Termin des Hinspiels entschieden (Anzeige mit Rückspiel-Termin eine Woche später).
- England „bis zur Entscheidung“: höchstens zwei Wiederholungen, dann Elfmeterschießen.
- Länder ohne eigene Daten: Name nach Sprache (`LANG_CUP_NAMES`), 32 Vereine, ein Spiel; Südamerika ohne Daten = kein Pokal.
- Heimatland: Name und Wiederholungsregel je Land; Feldgröße/Runden/Hin-Rück des eigenen Pokals folgen in einem zweiten Schritt.
- Der Pokal der Liga vergibt keinen Europapokal-Platz.
