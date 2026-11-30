// =============================================================================
// Wiki-Artikel „Rollen im Kader“ (Wunsch Pascal: Forderungen über Versprechen in
// den Vertragsverhandlungen, Zufriedenheit im Spielerprofil; Jugend-/Profivertrag).
// Rechnung: engine/squadRoles.ts, Ablauf: game/squadRolesGame.ts,
// Gespräche: game/roleTalk.ts, Jugendvertrag: game/youthContract.ts.
// =============================================================================
import type { WikiArticle } from './wiki';

export const ROLES_WIKI: WikiArticle = {
  id: 'squad-roles',
  category: 'squad',
  title: 'Rollen im Kader & Jugendvertrag',
  keywords: ['rolle', 'rollen', 'starspieler', 'stammspieler', 'rotation', 'rotationsspieler', 'einwechselspieler', 'joker', 'ersatzspieler', 'backup', 'perspektivspieler', 'talent', 'spielzeit', 'einsatzminuten', 'zufriedenheit', 'zusage', 'jugendvertrag', 'profivertrag', 'minderjährig', 'unter 16'],
  body: `## Jeder Spieler hat eine Rolle
Jeder Profi deines Kaders hat eine **Rolle** mit einer messbaren Erwartung: dem Anteil der Einsatzminuten, die er spielen könnte. Verletzt, gesperrt oder abgestellt verpasste Spiele zählen nicht mit. Die Rolle gilt als erfüllt, wenn er mindestens **85 %** der Erwartung erreicht – Schonung und eine Formkrise sind damit drin.

| Rolle | Erwartete Minuten | Bedeutung |
| --- | --- | --- |
| **Starspieler** | 80 % (und 70 % Startelf) | Gesicht der Mannschaft – spielt immer, wenn er fit ist. |
| **Stammspieler** | 62 % | Gehört zur ersten Elf. |
| **Rotationsspieler** | 40 % (bis 1994/95: 30 %) | Spielt regelmäßig im Wechsel. |
| **Einwechselspieler** | 22 % | Kommt oft von der Bank. |
| **Perspektivspieler** | 10 % | Junges Talent bis 21: Einsätze zum Lernen, keine Garantie. |
| **Ersatzspieler** | 6 % | Steht bereit, will aber trotzdem ab und zu ran. |

Die Bankrollen hängen an der Auswechselregel: Bis 1994/95 (zwei Wechsel) gilt für Einwechsel-, Perspektiv- und Ersatzspieler nur 60 % der Werte, ab 2020/21 (fünf Wechsel) 115 %.

### Zugeteilt oder zugesagt
- **Zugeteilt:** Jeder Spieler ohne Absprache bekommt die Rolle, die zum Plan des Trainers passt: Wer in der Startelf steht, die er für einen gesunden Kader aufstellen würde (Formation, Eignung, Meldeliste, Ausländergrenze), ist **Stammspieler** (ragt er klar heraus: **Starspieler**); die ersten Einwechselspieler der Bank – so viele, wie gewechselt werden darf – sind **Einwechselspieler** (junge Talente mit Luft nach oben: **Perspektivspieler**); alle übrigen **Ersatzspieler**. So passt die Erwartung zu den Minuten, die er tatsächlich vergibt. Der Trainer passt die Rolle jeden Monat und zur neuen Saison an; steigt sie, beginnt die Messung neu. Zugeteilte Rollen kosten keine Glaubwürdigkeit.
- **Spielpraxis:** Wer für seine Rolle zu selten spielt, bekommt bei ähnlicher Eignung den Vorzug für die Bank und beim Einwechseln; in entschiedenen Spielen wechselt der Trainer auch einmal eigens dafür ein.
- **Zugesagt:** Vereinbarst du eine Rolle am **Verhandlungstisch** oder im **Spielergespräch**, ist sie ein Versprechen. Am **29. Juni** zählt die Bilanz: erfüllt = Glaubwürdigkeit +2 und Moral +; verfehlt = Glaubwürdigkeit −8, Zufriedenheit und Moral sinken stark, Ehrgeizige wollen weg. Am **2. Januar** erinnert er dich, wenn er unter 80 % der Erwartung liegt. Die Zusage bleibt über die Saison hinaus bestehen, bis du sie im Gespräch änderst oder einen neuen Vertrag schließt.

## Die Rolle am Verhandlungstisch
In jeder Verlängerung und jedem Transfer ist **Rolle im Kader** ein eigener Punkt. Der Spieler fordert eine Rolle und nennt eine Untergrenze. Seine Forderung folgt aus:
- **Konkurrenz auf der Position:** Sind Bessere da, akzeptiert er weniger Spielzeit („Müller und Meier sind stärker – er akzeptiert Rotation“). Ist niemand stärker, sieht er sich in der ersten Elf; ist er klar stärker als der ganze Kader, will er Starspieler sein.
- **Leistung:** Viele Einsätze mit guten Noten geben Selbstvertrauen (eine Stufe mehr); wer mehr gespielt hat als vereinbart, will die nächste Stufe. Schwache Noten machen bescheidener.
- **Charakter und Alter:** Ehrgeizige wollen mehr und bestehen auf ihrer Rolle; Geldorientierten ist die Rolle weniger wichtig; Routiniers ab 32 nehmen weniger hin; Talente bis 19 wollen Chancen, keine Garantie.

Die Rolle wirkt auf das ganze Paket: Eine **größere Rolle** spart Gehalt (bis zwei Stufen; liegt sie weit über seiner Lage, glaubt er es nur bei hoher Glaubwürdigkeit). Eine **kleinere** kostet Aufschlag, **unter seiner Untergrenze** viel. Die alte Zusage „Stammplatz“ steckt jetzt in der Rolle. In der Hebel-Liste links und im Hinweisstreifen steht, warum er welche Rolle fordert.

## Zufriedenheit mit der Rolle
Im **Spielerprofil**, Reiter **Rolle**, siehst du Rolle, Herkunft, Erwartung, Konkurrenz auf der Position, die Zufriedenheit (0–100) mit Gründen, die Spielzeit gegen die Erwartung als Balken, den Wochenverlauf und frühere Saisons. In **Kader › Kader** zeigt die Spalte **Rolle** die Kurzform mit einem Farbkästchen (grün zufrieden, gelb geht so, orange unzufrieden, rot verärgert); **Z** = Zusage.

Die Zufriedenheit folgt jeden Montag ihrem Zielwert:
- **Spielzeit gegen Erwartung** zählt am meisten. Solange er mindestens **85 %** seiner Erwartung spielt, bleibt er zufrieden – unzufrieden wird nur, wer seine Minuten klar nicht bekommt. Bankrollen wissen um ihren Platz (Junge bis 20 sind besonders geduldig) – ganz ohne Einsatz werden aber auch sie unzufrieden. Der **Ersatztorwart** erwartet keine Minuten: Er weiß, dass er nur bei einem Ausfall spielt.
- **Leistung:** Wer selbst schwach spielt, sieht es ein; wer gute Noten hat und trotzdem draußen sitzt, versteht es nicht.
- **Konkurrenz:** Sieht er, dass andere stärker sind, murrt er weniger – bei einer Zusage nur wenig.
- **Charakter:** Ehrgeizige nehmen es sich zu Herzen, Loyale halten mehr aus.

**Folgen:** Die Zufriedenheit mit der Rolle ist ein Faktor der **Moral** (Kabine) und zieht die **Vertragszufriedenheit** langsam mit – das bestimmt, wie gern er verlängert und ob er Angebote anderer Vereine anhört. Lange verärgert und ehrgeizig: Er meldet einen **Wechselwunsch**.

## Über die Rolle sprechen
Im **Spielergespräch** (Kader › Kader oder Kabine) gibt es drei Themen zur Rolle, sie zählen wie jedes Gespräch gegen das Wochenlimit:
- **Größere Rolle zusagen:** nächste Stufe als Zusage.
- **Rolle erklären:** Lage und Konkurrenz offen ansprechen – Loyale und Professionelle nehmen es an, wenn wirklich Bessere da sind.
- **Kleinere Rolle ehrlich ansagen:** eine Stufe runter; eine Zusage entfällt (Glaubwürdigkeit −3 statt −8 für ein gebrochenes Versprechen).

Alle Zusagen an einzelne Spieler stehen zusammen mit den Versprechen vom ersten Training in **Kader › Kabine › Versprechen**.

## KI-Vereine
Andere Vereine führen keine gespeicherten Rollen, rechnen aber vereinfacht mit: Ein Leistungsträger, der laut Lage im Kader Stammspieler wäre, aber kaum spielt und ehrgeizig ist, kommt auf die Transferliste (höchstens einer je Markttag, nicht im Juli/August).

## Jugend- oder Profivertrag
Spieler von **16 bis 18** kannst du wahlweise mit einem **Jugendvertrag** oder einem **Profivertrag** holen (Punkt **Vertragsart** am Verhandlungstisch):
- **Jugendvertrag:** Er kommt in deine eigene Jugend (A- oder B-Jugend nach Alter), bekommt ein Ausbildungsgehalt wie dein eigener Nachwuchs (läuft über den Jugendetat, nicht über das Gehaltsbudget der Profis), keine Prämien, Laufzeit bis zum Ende der A-Jugend.
- **Profivertrag:** Er kommt in den Profikader, mit Rolle und Profigehalt.

Was er will, folgt aus seiner Stärke im Verhältnis zu deinem Kader: Könnte er bei deinen Profis schon mitspielen, oder ist er ein großes, ehrgeiziges Talent, will er **Profi** werden – ein Jugendvertrag wird dann teuer. Säße er bei den Profis nur auf der Tribüne, freut er sich über Spielpraxis in der **Jugend**. Sonst ist ihm beides recht.

### Altersgrenzen
- **Unter 16** ist kein Vertrag möglich.
- **Ab 2001/02** gilt der Minderjährigenschutz des Weltverbands: Ein internationaler Wechsel ist erst mit **18** erlaubt, innerhalb von EU/EWR ab **16**.

Zeigst du auf einen gesperrten Knopf **Verhandeln** oder **Anfragen** (Vereinsprofil › Jugend, Transfermarkt, Spielerpool, Spielerinfo-Box, Rechtsklick-Menü), steht dort der Grund.`,
};
