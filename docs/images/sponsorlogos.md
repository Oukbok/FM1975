# Sponsorenlogos – Bildliste

Pascal: „Füge Logos für Sponsoren zur Liste der benötigten Bilder hinzu.“ Alle Firmen sind **erfunden**
(Prüfung `npm run test:names` gegen eine Sperrliste echter Marken). Die Logos dürfen **keiner echten Marke
ähneln** – keine bekannten Zeichen (Stern, Kranich, Muschel, drei Streifen, Raubkatze im Sprung …), keine
Farb-/Schriftkombinationen, die an eine bestehende Marke erinnern, keine echten Wappen.

Bis ein Bild eingetragen ist, zeichnet das Spiel ein Logo aus Name, Branche und Jahrzehnt
(`src/views/finance/sponsor/SponsorLogo.tsx`). Eingesetzt wird das Logo auf dem Trikot (Brust, Ärmel,
Ausrüster), auf den Banden, in der Sponsoren-Pyramide, auf der Karteikarte und in den Angebotslisten
(Finanzen › Sponsoring).

## Vorgaben

- **Größe:** 600 × 300 px (2 : 1), Logo mittig mit etwa 8 % Rand.
- **Format:** WebP mit Alpha (PNG mit Alpha geht als Vorlage; vor dem Einbau nach WebP wandeln).
- **Hintergrund:** transparent. Das Spiel legt bei Kachel/Zeichen die Branchenfarbe darunter, auf dem
  Trikot steht das Logo frei auf dem Stoff – darum gut lesbar auf hellem **und** dunklem Grund
  (helle Kontur oder eigene kleine Fläche im Logo).
- **Stil je Jahrzehnt** (Jahrzehnt des ersten Auftritts, Spalte „Stil“):
  - **70er** – Schriftzug in Serifen oder Großbuchstaben, oft kleines Wappen/Siegel, Doppelrahmen, 1–2 Farben.
  - **80er** – kantig, Blockschrift, harte Kontraste, geometrisches Zeichen.
  - **90er** – kursiv, Schwung/Swoosh-artige Linie (nicht nach echten Vorbildern), Farbverlauf.
  - **ab 2000** – flach, moderne Groteske, ruhige Fläche, Zeichen im Kreis/Quadrat, keine Effekte.
- **Inhalt:** Firmenname genau wie in der Tabelle (Umlaute/Akzente richtig), höchstens ein Zeichen.
- **Rechte:** selbst erstellt oder frei lizenziert; keine Schriften mit Markenbindung.

## Freischalten (Schritt für Schritt)

1. Logo nach den Vorgaben erstellen, als WebP speichern.
2. Datei unter `images/sponsor/logos/<datei>` ablegen – Dateiname aus der Spalte „Datei“
   (Slug des Namens: klein, Umlaute ausgeschrieben, Akzente weg, Leerzeichen/Sonderzeichen → `-`).
3. In `src/data/sponsorLogos.ts` den Slug ohne `.webp` in `SPONSOR_LOGOS` eintragen,
   z. B. `'kesselberg-braeu': true,`.
4. `npm run test:names` (prüft, dass nur bekannte Firmen eingetragen sind) und `npm run build`.
5. Ansehen: `node tests/sponsor-shots.mjs test-output/sponsor` (Trikot, Banden, Pyramide, Karteikarte;
   1920×1080 + 1366×768). Lädt ein Bild nicht, zeigt das Spiel wieder das gezeichnete Logo.

Wird eine Firma umbenannt, ändert sich ihr Dateiname mit; alte Spielstände werden beim Laden über
`src/data/sponsorRenames.ts` auf die neuen Namen umgestellt.

## Firmen (Sponsoring 2.0, `src/data/sponsorNames.ts`)

Zeitraum = Jahre, in denen die Firma als Sponsor auftreten kann (Firma, Branche und Herkunftsland zusammen).

| Name | Branche | Land | Zeitraum | Stil | Datei |
|---|---|---|---|---|---|
| Falkenhorst Kräuterlikör | Spirituosen | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `falkenhorst-kraeuterlikoer.webp` |
| Heidekrug Korn | Spirituosen | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `heidekrug-korn.webp` |
| Lotsenbitter | Spirituosen | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `lotsenbitter.webp` |
| Doppelkorn Brakelmann | Spirituosen | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `doppelkorn-brakelmann.webp` |
| Amaro Ventoso | Spirituosen | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `amaro-ventoso.webp` |
| Weinbrand Goldhügel | Spirituosen | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `weinbrand-goldhuegel.webp` |
| Kesselberg Bräu | Brauerei | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `kesselberg-braeu.webp` |
| Rheinperle Pils | Brauerei | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `rheinperle-pils.webp` |
| Brauerei Sonnwiese | Brauerei | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `brauerei-sonnwiese.webp` |
| Kogge Bräu | Brauerei | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `kogge-braeu.webp` |
| Abtei Hohenwald | Brauerei | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `abtei-hohenwald.webp` |
| Steinbock Bräu | Brauerei | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `steinbock-braeu.webp` |
| Lindenhof Export | Brauerei | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `lindenhof-export.webp` |
| Polder Bier | Brauerei | Niederlande | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `polder-bier.webp` |
| Kompass Zigaretten | Tabak | Deutschland | 1975–2006 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `kompass-zigaretten.webp` |
| Leuchtfeuer Tabak | Tabak | Deutschland | 1975–2006 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `leuchtfeuer-tabak.webp` |
| Silberstreif Filter | Tabak | Deutschland | 1975–2006 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `silberstreif-filter.webp` |
| Pfeifenhaus Nordtabak | Tabak | Deutschland | 1975–2006 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `pfeifenhaus-nordtabak.webp` |
| Deichgraf Versicherung | Versicherung | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `deichgraf-versicherung.webp` |
| Kontor Leben | Versicherung | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `kontor-leben.webp` |
| Ankerhof Assekuranz | Versicherung | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `ankerhof-assekuranz.webp` |
| Domblick Versicherungen | Versicherung | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `domblick-versicherungen.webp` |
| Gotthard Rück | Versicherung | Schweiz | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `gotthard-rueck.webp` |
| Mutuelle Clairval | Versicherung | Frankreich | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `mutuelle-clairval.webp` |
| Thamesgate Insurance | Versicherung | Großbritannien | 1990–heute | 90er: kursiv, Schwung, Farbverlauf | `thamesgate-insurance.webp` |
| Kontorbank Nord | Bank | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `kontorbank-nord.webp` |
| Heimatkasse | Bank | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `heimatkasse.webp` |
| Rheintaler Kreditbank | Bank | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `rheintaler-kreditbank.webp` |
| Brunnenthal Sparbank | Bank | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `brunnenthal-sparbank.webp` |
| Säntis Privatbank | Bank | Schweiz | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `saentis-privatbank.webp` |
| Marmara Kredi | Bank | Türkei | 2005–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `marmara-kredi.webp` |
| Pearl Gulf Bank | Bank | Katar | 2011–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `pearl-gulf-bank.webp` |
| Grachten Bank | Bank | Niederlande | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `grachten-bank.webp` |
| Merlin Automobile | Automobil | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `merlin-automobile.webp` |
| Kronwagen | Automobil | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `kronwagen.webp` |
| Ruhrwagen | Automobil | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `ruhrwagen.webp` |
| Lohwald Autohäuser | Automobil | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `lohwald-autohaeuser.webp` |
| Turino Motori | Automobil | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `turino-motori.webp` |
| Lumière Automobiles | Automobil | Frankreich | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `lumiere-automobiles.webp` |
| Hayashi Motors | Automobil | Japan | 1978–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `hayashi-motors.webp` |
| Hanmoo Motors | Automobil | Südkorea | 1995–heute | 90er: kursiv, Schwung, Farbverlauf | `hanmoo-motors.webp` |
| Tianhe Motors | Automobil | China | 2015–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `tianhe-motors.webp` |
| Hansa Elektro | Unterhaltungselektronik | Deutschland | 1975–2012 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `hansa-elektro.webp` |
| Wellenwerk Radio | Unterhaltungselektronik | Deutschland | 1975–2012 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `wellenwerk-radio.webp` |
| Nordklang Phono | Unterhaltungselektronik | Deutschland | 1975–2012 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `nordklang-phono.webp` |
| Kaiyo Denki | Unterhaltungselektronik | Japan | 1978–2012 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `kaiyo-denki.webp` |
| Shinrai Electronics | Unterhaltungselektronik | Japan | 1978–2012 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `shinrai-electronics.webp` |
| Asahina Audio | Unterhaltungselektronik | Japan | 1978–2012 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `asahina-audio.webp` |
| Atlas Computers | Unterhaltungselektronik | USA | 1980–1995 | 80er: kantig, Blockschrift, harte Kontraste | `atlas-computers.webp` |
| Corvid Micro | Unterhaltungselektronik | USA | 1982–2000 | 80er: kantig, Blockschrift, harte Kontraste | `corvid-micro.webp` |
| Polderlicht | Unterhaltungselektronik | Niederlande | 1975–2012 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `polderlicht.webp` |
| Hanbit Electronics | Unterhaltungselektronik | Südkorea | 1995–2012 | 90er: kursiv, Schwung, Farbverlauf | `hanbit-electronics.webp` |
| Jinxiu Electronics | Unterhaltungselektronik | China | 2012–2012 | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `jinxiu-electronics.webp` |
| Marktkorb | Handel | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `marktkorb.webp` |
| Kaufkontor | Handel | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `kaufkontor.webp` |
| Möbel Wohnwerk | Handel | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `moebel-wohnwerk.webp` |
| Baumarkt Hammerschmidt | Handel | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `baumarkt-hammerschmidt.webp` |
| Elektro-Discount Blitz | Handel | Deutschland | 1990–heute | 90er: kursiv, Schwung, Farbverlauf | `elektro-discount-blitz.webp` |
| Pazar Lale | Handel | Türkei | 2005–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `pazar-lale.webp` |
| Ruhr-Bau | Bau & Immobilien | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `ruhr-bau.webp` |
| Domstadt Immobilien | Bau & Immobilien | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `domstadt-immobilien.webp` |
| Weserbau Lohmann | Bau & Immobilien | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `weserbau-lohmann.webp` |
| Sahil Construction | Bau & Immobilien | Vereinigte Arabische Emirate | 2004–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `sahil-construction.webp` |
| Greifen Chemie | Chemie & Industrie | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `greifen-chemie.webp` |
| Siegtal Metallwerke | Chemie & Industrie | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `siegtal-metallwerke.webp` |
| Emscher Kohle | Chemie & Industrie | Deutschland | 1975–2005 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `emscher-kohle.webp` |
| Elbgummi Werke | Chemie & Industrie | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `elbgummi-werke.webp` |
| Sonnen Molkerei | Lebensmittel | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `sonnen-molkerei.webp` |
| Weltmarke Kaffee | Lebensmittel | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `weltmarke-kaffee.webp` |
| Kutterfang Fisch | Lebensmittel | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `kutterfang-fisch.webp` |
| Schoko Bodenhain | Lebensmittel | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `schoko-bodenhain.webp` |
| Pasta Fiorentina | Lebensmittel | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `pasta-fiorentina.webp` |
| Bergwiesen Milch | Lebensmittel | Schweiz | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `bergwiesen-milch.webp` |
| Prairie Cola | Lebensmittel | USA | 1980–heute | 80er: kantig, Blockschrift, harte Kontraste | `prairie-cola.webp` |
| Rhein-Pharma | Pharma & Gesundheit | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `rhein-pharma.webp` |
| Medivalis | Pharma & Gesundheit | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `medivalis.webp` |
| Alpenapotheke Pharma | Pharma & Gesundheit | Schweiz | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `alpenapotheke-pharma.webp` |
| Gepard Sport | Sportartikel | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `gepard-sport.webp` |
| Nordstern Sportswear | Sportartikel | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `nordstern-sportswear.webp` |
| Herzog Sport | Sportartikel | Deutschland | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `herzog-sport.webp` |
| Linea Atletica | Sportartikel | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `linea-atletica.webp` |
| Vantor Athletics | Sportartikel | USA | 1985–heute | 80er: kantig, Blockschrift, harte Kontraste | `vantor-athletics.webp` |
| Étoile Sport | Sportartikel | Frankreich | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `etoile-sport.webp` |
| Paketblitz | Logistik | Deutschland | 1990–heute | 90er: kursiv, Schwung, Farbverlauf | `paketblitz.webp` |
| Hanse Logistik | Logistik | Deutschland | 1990–heute | 90er: kursiv, Schwung, Farbverlauf | `hanse-logistik.webp` |
| Kurierwind Express | Logistik | Deutschland | 1990–heute | 90er: kursiv, Schwung, Farbverlauf | `kurierwind-express.webp` |
| Speedline Cargo | Logistik | Niederlande | 1990–heute | 90er: kursiv, Schwung, Farbverlauf | `speedline-cargo.webp` |
| Telenova | Telekommunikation | Deutschland | 1992–heute | 90er: kursiv, Schwung, Farbverlauf | `telenova.webp` |
| Funknetz Plus | Telekommunikation | Deutschland | 1992–heute | 90er: kursiv, Schwung, Farbverlauf | `funknetz-plus.webp` |
| Mobiwell | Telekommunikation | Deutschland | 1996–heute | 90er: kursiv, Schwung, Farbverlauf | `mobiwell.webp` |
| Kabelwelt | Telekommunikation | Deutschland | 1996–heute | 90er: kursiv, Schwung, Farbverlauf | `kabelwelt.webp` |
| Hanbit Mobile | Telekommunikation | Südkorea | 2000–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `hanbit-mobile.webp` |
| Jinxiu Mobile | Telekommunikation | China | 2012–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `jinxiu-mobile.webp` |
| Rheinstrom | Energie | Deutschland | 1998–heute | 90er: kursiv, Schwung, Farbverlauf | `rheinstrom.webp` |
| Lumen Energie | Energie | Deutschland | 1998–heute | 90er: kursiv, Schwung, Farbverlauf | `lumen-energie.webp` |
| Küstengas | Energie | Deutschland | 1998–heute | 90er: kursiv, Schwung, Farbverlauf | `kuestengas.webp` |
| Stadtwerke Plus | Energie | Deutschland | 1998–heute | 90er: kursiv, Schwung, Farbverlauf | `stadtwerke-plus.webp` |
| Taiga Gas Export | Energie | Russland | 2006–2021 | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `taiga-gas-export.webp` |
| Pearl Energy | Energie | Katar | 2011–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `pearl-energy.webp` |
| Desert Petroleum | Energie | Saudi-Arabien | 2023–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `desert-petroleum.webp` |
| Netzwerk AG | Technologie & IT | Deutschland | 1998–heute | 90er: kursiv, Schwung, Farbverlauf | `netzwerk-ag.webp` |
| Datawerk | Technologie & IT | Deutschland | 2000–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `datawerk.webp` |
| Cloudhaven | Technologie & IT | USA | 2008–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `cloudhaven.webp` |
| Bytestream | Technologie & IT | USA | 2010–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `bytestream.webp` |
| Yunhai Tech | Technologie & IT | China | 2012–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `yunhai-tech.webp` |
| Kaiyo Digital | Technologie & IT | Japan | 2010–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `kaiyo-digital.webp` |
| Hanbit Cloud | Technologie & IT | Südkorea | 2012–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `hanbit-cloud.webp` |
| Klickhaus.de | Online-Handel & Portale | Deutschland | 1999–heute | 90er: kursiv, Schwung, Farbverlauf | `klickhaus-de.webp` |
| Fanbox24 | Online-Handel & Portale | Deutschland | 2005–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `fanbox24.webp` |
| Modeplatz | Online-Handel & Portale | Deutschland | 2010–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `modeplatz.webp` |
| Shopwelt | Online-Handel & Portale | USA | 2008–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `shopwelt.webp` |
| Jade Mall | Online-Handel & Portale | China | 2014–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `jade-mall.webp` |
| Bitmarkt Online | Online-Handel & Portale | Niederlande | 2008–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `bitmarkt-online.webp` |
| Möwe Charter | Fluggesellschaft | Deutschland | 2000–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `moewe-charter.webp` |
| Alpenflug | Fluggesellschaft | Deutschland | 2000–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `alpenflug.webp` |
| Al-Sahra Airways | Fluggesellschaft | Vereinigte Arabische Emirate | 2004–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `al-sahra-airways.webp` |
| Gulf Crown Air | Fluggesellschaft | Vereinigte Arabische Emirate | 2004–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `gulf-crown-air.webp` |
| Doha Pearl Airways | Fluggesellschaft | Katar | 2011–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `doha-pearl-airways.webp` |
| Lale Air | Fluggesellschaft | Türkei | 2005–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `lale-air.webp` |
| Desert Wings | Fluggesellschaft | Saudi-Arabien | 2023–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `desert-wings.webp` |
| Doha Horizons | Staatsfonds & Tourismus | Katar | 2011–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `doha-horizons.webp` |
| Pearl Investment Authority | Staatsfonds & Tourismus | Katar | 2011–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `pearl-investment-authority.webp` |
| Discover Liwa | Staatsfonds & Tourismus | Vereinigte Arabische Emirate | 2011–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `discover-liwa.webp` |
| Desert Vision Fund | Staatsfonds & Tourismus | Saudi-Arabien | 2023–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `desert-vision-fund.webp` |
| Invest Rheinland | Staatsfonds & Tourismus | Deutschland | 2011–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `invest-rheinland.webp` |
| Torwette | Sportwetten | Deutschland | 2005–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `torwette.webp` |
| Bet-Arena | Sportwetten | Malta | 2005–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `bet-arena.webp` |
| Valletta Bet | Sportwetten | Malta | 2005–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `valletta-bet.webp` |
| Quotenkönig | Sportwetten | Deutschland | 2012–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `quotenkoenig.webp` |
| Royal Odds | Sportwetten | Großbritannien | 2012–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `royal-odds.webp` |
| Coinkeller | Krypto & Fan-Token | USA | 2021–2022 | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `coinkeller.webp` |
| BitArena | Krypto & Fan-Token | Malta | 2021–2022 | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `bitarena.webp` |
| Blockwerft | Krypto & Fan-Token | USA | 2021–2022 | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `blockwerft.webp` |
| FanToken Hub | Krypto & Fan-Token | Malta | 2021–2022 | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `fantoken-hub.webp` |

## Firmen der großen Ligaländer und internationale Konzerne (`src/data/sponsorFirmsAbroad.ts`)

Landestypische Firmen werben nur im eigenen Land (Vereine aus England/Schottland/Wales/Nordirland, Italien,
Spanien, Frankreich, Niederlande, Portugal, Belgien); „international“ = tritt in jedem Land auf.
Fertige ChatGPT-Prompts je Logo: `docs/images/sponsorlogos-abroad-prompts.md`.

| Name | Branche | Land | Zeitraum | Stil | Datei |
|---|---|---|---|---|---|
| Kingsmere Ales | Brauerei | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `kingsmere-ales.webp` |
| Old Ferryman Bitter | Brauerei | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `old-ferryman-bitter.webp` |
| Blackmoor Stout | Brauerei | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `blackmoor-stout.webp` |
| Highcairn Whisky | Spirituosen | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `highcairn-whisky.webp` |
| Thistledown Gin | Spirituosen | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `thistledown-gin.webp` |
| Crestwood Tobacco | Tabak | Großbritannien | 1975–2006 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `crestwood-tobacco.webp` |
| Albion Mutual | Versicherung | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `albion-mutual.webp` |
| Stonebridge Assurance | Versicherung | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `stonebridge-assurance.webp` |
| Northgate Building Society | Bank | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `northgate-building-society.webp` |
| Pennine Bank | Bank | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `pennine-bank.webp` |
| Carrick & Lowe Bank | Bank | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `carrick-und-lowe-bank.webp` |
| Wessex Motors | Automobil | Großbritannien | 1975–2005 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `wessex-motors.webp` |
| Medway Motor Group | Automobil | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `medway-motor-group.webp` |
| Pemberton Audio | Unterhaltungselektronik | Großbritannien | 1975–1995 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `pemberton-audio.webp` |
| Sterling Vision TV | Unterhaltungselektronik | Großbritannien | 1978–2000 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `sterling-vision-tv.webp` |
| Hartley Stores | Handel | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `hartley-stores.webp` |
| Greenhill Supermarkets | Handel | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `greenhill-supermarkets.webp` |
| Moorfield DIY | Handel | Großbritannien | 1985–heute | 80er: kantig, Blockschrift, harte Kontraste | `moorfield-diy.webp` |
| Calder Homes | Bau & Immobilien | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `calder-homes.webp` |
| Ironbridge Construction | Bau & Immobilien | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `ironbridge-construction.webp` |
| Tyneside Chemicals | Chemie & Industrie | Großbritannien | 1975–2000 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `tyneside-chemicals.webp` |
| Don Valley Steel | Chemie & Industrie | Großbritannien | 1975–1995 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `don-valley-steel.webp` |
| Kettleby Biscuits | Lebensmittel | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `kettleby-biscuits.webp` |
| Sunnyvale Dairies | Lebensmittel | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `sunnyvale-dairies.webp` |
| Brindle Crisps | Lebensmittel | Großbritannien | 1980–heute | 80er: kantig, Blockschrift, harte Kontraste | `brindle-crisps.webp` |
| Avonmed | Pharma & Gesundheit | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `avonmed.webp` |
| Westbury Athletic | Sportartikel | Großbritannien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `westbury-athletic.webp` |
| Redline Couriers | Logistik | Großbritannien | 1990–heute | 90er: kursiv, Schwung, Farbverlauf | `redline-couriers.webp` |
| Beacon Phone | Telekommunikation | Großbritannien | 1992–heute | 90er: kursiv, Schwung, Farbverlauf | `beacon-phone.webp` |
| Skylark Mobile | Telekommunikation | Großbritannien | 1994–heute | 90er: kursiv, Schwung, Farbverlauf | `skylark-mobile.webp` |
| Northsea Power | Energie | Großbritannien | 1998–heute | 90er: kursiv, Schwung, Farbverlauf | `northsea-power.webp` |
| Brightwater Energy | Energie | Großbritannien | 2005–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `brightwater-energy.webp` |
| Kelvin Data | Technologie & IT | Großbritannien | 1998–heute | 90er: kursiv, Schwung, Farbverlauf | `kelvin-data.webp` |
| Hightide Shop | Online-Handel & Portale | Großbritannien | 2005–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `hightide-shop.webp` |
| Albion Air | Fluggesellschaft | Großbritannien | 2000–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `albion-air.webp` |
| Turfline Bets | Sportwetten | Großbritannien | 2005–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `turfline-bets.webp` |
| Longshot Sports | Sportwetten | Großbritannien | 2008–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `longshot-sports.webp` |
| Amaro del Corvo | Spirituosen | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `amaro-del-corvo.webp` |
| Liquore Sette Colli | Spirituosen | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `liquore-sette-colli.webp` |
| Birra Monteverde | Brauerei | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `birra-monteverde.webp` |
| Birra Valsugana | Brauerei | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `birra-valsugana.webp` |
| Tabacchi Riviera | Tabak | Italien | 1975–2006 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `tabacchi-riviera.webp` |
| Assicurazioni Laguna | Versicherung | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `assicurazioni-laguna.webp` |
| Previdenza Etrusca | Versicherung | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `previdenza-etrusca.webp` |
| Banca del Garda | Bank | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `banca-del-garda.webp` |
| Cassa Valdarno | Bank | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `cassa-valdarno.webp` |
| Credito Appenninico | Bank | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `credito-appenninico.webp` |
| Autoveicoli Sirio | Automobil | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `autoveicoli-sirio.webp` |
| Concessionaria Brennero | Automobil | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `concessionaria-brennero.webp` |
| Fonovox Elettronica | Unterhaltungselektronik | Italien | 1978–1998 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `fonovox-elettronica.webp` |
| Telestella | Unterhaltungselektronik | Italien | 1980–2005 | 80er: kantig, Blockschrift, harte Kontraste | `telestella.webp` |
| Supermercati Girasole | Handel | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `supermercati-girasole.webp` |
| Arredamenti Cortese | Handel | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `arredamenti-cortese.webp` |
| Costruzioni Tirrenia | Bau & Immobilien | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `costruzioni-tirrenia.webp` |
| Chimica Padana | Chemie & Industrie | Italien | 1975–2000 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `chimica-padana.webp` |
| Latteria Monviso | Lebensmittel | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `latteria-monviso.webp` |
| Gelati Riviera | Lebensmittel | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `gelati-riviera.webp` |
| Caffè Vesuvio | Lebensmittel | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `caffe-vesuvio.webp` |
| Farmaceutici Lucani | Pharma & Gesundheit | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `farmaceutici-lucani.webp` |
| Sport Aquilone | Sportartikel | Italien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `sport-aquilone.webp` |
| Corriere Lampo | Logistik | Italien | 1990–heute | 90er: kursiv, Schwung, Farbverlauf | `corriere-lampo.webp` |
| Telemare | Telekommunikation | Italien | 1995–heute | 90er: kursiv, Schwung, Farbverlauf | `telemare.webp` |
| Ondamobile | Telekommunikation | Italien | 1997–heute | 90er: kursiv, Schwung, Farbverlauf | `ondamobile.webp` |
| Energia Tirrena | Energie | Italien | 1998–heute | 90er: kursiv, Schwung, Farbverlauf | `energia-tirrena.webp` |
| Arnotech | Technologie & IT | Italien | 2000–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `arnotech.webp` |
| Bottega Web | Online-Handel & Portale | Italien | 2008–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `bottega-web.webp` |
| Ali del Sud | Fluggesellschaft | Italien | 2000–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `ali-del-sud.webp` |
| Scommesse Ventura | Sportwetten | Italien | 2005–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `scommesse-ventura.webp` |
| Quota Più | Sportwetten | Italien | 2006–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `quota-piu.webp` |
| Licores Guadiana | Spirituosen | Spanien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `licores-guadiana.webp` |
| Anís del Faro | Spirituosen | Spanien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `anis-del-faro.webp` |
| Cervezas Montaña Azul | Brauerei | Spanien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `cervezas-montana-azul.webp` |
| Cerveza Brisamar | Brauerei | Spanien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `cerveza-brisamar.webp` |
| Tabacos del Sur | Tabak | Spanien | 1975–2006 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `tabacos-del-sur.webp` |
| Seguros Atalaya | Versicherung | Spanien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `seguros-atalaya.webp` |
| Mutua Levante | Versicherung | Spanien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `mutua-levante.webp` |
| Caja Sierra Nevada | Bank | Spanien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `caja-sierra-nevada.webp` |
| Banco Ribera | Bank | Spanien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `banco-ribera.webp` |
| Banco Peñalara | Bank | Spanien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `banco-penalara.webp` |
| Automóviles Tajo | Automobil | Spanien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `automoviles-tajo.webp` |
| Concesionarios Albero | Automobil | Spanien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `concesionarios-albero.webp` |
| Radiofónica Sol | Unterhaltungselektronik | Spanien | 1975–1995 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `radiofonica-sol.webp` |
| Almacenes Galatea | Handel | Spanien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `almacenes-galatea.webp` |
| Hipermercados Olivar | Handel | Spanien | 1980–heute | 80er: kantig, Blockschrift, harte Kontraste | `hipermercados-olivar.webp` |
| Construcciones Mirador | Bau & Immobilien | Spanien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `construcciones-mirador.webp` |
| Inmobiliaria Brisa | Bau & Immobilien | Spanien | 1998–2009 | 90er: kursiv, Schwung, Farbverlauf | `inmobiliaria-brisa.webp` |
| Aceites Guadalquivir | Lebensmittel | Spanien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `aceites-guadalquivir.webp` |
| Conservas Cantábrico | Lebensmittel | Spanien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `conservas-cantabrico.webp` |
| Embutidos Serranía | Lebensmittel | Spanien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `embutidos-serrania.webp` |
| Laboratorios Albor | Pharma & Gesundheit | Spanien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `laboratorios-albor.webp` |
| Deportes Cierzo | Sportartikel | Spanien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `deportes-cierzo.webp` |
| Transportes Meseta | Logistik | Spanien | 1990–heute | 90er: kursiv, Schwung, Farbverlauf | `transportes-meseta.webp` |
| Ondacel | Telekommunikation | Spanien | 1995–heute | 90er: kursiv, Schwung, Farbverlauf | `ondacel.webp` |
| Energías Ventisca | Energie | Spanien | 1998–heute | 90er: kursiv, Schwung, Farbverlauf | `energias-ventisca.webp` |
| Datanorte | Technologie & IT | Spanien | 2000–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `datanorte.webp` |
| Mercaweb | Online-Handel & Portale | Spanien | 2008–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `mercaweb.webp` |
| Vuelos Levante | Fluggesellschaft | Spanien | 2000–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `vuelos-levante.webp` |
| Apuestas Torero | Sportwetten | Spanien | 2008–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `apuestas-torero.webp` |
| Cuota Sur | Sportwetten | Spanien | 2012–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `cuota-sur.webp` |
| Pastis Calanque | Spirituosen | Frankreich | 1975–1990 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `pastis-calanque.webp` |
| Brasserie des Ardennes | Brauerei | Frankreich | 1975–1990 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `brasserie-des-ardennes.webp` |
| Tabacs du Ponant | Tabak | Frankreich | 1975–1990 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `tabacs-du-ponant.webp` |
| Assurances Belvédère | Versicherung | Frankreich | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `assurances-belvedere.webp` |
| Prévoyance Armor | Versicherung | Frankreich | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `prevoyance-armor.webp` |
| Crédit Ligérien | Bank | Frankreich | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `credit-ligerien.webp` |
| Banque Vauban | Bank | Frankreich | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `banque-vauban.webp` |
| Automobiles Vercors | Automobil | Frankreich | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `automobiles-vercors.webp` |
| Électro Mistral | Unterhaltungselektronik | Frankreich | 1975–2000 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `electro-mistral.webp` |
| Hypermarché Bocage | Handel | Frankreich | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `hypermarche-bocage.webp` |
| Magasins Lutèce | Handel | Frankreich | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `magasins-lutece.webp` |
| Bâtiments Garonne | Bau & Immobilien | Frankreich | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `batiments-garonne.webp` |
| Chimie de Lorraine | Chemie & Industrie | Frankreich | 1975–2000 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `chimie-de-lorraine.webp` |
| Fromagerie Mont-Aiguille | Lebensmittel | Frankreich | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `fromagerie-mont-aiguille.webp` |
| Biscuits Cancale | Lebensmittel | Frankreich | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `biscuits-cancale.webp` |
| Source Clairfont | Lebensmittel | Frankreich | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `source-clairfont.webp` |
| Laboratoires Cévennes | Pharma & Gesundheit | Frankreich | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `laboratoires-cevennes.webp` |
| Sport Azur | Sportartikel | Frankreich | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `sport-azur.webp` |
| Messageries Loire | Logistik | Frankreich | 1990–heute | 90er: kursiv, Schwung, Farbverlauf | `messageries-loire.webp` |
| Télé-Ondes | Telekommunikation | Frankreich | 1993–heute | 90er: kursiv, Schwung, Farbverlauf | `tele-ondes.webp` |
| Énergie Durance | Energie | Frankreich | 1998–heute | 90er: kursiv, Schwung, Farbverlauf | `energie-durance.webp` |
| Pyrène Data | Technologie & IT | Frankreich | 2000–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `pyrene-data.webp` |
| Bazarweb | Online-Handel & Portale | Frankreich | 2008–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `bazarweb.webp` |
| Air Mistral | Fluggesellschaft | Frankreich | 2000–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `air-mistral.webp` |
| Pari Royal | Sportwetten | Frankreich | 2010–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `pari-royal.webp` |
| Brouwerij De Molenwiek | Brauerei | Niederlande | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `brouwerij-de-molenwiek.webp` |
| Kroonhof Bier | Brauerei | Niederlande | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `kroonhof-bier.webp` |
| Jenever Oudewater | Spirituosen | Niederlande | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `jenever-oudewater.webp` |
| Zeeuwse Shag | Tabak | Niederlande | 1975–2006 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `zeeuwse-shag.webp` |
| Dijkstra Verzekeringen | Versicherung | Niederlande | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `dijkstra-verzekeringen.webp` |
| Waddenzee Assurantiën | Versicherung | Niederlande | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `waddenzee-assurantien.webp` |
| Spaarbank Veluwe | Bank | Niederlande | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `spaarbank-veluwe.webp` |
| Rijnmond Kredietbank | Bank | Niederlande | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `rijnmond-kredietbank.webp` |
| Lagewaard Auto | Automobil | Niederlande | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `lagewaard-auto.webp` |
| Winkelhof | Handel | Niederlande | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `winkelhof.webp` |
| Bouwmarkt Hamerslag | Handel | Niederlande | 1980–heute | 80er: kantig, Blockschrift, harte Kontraste | `bouwmarkt-hamerslag.webp` |
| Deltabouw | Bau & Immobilien | Niederlande | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `deltabouw.webp` |
| Zeeland Chemie | Chemie & Industrie | Niederlande | 1975–2005 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `zeeland-chemie.webp` |
| Kaasboerderij Lindenhoeve | Lebensmittel | Niederlande | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `kaasboerderij-lindenhoeve.webp` |
| Koffie Tulpenveld | Lebensmittel | Niederlande | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `koffie-tulpenveld.webp` |
| Zuidwal Pharma | Pharma & Gesundheit | Niederlande | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `zuidwal-pharma.webp` |
| Oranjeveld Sport | Sportartikel | Niederlande | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `oranjeveld-sport.webp` |
| Havenstad Transport | Logistik | Niederlande | 1990–heute | 90er: kursiv, Schwung, Farbverlauf | `havenstad-transport.webp` |
| Golfnet Mobiel | Telekommunikation | Niederlande | 1995–heute | 90er: kursiv, Schwung, Farbverlauf | `golfnet-mobiel.webp` |
| Noordzee Energie | Energie | Niederlande | 1998–heute | 90er: kursiv, Schwung, Farbverlauf | `noordzee-energie.webp` |
| Datadijk | Technologie & IT | Niederlande | 2000–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `datadijk.webp` |
| Kooppunt.nl | Online-Handel & Portale | Niederlande | 2005–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `kooppunt-nl.webp` |
| Tulpair | Fluggesellschaft | Niederlande | 2000–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `tulpair.webp` |
| Wedkantoor Delta | Sportwetten | Niederlande | 2021–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `wedkantoor-delta.webp` |
| Aguardente Serra | Spirituosen | Portugal | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `aguardente-serra.webp` |
| Porto Quinta Alva | Spirituosen | Portugal | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `porto-quinta-alva.webp` |
| Cerveja Atlântida | Brauerei | Portugal | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `cerveja-atlantida.webp` |
| Cerveja Tejo Dourado | Brauerei | Portugal | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `cerveja-tejo-dourado.webp` |
| Tabacos Algarve | Tabak | Portugal | 1975–2006 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `tabacos-algarve.webp` |
| Seguros Caravela | Versicherung | Portugal | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `seguros-caravela.webp` |
| Banco Alfama | Bank | Portugal | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `banco-alfama.webp` |
| Caixa do Minho | Bank | Portugal | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `caixa-do-minho.webp` |
| Auto Mondego | Automobil | Portugal | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `auto-mondego.webp` |
| Mercados Ribeira | Handel | Portugal | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `mercados-ribeira.webp` |
| Lojas Bairrada | Handel | Portugal | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `lojas-bairrada.webp` |
| Construtora Douro | Bau & Immobilien | Portugal | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `construtora-douro.webp` |
| Conservas Nazaré | Lebensmittel | Portugal | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `conservas-nazare.webp` |
| Café Marinheiro | Lebensmittel | Portugal | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `cafe-marinheiro.webp` |
| Lacticínios Açor | Lebensmittel | Portugal | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `lacticinios-acor.webp` |
| Farmacêutica Tágide | Pharma & Gesundheit | Portugal | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `farmaceutica-tagide.webp` |
| Desporto Navegante | Sportartikel | Portugal | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `desporto-navegante.webp` |
| Expresso Ribatejo | Logistik | Portugal | 1990–heute | 90er: kursiv, Schwung, Farbverlauf | `expresso-ribatejo.webp` |
| Onda Móvel | Telekommunikation | Portugal | 1995–heute | 90er: kursiv, Schwung, Farbverlauf | `onda-movel.webp` |
| Energia Alentejo | Energie | Portugal | 1998–heute | 90er: kursiv, Schwung, Farbverlauf | `energia-alentejo.webp` |
| Datalusa | Technologie & IT | Portugal | 2005–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `datalusa.webp` |
| Feira Digital | Online-Handel & Portale | Portugal | 2010–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `feira-digital.webp` |
| Voos Atlânticos | Fluggesellschaft | Portugal | 2000–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `voos-atlanticos.webp` |
| Aposta Mar | Sportwetten | Portugal | 2015–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `aposta-mar.webp` |
| Abdijbier Ter Hoeve | Brauerei | Belgien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `abdijbier-ter-hoeve.webp` |
| Brasserie de la Semois | Brauerei | Belgien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `brasserie-de-la-semois.webp` |
| Brouwerij Scheldeland | Brauerei | Belgien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `brouwerij-scheldeland.webp` |
| Jenever Kempenland | Spirituosen | Belgien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `jenever-kempenland.webp` |
| Tabac Ardenne | Tabak | Belgien | 1975–2006 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `tabac-ardenne.webp` |
| Verzekeringen Kempen | Versicherung | Belgien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `verzekeringen-kempen.webp` |
| Banque Meuse | Bank | Belgien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `banque-meuse.webp` |
| Spaarkas Leie | Bank | Belgien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `spaarkas-leie.webp` |
| Autohandel Maasland | Automobil | Belgien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `autohandel-maasland.webp` |
| Électro Hesbaye | Unterhaltungselektronik | Belgien | 1975–1998 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `electro-hesbaye.webp` |
| Supermarchés Escaut | Handel | Belgien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `supermarches-escaut.webp` |
| Meubles Hainaut | Handel | Belgien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `meubles-hainaut.webp` |
| Bâtiments Sambre | Bau & Immobilien | Belgien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `batiments-sambre.webp` |
| Scheldechemie | Chemie & Industrie | Belgien | 1975–2005 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `scheldechemie.webp` |
| Chocolaterie Mosane | Lebensmittel | Belgien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `chocolaterie-mosane.webp` |
| Wafels Hoeilaart | Lebensmittel | Belgien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `wafels-hoeilaart.webp` |
| Pharma Dijle | Pharma & Gesundheit | Belgien | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `pharma-dijle.webp` |
| Havenlogistiek Schelde | Logistik | Belgien | 1990–heute | 90er: kursiv, Schwung, Farbverlauf | `havenlogistiek-schelde.webp` |
| Telebel | Telekommunikation | Belgien | 1995–heute | 90er: kursiv, Schwung, Farbverlauf | `telebel.webp` |
| Énergie Wallonne | Energie | Belgien | 1998–heute | 90er: kursiv, Schwung, Farbverlauf | `energie-wallonne.webp` |
| Datahaven Leuven | Technologie & IT | Belgien | 2005–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `datahaven-leuven.webp` |
| Webmarkt.be | Online-Handel & Portale | Belgien | 2008–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `webmarkt-be.webp` |
| Air Flandre | Fluggesellschaft | Belgien | 2000–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `air-flandre.webp` |
| Wedcenter | Sportwetten | Belgien | 2005–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `wedcenter.webp` |
| Cote Royale | Sportwetten | Belgien | 2008–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `cote-royale.webp` |
| Kirameki Electronics | Unterhaltungselektronik | Japan (international) | 1978–2012 | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `kirameki-electronics.webp` |
| Takumo Motors | Automobil | Japan (international) | 1980–heute | 80er: kantig, Blockschrift, harte Kontraste | `takumo-motors.webp` |
| Orchard Fizz | Lebensmittel | USA (international) | 1980–heute | 80er: kantig, Blockschrift, harte Kontraste | `orchard-fizz.webp` |
| Quillon Systems | Technologie & IT | USA (international) | 1998–heute | 90er: kursiv, Schwung, Farbverlauf | `quillon-systems.webp` |
| Parcelion | Online-Handel & Portale | USA (international) | 2010–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `parcelion.webp` |
| Rhonetal Pharma | Pharma & Gesundheit | Schweiz (international) | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `rhonetal-pharma.webp` |
| Seabridge Freight | Logistik | Niederlande (international) | 1990–heute | 90er: kursiv, Schwung, Farbverlauf | `seabridge-freight.webp` |
| Kestrel Sportswear | Sportartikel | Großbritannien (international) | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `kestrel-sportswear.webp` |
| Nordwand Rück | Versicherung | Schweiz (international) | 1975–heute | 70er: Schriftzug in Serifen/Großbuchstaben oder kleines Wappen, Doppelrahmen | `nordwand-rueck.webp` |
| Emerald Gulf Airways | Fluggesellschaft | Vereinigte Arabische Emirate (international) | 2004–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `emerald-gulf-airways.webp` |
| Tianlu Mobile | Telekommunikation | China (international) | 2014–heute | ab 2000: flach, moderne Groteske, Zeichen im Kreis | `tianlu-mobile.webp` |

## Partner aus alten Spielständen (`src/engine/finances.ts`)

Nur in Spielständen vor Sponsoring 2.0 als Trikot- bzw. Bandenpartner übernommen (niedrige Priorität).

| Name | Fläche | Land | Zeitraum | Stil | Datei |
|---|---|---|---|---|---|
| Lohwald Bekleidung | Trikot (alter Spielstand) | Deutschland | 1975–1990 | 70er: Schriftzug/Wappen | `lohwald-bekleidung.webp` |
| Elbgummi Reifen | Trikot (alter Spielstand) | Deutschland | 1975–1990 | 70er: Schriftzug/Wappen | `elbgummi-reifen.webp` |
| Schuhhaus Brenner | Trikot (alter Spielstand) | Deutschland | 1975–1990 | 70er: Schriftzug/Wappen | `schuhhaus-brenner.webp` |
| Regio Werbung | Bande (alter Spielstand) | Deutschland | 1975–1990 | 70er: Schriftzug/Wappen | `regio-werbung.webp` |
| Plakat & Co. | Bande (alter Spielstand) | Deutschland | 1975–1990 | 70er: Schriftzug/Wappen | `plakat-und-co.webp` |
| Stadion-Marketing GmbH | Bande (alter Spielstand) | Deutschland | 1975–1990 | 70er: Schriftzug/Wappen | `stadion-marketing-gmbh.webp` |
| Säulen Media | Bande (alter Spielstand) | Deutschland | 1975–1990 | 70er: Schriftzug/Wappen | `saeulen-media.webp` |
| City Reklame | Bande (alter Spielstand) | Deutschland | 1975–1990 | 70er: Schriftzug/Wappen | `city-reklame.webp` |
| Panorama Werbung | Bande (alter Spielstand) | Deutschland | 1975–1990 | 70er: Schriftzug/Wappen | `panorama-werbung.webp` |
| Arena Promotion | Bande (alter Spielstand) | Deutschland | 1975–1990 | 70er: Schriftzug/Wappen | `arena-promotion.webp` |
