// =============================================================================
// Ticker-Szenen (Wunsch Pascal 7.12.2026): Jede begonnene Szene endet sichtbar.
// Viele Live-Spiele aus allen Epochen erzählen und prüfen:
//  - jede eröffnete Szene (Ecke, Freistoß, Elfmeter, Aufbau) hat danach eine Abschlusszeile
//  - eine Ecke steht nie allein im Block, Standard + Ausgang bilden einen Block
//  - keine Aufwärmen-Zeile (für keine Seite)
//  - Chancen sind ausführlich: im Schnitt mindestens 3 Zeilen je Chancen-Block
//  - keine nichtssagenden Füllsätze (Wunsch Pascal 7.12.2026): jede Zeile der ruhigen Phasen
//    (Taktik tac_*, Rollen role_*, Spielfluss flow_*) nennt einen Spieler und einen Ausgang
//   npm run test:tickerscenes        GAMES=… Spiele je Epoche (Standard 12)
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { leagueClubs } from '../src/game/season';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { Narrator, plainText, type Line } from '../src/data/ticker/narrator';
import { TACTIC_TEXT } from '../src/data/ticker/tactics';
import { ROLE_TEXT } from '../src/data/ticker/roles';
import { AMBIENCE } from '../src/data/ticker/ambience';

const GAMES = Number(process.env.GAMES ?? 12);
const YEARS = [1975, 1990, 2005, 2025];
const g = createNewGame({ managedClubId: 'mgl', manager: { name: 'S', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300 });
const clubs = leagueClubs(g);

let errors = 0;

// --- Füllsätze: Handelnder + Ausgang je Zeile ----------------------------------
/** Gezählte Aktionen (Ecke, Schuss, Abseits, Foul/Freistoß, Parade, Karte) gehören nur in ihre eigenen Ereignisse. */
const CLAIM = /Ecke|Eckball|Eckstoß|Abseits|Fahne|[Ff]oul|Freistoß|Schuss|Schüsse|schießt|zieht .*\bab\b|über das Tor|über die Latte|\bhält\b|Parade|gelegt|ein Bein|Gelb|Karte/;
const ACTOR = /\{(p|d|k|k_t)\}/;
const OUTCOME = /Ball|Einwurf|Abstoß|Ecke|Eckball|[Ss]eitenaus|Toraus|\bins Aus|im Aus|abgefangen|fängt|fangen|klärt|geklärt|blockt|geblockt|gewinnt|verliert|erobert|köpft|Kopfball|hält|vorbei|über das Tor|über die Latte|Schiedsrichterball|ermahnt|Ermahnung|zurück|spitzelt|grätscht|faustet|abgefälscht|Tribüne|kommt an|nimmt ihn|Grätsche|läuft .*ab\b|ins Leere|Fahne|drüber|landet|foulen|Fehlpass|Pass ab\b|wirft sich|Schuss|Flanke|zu hoch|zu lang|zu weit|zu steil|ist schneller|ungestört ab/;
let fillers = 0;
for (const [src, gram] of [['tactics', TACTIC_TEXT], ['roles', ROLE_TEXT], ['ambience', AMBIENCE]] as const) {
  for (const [key, list] of Object.entries(gram)) {
    if (!/^(tac_|role_|flow_)/.test(key)) continue;
    for (const raw of list as string[]) {
      // Statistik = Ticker (test:tickerstats): Ruhige-Phasen-Zeilen dürfen keine gezählte Aktion behaupten
      if (CLAIM.test(raw)) { fillers++; if (fillers <= 120) console.log(`BEHAUPTET GEZÄHLTE AKTION (${src}.${key}): ${raw}`); continue; }
      if (ACTOR.test(raw) && OUTCOME.test(raw)) continue;
      fillers++;
      if (fillers <= 120) console.log(`FÜLLSATZ (${src}.${key}): ${raw}`);
    }
  }
}
if (fillers) { errors += fillers; console.log(`${fillers} Zeilen ohne Spieler oder Ausgang`); }
const fail = (msg: string, block: Line[]) => {
  if (++errors <= 12) console.log(`FEHLER: ${msg}\n${block.map((l) => `   ${l.minute.padStart(5)} ${l.danger ?? ' '} ${l.open ? 'o' : ' '}${l.end ? 'e' : ' '} ${plainText(l.text)}`).join('\n')}`);
};
let scenes = 0, corners = 0, chanceBlocks = 0, chanceLines = 0, singles = 0, blocksTotal = 0;

for (const year of YEARS) {
  setEraYear(year);
  for (let n = 0; n < GAMES; n++) {
    const home = clubs[(n * 3 + year) % clubs.length];
    const away = clubs[(n * 7 + year + 1) % clubs.length];
    if (home === away) continue;
    const human = n % 2 === 0;
    const sim = new MatchSim(home, away, g.players, { year, seed: year * 100 + n, live: true, knockout: n % 5 === 0, humanSides: human ? ['home'] : [], humanClubIds: human ? [home.id] : [] });
    const nar = new Narrator(sim, { mySide: human ? 'home' : null, suspense: n % 3 === 0 });
    const lines: Line[] = [];
    let guard = 0;
    while (!sim.finished && guard++ < 900) lines.push(...nar.narrate(sim.step()));
    // Blöcke wie in der Ereignisliste (TickerList.toBlocks): gleiche Szene/Ereignisnummer hintereinander
    const blocks: Line[][] = [];
    for (const l of lines) {
      const k = l.scene ?? l.seq;
      const last = blocks[blocks.length - 1];
      if (last && k != null && (last[0].scene ?? last[0].seq) === k) last.push(l); else blocks.push([l]);
    }
    for (const b of blocks) {
      blocksTotal++;
      if (b.some((l) => l.evk === 'warmup')) fail('Aufwärmen im Ticker', b);
      const lastOpen = b.map((l) => !!l.open).lastIndexOf(true);
      if (lastOpen >= 0) {
        scenes++;
        if (!b.slice(lastOpen + 1).some((l) => l.end)) fail('Szene ohne Abschluss', b);
      }
      if (b[0].evk === 'corner') {
        corners++;
        if (b.length < 2) fail('Ecke ohne Ausgang', b);
      }
      if (b.some((l) => l.evk === 'chance' && l.danger === 3)) { chanceBlocks++; chanceLines += b.filter((l) => !l.suspense).length; }
      if (b.length === 1 && b[0].danger) singles++;
    }
  }
}

const avg = chanceLines / Math.max(1, chanceBlocks);
console.log(`Szenen ${scenes}, Ecken ${corners}, Chancen-Blöcke ${chanceBlocks} (Ø ${avg.toFixed(2)} Zeilen), Einzeiler mit Stufe ${singles} von ${blocksTotal} Blöcken`);
if (avg < 3) { errors++; console.log(`FEHLER: Chancen zu knapp erzählt (Ø ${avg.toFixed(2)} < 3 Zeilen)`); }
if (!corners) { errors++; console.log('FEHLER: keine Ecke erzählt'); }
console.log(errors ? `${errors} Fehler` : 'OK – jede Szene endet sichtbar');
process.exit(errors ? 1 : 0);
