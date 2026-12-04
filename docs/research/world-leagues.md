# Erste Ligen aller Länder (12/2026)

Wunsch Pascal (4.12.2026): „Integriere alle fehlenden Länder mit der jeweils ersten Liga und lass diese im Hintergrund mitsimulieren.“ Entscheidung: **Kader für alle** (Variante B der Aufwandsschätzung), kein normaler Spieltag über 0,8 s Simulationszeit (Messung `tests/perf-bench.ts`).

## Modell

Jedes Land außerhalb der europäischen Weltdaten läuft wie die Übersee-Ligen (`game/overseasLeagues.ts`): nur 1. Liga, Spieltag für Spieltag (`game/worldLeagues.ts`), Pokal, Einzelstatistik, Weltspieler-Kader. Nicht in Fünfjahreswertung/Europapokal.

- **Rahmendaten** je Land in `src/data/world/leagues/`: Spielbetrieb, Ligagröße je Zeitraum, Spitzenstärke je Epoche, Städte.
- **Vereine** entstehen fest aus den Städten (`fill.ts`): Name Stadt + Farbe (verfremdet, keine echten Vereinsnamen), Stärke = Landesniveau − Rang (1,15 × i^0,8) + Welle (Periode 12–30 Jahre, Ausschlag 1,5–3,5, dazu eine kurze Welle ±1). Die bekannten Spitzenvereine der Kontinentaldaten (`data/world/continents`) bleiben vorn und heißen wie im Kontinentalpokal.
- **Auf-/Abstieg** ohne 2. Liga: die Letzten fallen in den Unterbau des Landes, die stärksten Vereine von dort rücken nach (1 bis 10 Vereine, 2 bis 16, sonst 3). Franchise-Ligen (Südkorea bis 2012, Australien) ohne Abstieg: jede Saison die stärksten aktiven Vereine.
- **Ansehen** ohne eigene Kurve: Rohwert 2,4 × (Spitzenstärke − 50) + 10 (Uruguay 1975 ≈ 70, Japan 1990 ≈ 34, Ghana ≈ 45).

## Vereinfachungen

- Apertura/Clausura und Meisterrunden/Play-offs: eine Tabelle über die ganze Saison; der Tabellenerste ist Meister.
- Saisons im Kalenderjahr: Februar bis November, Saisonwechsel je Land zwischen 5. Dezember und 8. Januar (Rechenzeit verteilt). Im Archiv steht unter der Saison 1985/86 das Kalenderjahr 1985. Beim Wechsel August–Mai → Kalenderjahr wird das laufende Jahr ab Februar nachgespielt (Überlappung statt Lücke), beim Wechsel zurück pausiert die Liga bis zum Sommer.
- Kalenderjahr laut Ligageschichte: Brasilien, USA (NASL/MLS), China, Südkorea, Kolumbien, Paraguay, Ecuador, Peru, Kamerun, Nigeria immer; Japan bis 1984 und ab 1993; Argentinien bis 1984 und ab 2021; Uruguay bis 2004 und ab 2016; Chile außer 2013–2017; Ghana bis 2006; Südafrika bis 1995; DR Kongo bis 2003; Elfenbeinküste bis 2009; Australien bis 1988 (danach Sommerliga Oktober–Mai); Neuseeland bis 2003.
- Punkte: Länder ohne Weltdaten 3 Punkte je Sieg ab 1995.
- Ligagrößen sind auf gerade Zahlen gerundet und auf wenige Stufen je Land zusammengefasst.

## Ligagrößen (Stand Paket 1, Kontinentalländer)

Grobe Stufen nach den Ligageschichten (RSSSF-Ligatabellen je Land, Wikipedia-Artikel der jeweiligen ersten Ligen):

| Land | Stufen |
|---|---|
| Uruguay | 12 (1975), 14 (1995), 18 (2000), 16 (2005) |
| Kolumbien | 14, 16 (1990), 18 (2002), 20 (2015) |
| Chile | 18, 16 (1997), 20 (2003), 18 (2010), 16 (2014) |
| Paraguay | 10, 12 (2001) |
| Ecuador | 10, 12 (2005), 16 (2019) |
| Peru | 18, 16 (1990), 12 (2000), 16 (2009), 18 (2019) |
| Costa Rica | 12, 10 (2000), 12 (2008) |
| Ägypten | 16, 14 (1990), 16 (2005), 20 (2011), 18 (2019) |
| Marokko | 16 |
| Tunesien | 12, 14 (1990), 16 (2010), 14 (2020) |
| Algerien | 16 |
| Nigeria | 12, 16 (1980), 18 (1990), 20 (2000) |
| Ghana | 16, 18 (2019) |
| Kamerun | 16, 18 (2006) |
| Südafrika | 16, 18 (1985), 16 (2002) |
| DR Kongo | 12, 14 (2004), 16 (2010), 20 (2018) |
| Elfenbeinküste | 14, 16 (2012), 14 (2020) |
| Südkorea | ab 1983: 6, 8 (1995), 10 (1997), 12 (2003), 14 (2006), 16 (2012), 14 (2013), 12 (2014) |
| Iran | 16 bis 1978, Pause, 12 (1989), 16 (1993), 14 (2001), 16 (2005) |
| Katar | 8, 10 (1995), 12 (2009), 14 (2015), 12 (2018) |
| VAE | 10, 12 (1990), 14 (2013) |
| Australien | ab 1977: 14, 16 (1997), 8 (2005), 10 (2011), 12 (2019) |
| Neuseeland | 10, 12 (1981), 10 (1993), 8 (2004), 10 (2021) |

## Paket 3: übrige Länder (147)

Europa 18 (Slowenien, Bosnien, Nordmazedonien, Montenegro, Kosovo, Belarus, Moldau, Baltikum, Kaukasus, Kasachstan, Färöer, San Marino, Andorra, Gibraltar; Liechtenstein ohne eigene Liga), Amerika 35, Afrika 44, Asien 40, Ozeanien 10. Spielbetrieb ab Gründung der landesweiten Liga bzw. Unabhängigkeit (Nachfolgestaaten der UdSSR/Jugoslawiens ab 1992, Kosovo 2016, Palästina 2008, Indien 1996, Thailand 1996 …), Pausen bei Krieg (Libanon 1976–1989, Jemen 2015–2020). Ligastärke aus der Stärke der Nationalmannschaft je Stichjahr (Zuschlag `adj` für reiche Ligen wie Golfstaaten, Angola, Indien). Größenstufen grob nach RSSSF/Wikipedia, in den Dateien je Land.
