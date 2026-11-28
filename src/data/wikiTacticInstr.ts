// =============================================================================
// Wiki-Artikel „Einzelanweisungen“ und „Gegenspieler im Fokus“ (Wunsch Pascal:
// einfache Sätze). Die Zeilen der Anweisungen kommen direkt aus dem Modell der
// Oberfläche (components/tactics/playerInstructions.ts, instructions.ts), damit
// Wiki und Taktik-Seite nie auseinanderlaufen. Wirkung: engine/match/instr.ts.
// =============================================================================
import type { WikiArticle } from './wiki';
import { OPP_FOCUS } from '../components/tactics/instructions';
import { PI_SECTION_LABEL, PLAYER_INSTRUCTIONS, type PiSection } from '../components/tactics/playerInstructions';
import { GK_PLAY_FROM, ROLE_INSTR } from '../engine/playerInstr';
import { ROLE_BY_ID } from '../engine/tacticRoles';

const rows = (sec: PiSection) => PLAYER_INSTRUCTIONS.filter((d) => d.section === sec)
  .map((d) => `- **${d.label}** (${d.opts.map((o) => o.label).join(' / ')}): ${d.about} ${d.opts.filter((o) => o.v !== 0 || d.key === 'mk').map((o) => `*${o.label}:* ${o.text}`).join(' ')}`).join('\n');
const roleRows = Object.entries(ROLE_INSTR).map(([id, ins]) => {
  const parts = Object.entries(ins).map(([k, v]) => { const d = PLAYER_INSTRUCTIONS.find((x) => x.key === k)!; return `${d.label} ${d.opts.find((o) => o.v === v)?.label ?? ''}`; });
  return `${ROLE_BY_ID[id].label} (${parts.join(', ')})`;
}).join(' · ');

export const PLAYER_INSTR_WIKI: WikiArticle = {
  id: 'player-instructions',
  category: 'tactics',
  title: 'Einzelanweisungen für Spieler',
  keywords: ['einzelanweisung', 'anweisung', 'spieler', 'passspiel', 'dribbling', 'schüsse', 'fernschüsse', 'fernschuss', 'distanzschuss', 'läufe', 'tiefe', 'position', 'anlaufen', 'zweikampf', 'deckung', 'manndeckung', 'riskant', 'frei'],
  body: `Jeder Spieler deiner Startelf kann eigene Anweisungen bekommen. Sie hängen am **Platz in der Formation**, nicht am Spieler: Wer auf dem Platz steht, führt sie aus – auch ein Einwechselspieler.

## So stellst du sie ein
Auf der Taktik-Seite klickst du einen Spieler auf dem Feld an; rechts unter **Anweisungen** stehen seine Rolle und darunter nur die Anweisungen, die für seine Position Sinn ergeben. Ein kleines oranges Eck markiert die Vorgabe seiner Rolle, **Zurücksetzen** stellt alles auf diese Vorgaben zurück. Auf dem Feld zeigen orange Linien, was er tut (siehe *Taktik-Anweisungen & ihre Wirkung*, Abschnitt Zeichensprache). Im laufenden Spiel änderst du sie im Wechsel-Bildschirm unter **Taktik öffnen › Einzelne Spieler** – nur für dieses Spiel.

## Grundsätze
- **Normal heißt: nichts ändert sich.** Ohne Anweisung spielt der Spieler genau wie bisher.
- **Jede Wahl hat einen Nutzen und einen Preis.** Was sich lohnt, hängt von den Fähigkeiten des Spielers ab.
- **Die Wirkung ist klein.** Eine Anweisung verschiebt die Aktionen dieses einen Spielers spürbar, aber sie dreht kein Spiel. Viele passende Anweisungen zusammen ergeben einen Stil.
- **Rollen bleiben.** Die Anweisungen wirken zusätzlich zur Rolle. Manche Rollen bringen eine Vorgabe mit; du kannst sie überschreiben.
- Die Einzelanweisungen gibt es **ab 1975**.

## ${PI_SECTION_LABEL.ball}
${rows('ball')}

### Schüsse oder Fernschüsse?
Das sind zwei verschiedene Dinge:
- **Schüsse** regelt, ob der Spieler **aus guter Lage** selbst abschließt oder auf einen Mitspieler ablegt. *Oft* bringt mehr eigene Schüsse, aber auch schwächere aus bedrängter Lage. *Selten* bringt weniger eigene Schüsse, dafür bessere Chancen für den Nebenmann – wenn die Ablage ankommt.
- **Fernschüsse** regelt, ob er **aus der Distanz** abzieht. Ein Fernschuss geht seltener ins Tor als ein Schuss im Strafraum. *Oft* lohnt sich nur für Spieler mit guter Schusstechnik (Weitschuss) und Schusskraft; bei allen anderen sind es verschenkte Angriffe. *Selten* heißt: Er spielt weiter. Der Angriff kommt dann öfter bis in den Strafraum – oder geht dort gegen eine dichte Abwehr verloren.

Fernschüsse sind **keine Anweisung für die ganze Mannschaft**. Gib sie gezielt den Spielern, die schießen können.

## ${PI_SECTION_LABEL.gegen}
${rows('gegen')}

## Torwart
Für den Torwart gibt es nur zwei Anweisungen:
- **Passspiel:** *Sicher* = flach zum nächsten Verteidiger. *Riskant* = oft weit nach vorn. Das lohnt sich mit gutem Abschlag und einem kopfballstarken Stürmer.
- **Position:** *Auf der Linie* = sicherer bei Distanzschüssen, läuft aber kaum Steilpässe ab. *Mitspielen* = läuft Steilpässe ab und hilft im Aufbau, steht bei Distanzschüssen aber öfter zu weit vor dem Tor. *Mitspielen* gibt es erst mit der Rückpassregel (ab ${GK_PLAY_FROM}).

## Welche Anweisung für welchen Spieler?
- **Passspiel riskant:** gutes Passspiel, Übersicht und Entscheidungen. Sonst gehen viele Bälle verloren.
- **Dribbling oft:** Dribbling, Antritt, Beweglichkeit.
- **Schüsse oft:** sicherer Abschluss und Nervenstärke.
- **Fernschüsse oft:** Weitschuss und Schusskraft.
- **Läufe in die Tiefe oft:** Schnelligkeit und Antritt. Gut gegen eine hoch stehende Abwehr, schlecht gegen die Abseitsfalle.
- **Position frei:** Spieler mit Übersicht und Einfallsreichtum. Hinter ihm muss jemand absichern.
- **Mehr anlaufen:** Ausdauer. Der Spieler wird deutlich schneller müde.
- **Zweikampf hart:** guter Zweikämpfer mit kühlem Kopf. Ein aggressiver Spieler mit Gelb fliegt sonst schnell vom Platz.
- **Deckung Mann:** guter Manndecker (Deckung, Zweikampf). Er nimmt den Gegenspieler auf, der seiner Position am nächsten steht.

## Vorgaben der Rollen
Diese Rollen bringen eine Anweisung mit: ${roleRows}. Wählst du die Rolle, steht die Anweisung schon so. Du kannst sie jederzeit ändern.

## Energie
*Mehr anlaufen*, *Läufe in die Tiefe: oft*, *Position: frei*, *Dribbling: oft* und *Deckung: Mann* kosten Energie. *Weniger anlaufen* und *Position: halten* sparen Energie. Die Kacheln *Aufstellung in Zahlen* links auf der Taktik-Seite rechnen das mit: **Energieverlust** über neunzig Minuten und **Erste müde ab** zeigen, was deine Anweisungen kosten.

## Andere Vereine
Die Trainer der anderen Vereine geben Einzelanweisungen nur über die Rollen ihrer Spieler.

## Speichern
Gespeicherte Taktiken nehmen die Einzelanweisungen mit. Wie die Rollen gelten sie nur für dieselbe Formation.`,
};

export const OPP_FOCUS_WIKI: WikiArticle = {
  id: 'opponent-focus',
  category: 'tactics',
  title: 'Gegenspieler im Fokus',
  keywords: ['fokus', 'gegenspieler', 'sonderbewachung', 'eng decken', 'hart angehen', 'manndecker', 'bewacher', 'kommendes spiel', 'gegner'],
  body: `${OPP_FOCUS.about}

## So geht es
- Schalte links auf der Taktik-Seite auf **Gegen den Ball** und wähle unten einen Feldspieler des **kommenden Gegners** (zuerst seine voraussichtliche Elf). Den Torwart kannst du nicht wählen. Auf dem Feld erscheint er als weißes Fadenkreuz mit Namen und einer Linie zu deinem Bewacher.
- Im laufenden Spiel geht das auch im Wechsel-Bildschirm unter **Taktik öffnen** – dann mit den Gegnern auf dem Platz und nur für dieses Spiel.
- Wähle die Art: ${OPP_FOCUS.modes.map((m) => `**${m.label}**`).join(', ')}.
- Dein **Bewacher** wird automatisch bestimmt: der eigene Spieler, der dem Gegenspieler nach Position am nächsten steht. Gegen einen Mittelstürmer ist das ein Innenverteidiger, gegen einen Rechtsaußen dein Linksverteidiger, gegen einen Spielmacher dein defensiver Mittelfeldspieler. Stehen mehrere zur Wahl, nimmt die Mannschaft den besseren Manndecker.
- Der Fokus gilt **für ein Spiel**. Danach ist er gelöscht. Steht der Spieler nicht im Kader des nächsten Gegners oder spielt er nicht, passiert nichts.

## Die drei Arten
${OPP_FOCUS.modes.map((m) => `- **${m.label}:** ${m.text}`).join('\n')}

## Was es bringt
- **Eng gedeckt** kommt der Gegenspieler seltener an den Ball. Er schießt, dribbelt und passt weniger, ist an weniger Toren beteiligt und bekommt eine schlechtere Note.
- **Hart angegangen** verliert er mehr Zweikämpfe und wird schneller müde. Oft wechselt ihn sein Trainer früher aus.

## Was es kostet
- **Energie:** Dein Bewacher läuft viel und ist früher müde.
- **Raum:** Wer einem Mann folgt, fehlt im Verbund. Die anderen Angreifer des Gegners haben etwas mehr Platz.
- **Fouls und Karten** (nur *Hart angehen* und *Beides*): Dein Bewacher foult öfter und sieht eher Gelb. Ein Bewacher mit Gelb ist ein Risiko.
- **Verletzungen:** Wer hart angegangen wird, verletzt sich etwas leichter. Das bleibt im üblichen Rahmen des Fußballs.

## Wann lohnt es sich?
Der Fokus lohnt sich gegen einen Gegner, der von **einem** überragenden Offensivspieler lebt. Gegen eine ausgeglichene Elf verschenkst du Energie und Raum.

## Auch gegen dich
Trainer anderer Vereine nehmen gelegentlich deinen klar besten Offensivspieler in den Fokus. Defensive Trainer und Kontertrainer tun das öfter, offensive selten. Hast du mehrere gleich starke Angreifer, lohnt es sich für den Gegner nicht.

## Einzelne Manndeckung
Die Einzelanweisung **Deckung: Mann** (siehe *Einzelanweisungen für Spieler*) wirkt ähnlich, aber schwächer und dauerhaft: Der Spieler deckt in jedem Spiel seinen direkten Gegenspieler.`,
};
