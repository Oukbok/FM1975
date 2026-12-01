// =============================================================================
// Wiki-Artikel „Kaderstatus“ (früher „Rollen im Kader“; „Rolle“ heißt im Spiel nur noch die Rolle auf der Position) (Wunsch Pascal: Forderungen über Versprechen in
// den Vertragsverhandlungen, Zufriedenheit im Spielerprofil; Jugend-/Profivertrag).
// Rechnung: engine/squadRoles.ts, Ablauf: game/squadRolesGame.ts,
// Gespräche: game/roleTalk.ts, Jugendvertrag: game/youthContract.ts.
// =============================================================================
import type { WikiArticle } from './wiki';

export const ROLES_WIKI: WikiArticle = {
  id: 'squad-roles',
  category: 'squad',
  title: 'Kaderstatus & Jugendvertrag',
  keywords: ['kaderstatus', 'status', 'rolle im kader', 'starspieler', 'stammspieler', 'rotation', 'rotationsspieler', 'einwechselspieler', 'joker', 'ersatzspieler', 'backup', 'perspektivspieler', 'talent', 'spielzeit', 'einsatzminuten', 'zufriedenheit', 'zusage', 'jugendvertrag', 'profivertrag', 'minderjährig', 'unter 16'],
  body: `## Jeder Spieler hat einen Kaderstatus
Jeder Profi deines Kaders hat einen **Kaderstatus** mit einer messbaren Erwartung: dem Anteil der Einsatzminuten, die er spielen könnte. Verletzt, gesperrt oder abgestellt verpasste Spiele zählen nicht mit. Der Kaderstatus gilt als erfüllt, wenn er mindestens **85 %** der Erwartung erreicht – Schonung und eine Formkrise sind damit drin.

| Kaderstatus | Erwartete Minuten | Bedeutung |
| --- | --- | --- |
| **Starspieler** | 80 % (und 70 % Startelf) | Gesicht der Mannschaft – spielt immer, wenn er fit ist. |
| **Stammspieler** | 62 % | Gehört zur ersten Elf. |
| **Rotationsspieler** | 40 % (bis 1994/95: 30 %) | Spielt regelmäßig im Wechsel. |
| **Einwechselspieler** | 20 % (bis 1994/95: 12 %) | Kommt oft von der Bank. |
| **Perspektivspieler** | 10 % (bis 1994/95: 6 %) | Junges Talent bis 21: Einsätze zum Lernen, keine Garantie. |
| **Ersatzspieler** | 3 % (bis 1994/95: 2 %, ab 2020/21: 3,5 %) | Meist außerhalb des Spieltagskaders: spielt, wenn andere ausfallen – erwartet wenig. Ohne Einsatz ist er „geht so“, unzufrieden wird nur ein Ehrgeiziger. |

Die Bank-Status hängen an der Auswechselregel: Bis 1994/95 (zwei Wechsel) gilt für Einwechsel-, Perspektiv- und Ersatzspieler nur 60 % der Werte. Mit fünf Wechseln (ab 2020/21) bleibt die Zeit je Einwechselspieler etwa gleich – es wird öfter gewechselt, aber auf mehr Joker verteilt; nur Ersatzspieler kommen etwas öfter dran. So sieht es auch in echten Profiligen aus: Die elf meisteingesetzten Spieler eines Vereins bestreiten etwa 70–78 % aller Ligaminuten, Einwechselspieler zusammen rund ein Zehntel.

### Zugeteilt oder zugesagt
- **Zugeteilt:** Jeder Spieler ohne Absprache bekommt den Kaderstatus, der zum Plan des Trainers passt: Wer in der Startelf steht, die er für einen gesunden Kader aufstellen würde (Formation, Eignung, Meldeliste, Ausländergrenze), ist **Stammspieler** (ragt er klar heraus: **Starspieler**); die ersten Einwechselspieler der Bank – so viele, wie gewechselt werden darf – sind **Einwechselspieler** (junge Talente mit Luft nach oben: **Perspektivspieler**); alle übrigen **Ersatzspieler**. So passt die Erwartung zu den Minuten, die er tatsächlich vergibt. Der Trainer passt den Status jeden Monat und zur neuen Saison an; steigt sie, beginnt die Messung neu. Ein zugeteilter Status kostet keine Glaubwürdigkeit.
- **Spielpraxis:** Wer für seinen Kaderstatus zu selten spielt, bekommt bei ähnlicher Eignung den Vorzug für die Bank und beim Einwechseln; in entschiedenen Spielen wechselt der Trainer auch einmal eigens dafür ein.
- **Zugesagt:** Vereinbarst du einen Kaderstatus am **Verhandlungstisch** oder im **Spielergespräch**, ist er ein Versprechen. Am **29. Juni** zählt die Bilanz: erfüllt = Glaubwürdigkeit +2 und Moral +; verfehlt = Glaubwürdigkeit −8, Zufriedenheit und Moral sinken stark, Ehrgeizige wollen weg. Am **2. Januar** erinnert er dich, wenn er unter 80 % der Erwartung liegt. Die Zusage bleibt über die Saison hinaus bestehen, bis du sie im Gespräch änderst oder einen neuen Vertrag schließt.

## Der Kaderstatus am Verhandlungstisch
In jeder Verlängerung und jedem Transfer ist **Kaderstatus** ein eigener Punkt. Der Spieler fordert einen Status und nennt eine Untergrenze. Seine Forderung folgt aus:
- **Konkurrenz auf der Position:** Sind Bessere da, akzeptiert er weniger Spielzeit („Müller und Meier sind stärker – er akzeptiert Rotation“). Ist niemand stärker, sieht er sich in der ersten Elf; ist er klar stärker als der ganze Kader, will er Starspieler sein.
- **Leistung:** Viele Einsätze mit guten Noten geben Selbstvertrauen (eine Stufe mehr); wer mehr gespielt hat als vereinbart, will die nächste Stufe. Schwache Noten machen bescheidener.
- **Charakter und Alter:** Ehrgeizige wollen mehr und bestehen auf ihrem Status; Geldorientierten ist der Status weniger wichtig; Routiniers ab 32 nehmen weniger hin; Talente bis 19 wollen Chancen, keine Garantie.

Der Kaderstatus wirkt auf das ganze Paket: Ein **höherer Status** spart Gehalt (bis zwei Stufen; liegt sie weit über seiner Lage, glaubt er es nur bei hoher Glaubwürdigkeit). Ein **niedrigerer** kostet Aufschlag, **unter seiner Untergrenze** viel. Die alte Zusage „Stammplatz“ steckt jetzt im Kaderstatus. In der Hebel-Liste links und im Hinweisstreifen steht, warum er welchen Status fordert.

## Zufriedenheit mit dem Kaderstatus
Im **Spielerprofil**, Reiter **Kaderstatus**, siehst du den Status, Herkunft, Erwartung, Konkurrenz auf der Position, die Zufriedenheit (0–100) mit Gründen, die Spielzeit gegen die Erwartung als Balken, den Wochenverlauf und frühere Saisons. In **Kader › Kader** zeigt die Spalte **Status** die Kurzform mit einem Farbkästchen (grün zufrieden, gelb geht so, orange unzufrieden, rot verärgert); **Z** = Zusage.

Die Zufriedenheit folgt jeden Montag ihrem Zielwert:
- **Spielzeit gegen Erwartung** zählt am meisten. Solange er mindestens **85 %** seiner Erwartung spielt, bleibt er zufrieden – unzufrieden wird nur, wer seine Minuten klar nicht bekommt. Bankspieler wissen um ihren Platz (Junge bis 20 sind besonders geduldig) – ganz ohne Einsatz werden aber auch sie unzufrieden. Der **Ersatztorwart** erwartet keine Minuten: Er weiß, dass er nur bei einem Ausfall spielt.
- **Leistung:** Wer selbst schwach spielt, sieht es ein; wer gute Noten hat und trotzdem draußen sitzt, versteht es nicht.
- **Konkurrenz:** Sieht er, dass andere stärker sind, murrt er weniger – bei einer Zusage nur wenig.
- **Charakter:** Ehrgeizige nehmen es sich zu Herzen, Loyale halten mehr aus.
- **Status unter seiner Lage:** Hält er sich (nach Stärke im Kader) für mehr als seinen Status und bekommt nicht die Spielzeit des höheren Status, murrt er auch bei „Minuten wie vereinbart“ – Ehrgeizige deutlich.
- **Gehalt im Vergleich:** Verdient er klar weniger, als der Kader für seine Stärke zahlt (ab etwa 15 % unter dem Schnitt), sinkt die Zufriedenheit – Geldgierige zählen genau nach, Junge bis 21 kaum.

In einem normalen Kader sind so im Schnitt **zwei bis vier Spieler** unzufrieden – ein Gespräch, mehr Einsätze oder ein besserer Vertrag helfen.

**Folgen:** Die Zufriedenheit mit dem Kaderstatus ist ein Faktor der **Moral** (Kabine) und zieht die **Vertragszufriedenheit** langsam mit – das bestimmt, wie gern er verlängert und ob er Angebote anderer Vereine anhört. Lange verärgert und ehrgeizig: Er meldet einen **Wechselwunsch**.

## Über den Kaderstatus sprechen
Den Kaderstatus legst du am **Verhandlungstisch** fest; danach änderst du ihn im **Spielergespräch** (Kader › Kader oder Kabine). Beide Themen zählen wie jedes Gespräch gegen das Wochenlimit:
- **Kaderstatus ändern:** erst den neuen Status wählen (jede Stufe, Perspektivspieler nur bis 21), dann die **Begründung**. Ein **höherer** Status ist eine Zusage (am Saisonende geprüft); einen **niedrigeren** legst du fest – er ist keine Zusage und bleibt, bis du ihn wieder änderst (der Trainer teilt sie nicht monatlich neu zu).
- **Lage erklären** (bei Unzufriedenen): Lage und Konkurrenz offen ansprechen, der Status bleibt – Loyale und Professionelle nehmen es an, wenn wirklich Bessere da sind.

### Begründungen
| Begründung | Höherer Status | Niedrigerer Status | Er prüft … |
| --- | --- | --- | --- |
| **Leistung** | starke Leistungen | Leistungen reichen nicht | seine Note gegen den Schnitt der Mannschaft (ohne ein einziges Spiel: stimmt nicht) |
| **Konkurrenz** | Platz frei geworden | andere sind stärker | wie viele auf seiner Position klar stärker sind |
| **Taktische Gründe** | passt ins System | anderer Spielertyp gesucht | ob er in deiner besten Elf steht |
| **Entwicklung** | stark entwickelt | soll in Ruhe reifen | Stärke-Zuwachs der letzten Monate bzw. sein Alter (bis 21) |
| **Alter & Belastung** | – | Kräfte einteilen | sein Alter (ab 31 glaubwürdig) |
| **Neuzugang** | – | auf seiner Position nachgelegt | ob in den letzten Monaten ein mindestens gleich starker Spieler gekommen ist |
| **Rückkehr nach Verletzung** | wieder ganz fit | erst wieder reinkommen | ob und wann er von einer längeren Verletzung zurückkam |
| **Vertrauen** | Ich glaube an dich | – | nichts – zählt nur deine Glaubwürdigkeit |

Vor dem Gespräch zeigt dein Trainerteam je Begründung, ob sie **stimmt / teils / nicht stimmt** und wie er es wohl aufnimmt.

### Wie er reagiert
- **Höherer Status:** Er freut sich. Liegt er weit über seiner Lage im Kader, glaubt er es nur bei hoher Glaubwürdigkeit; eine passende Begründung hilft. Eine **unpassende** Begründung macht ihn auch hier skeptisch („Leistung“, obwohl er noch kein Spiel gemacht hat): Er durchschaut sie meist und glaubt dem neuen Status nicht. Wird er über Stärkere auf seiner Position gehoben, murren diese.
- **Niedrigerer Status:** Ob er ihn hinnimmt, hängt vor allem davon ab, ob die **Begründung stimmt**, dann vom **Charakter** (loyal und professionell: eher; ehrgeizig und im Rampenlicht: kaum), wie viele Stufen es nach unten geht und ob er seinen Stammplatz verliert. Eine Begründung, die nicht stimmt, **durchschaut** er oft: Glaubwürdigkeit −2 und mehr Ärger. „Alter“ bei einem 25-Jährigen oder „Neuzugang“, wenn niemand kam, funktioniert nicht.
- **Zusagen zurücknehmen** kostet Glaubwürdigkeit (im Gespräch zugesagt −3, im Vertrag vereinbart −5 und Vertragszufriedenheit). Wer schon in den letzten Wochen einen neuen Status bekam, reagiert gereizter.
- **Folgen:** Zufriedenheit mit dem Status, Moral, Vertragszufriedenheit; nimmt ein ehrgeiziger Spieler in den besten Jahren die Rückstufung nicht hin, meldet er einen **Wechselwunsch**.

Alle Zusagen an einzelne Spieler stehen zusammen mit den Versprechen vom ersten Training in **Kader › Kabine › Versprechen**.

## KI-Vereine
Andere Vereine führen keinen gespeicherten Kaderstatus, rechnen aber vereinfacht mit: Ein Leistungsträger, der laut Lage im Kader Stammspieler wäre, aber kaum spielt und ehrgeizig ist, kommt auf die Transferliste (höchstens einer je Markttag, nicht im Juli/August).

## Jugend- oder Profivertrag
Spieler von **16 bis 18** kannst du wahlweise mit einem **Jugendvertrag** oder einem **Profivertrag** holen (Punkt **Vertragsart** am Verhandlungstisch):
- **Jugendvertrag:** Er kommt in deine eigene Jugend (A- oder B-Jugend nach Alter), bekommt ein Ausbildungsgehalt wie dein eigener Nachwuchs (läuft über den Jugendetat, nicht über das Gehaltsbudget der Profis), keine Prämien, Laufzeit bis zum Ende der A-Jugend.
- **Profivertrag:** Er kommt in den Profikader, mit Kaderstatus und Profigehalt.

Was er will, folgt aus seiner Stärke im Verhältnis zu deinem Kader: Könnte er bei deinen Profis schon mitspielen, oder ist er ein großes, ehrgeiziges Talent, will er **Profi** werden – ein Jugendvertrag wird dann teuer. Säße er bei den Profis nur auf der Tribüne, freut er sich über Spielpraxis in der **Jugend**. Sonst ist ihm beides recht.

### Altersgrenzen
- **Unter 16** ist kein Vertrag möglich.
- **Ab 2001/02** gilt der Minderjährigenschutz des Weltverbands: Ein internationaler Wechsel ist erst mit **18** erlaubt, innerhalb von EU/EWR ab **16**.

Zeigst du auf einen gesperrten Knopf **Verhandeln** oder **Anfragen** (Vereinsprofil › Jugend, Transfermarkt, Spielerpool, Spielerinfo-Box, Rechtsklick-Menü), steht dort der Grund.`,
};
