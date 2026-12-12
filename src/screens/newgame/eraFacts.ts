// =============================================================================
// Neues Spiel – Regeln und Besonderheiten der Epoche zum gewählten Startjahr (Schritt „Epoche“)
// Alle Werte aus den Daten, die das Spiel selbst benutzt (Match-Engine, Meldung, Währung, Chronik).
// =============================================================================
import { countryPointSystem, COUNTRY_BY_CC } from '../../data/world/countries';
import { domesticRulesFor } from '../../data/registrationRules';
import { CURRENCIES } from '../../data/currencies';
import { activeTimeline } from '../../data/timeline';
import { eraImageFile, hasNewGameImage } from '../../data/newgameImages';

export interface EraRule { k: string; label: string; value: string; note: string; changed?: boolean }

/** Währung zum Start plus nächste Umstellung. */
export function currencyFact(cc: string, y: number): { now: string; next: string | null } {
  const eras = CURRENCIES[cc] ?? CURRENCIES.ger;
  const start = `${y}-07-01`;
  let i = 0;
  eras.forEach((e, k) => { if (e.from <= start) i = k; });
  const nxt = eras[i + 1];
  return { now: eras[i].name, next: nxt ? `ab ${nxt.from.slice(0, 4)} ${nxt.name}` : null };
}

const maxSubs = (y: number) => (y < 1995 ? 2 : y < 2020 ? 3 : 5);

function foreignRule(y: number, cc: string): { value: string; note: string } {
  const r = domesticRulesFor(y, cc);
  if (r.matchForeign === 0) return { value: 'keine', note: 'Ausländer spielen nicht in der Liga' };
  if (r.matchForeign != null) {
    const who = r.scope === 'nonEurope' ? 'Nicht-Europäer' : r.scope === 'nonEU' ? 'Spieler ohne EU-Status' : 'Ausländer';
    return { value: `${r.matchForeign} ${who}`, note: 'je Spiel auf dem Spielberichtsbogen' };
  }
  if (r.minNational) return { value: 'frei', note: `mind. ${r.minNational} Einheimische unter Vertrag` };
  if (r.listMax) return { value: 'frei', note: `Meldeliste ${r.listMax} Spieler${r.listLocal ? `, ${r.listLocal[0]} lokal ausgebildet` : ''}` };
  return { value: 'frei', note: 'keine Ausländergrenze' };
}

/** Die wichtigsten Regeln der Saison im Heimatland. */
export function eraRules(y: number, cc: string): EraRule[] {
  const pts3 = countryPointSystem(cc, y) === '3-point';
  const cur = currencyFact(cc, y);
  const fr = foreignRule(y, cc);
  const out: EraRule[] = [
    { k: 'points', label: 'Punkte je Sieg', value: pts3 ? '3' : '2', note: pts3 ? 'Siege zählen mehr als zwei Remis' : 'Ein Remis ist ein halber Sieg' },
    { k: 'subs', label: 'Auswechslungen', value: String(maxSubs(y)), note: y < 1995 ? 'Bank mit wenigen Ersatzleuten' : y < 2020 ? 'seit 1995/96' : 'seit 2020/21, in drei Unterbrechungen' },
    { k: 'foreign', label: 'Ausländerregel', value: fr.value, note: fr.note },
    { k: 'bosman', label: 'Vertragsende', value: y >= 1995 ? 'ablösefrei' : 'mit Ablöse', note: y >= 1995 ? 'Bosman-Urteil: Spieler gehen ohne Ablöse' : 'Auch nach Vertragsende kostet ein Spieler Ablöse' },
    { k: 'backpass', label: 'Rückpass zum Torwart', value: y >= 1992 ? 'verboten' : 'erlaubt', note: y >= 1992 ? 'Torwart darf ihn nicht in die Hand nehmen' : 'Zeitspiel über den Torwart ist üblich' },
    { k: 'money', label: 'Währung', value: cur.now, note: cur.next ?? 'bleibt bis heute' },
  ];
  if (cc === 'ger' || cc === 'gdr') {
    if (y <= 1990) out.push({ k: 'gdr', label: 'Deutschland geteilt', value: cc === 'gdr' ? 'DDR' : 'BRD + DDR', note: y <= 1988 ? 'Keine Wechsel über die Mauer' : 'Mauerfall im November 1989' });
    else if (y <= 1993) out.push({ k: 'gdr', label: 'Ost und West', value: 'vereint', note: 'Ostvereine in der gesamtdeutschen Pyramide' });
  }
  return out;
}

/** Was in den ersten Jahren nach dem Start passiert (Chronik). */
export function comingUp(y: number, n = 4, cc = 'ger'): { year: number; title: string }[] {
  return activeTimeline(cc === 'gdr' ? 'ger' : cc, true).filter((e) => e.year > y && e.year <= y + 12).slice(0, n).map((e) => ({ year: e.year, title: e.title }));
}

/** Abschnitte des Startjahrs, alle 5 Jahre ein Bild (Wunsch Pascal 12.12.2026): Titel, kurzer Text und Bild.
 *  International gehalten – kein Land, keine Landesfahne, keine Währung (das Spiel startet in jedem Land).
 *  Bilder `images/newgame/era-<jahr>.webp`, Startjahre dazwischen nehmen den Abschnitt davor. */
const EPOCH_STAGES: { from: number; label: string; text: string }[] = [
  { from: 1975, label: 'Die Zeit von Libero und Manndeckung', text: 'Libero, Manndeckung und Stehplätze. Trikotwerbung kommt gerade erst auf, Fernsehgeld ist kaum der Rede wert: Ein Verein lebt von seinen Zuschauern, und ein guter Jahrgang aus der eigenen Jugend kann alles verändern.' },
  { from: 1980, label: 'Kraft, Kondition und leere Ränge', text: 'Kraft und Kondition prägen das Spiel, die Ränge leeren sich. Wer jetzt klug wirtschaftet und auf Talente setzt, steht da, wenn das Geld zurückkommt.' },
  { from: 1985, label: 'Das Fernsehen entdeckt den Fußball', text: 'Kameras, Übertragungswagen und die ersten großen Fernsehverträge. Die Einnahmen steigen – und mit ihnen die Gehälter. Wer jetzt plant, profitiert vom Geld, das bald kommt.' },
  { from: 1990, label: 'Grenzen fallen, Regeln ändern sich', text: 'Grenzen öffnen sich, Spieler aus dem Osten wechseln erstmals frei. Bald kommen Rückpassregel und Meisterliga – Torhüter müssen plötzlich mitspielen.' },
  { from: 1995, label: 'Bosman und die Drei-Punkte-Regel', text: 'Bosman und die Drei-Punkte-Regel: Spieler gehen nach Vertragsende ablösefrei, die Kader werden international. Wer Verträge verschlafen lässt, verliert seine Stars umsonst.' },
  { from: 2000, label: 'Fernsehkrise und Leistungszentren', text: 'Fernsehgelder brechen ein, viele Vereine geraten ins Wanken. Wer jetzt in Leistungszentren und eigene Talente investiert, erntet in ein paar Jahren.' },
  { from: 2005, label: 'Neue Arenen und volle Stadien', text: 'Neue Arenen, große Turniere und volle Ränge. Das Spiel wird schneller, die Vermarktung professionell.' },
  { from: 2010, label: 'Gegenpressing und Datenanalyse', text: 'Gegenpressing, Datenanalyse und Fernsehmilliarden. Die Großen werden größer – wer mithalten will, braucht Ideen statt nur Geld.' },
  { from: 2015, label: 'Fernsehmilliarden und Weltstars', text: 'Fernsehverträge in Milliardenhöhe und Fans auf allen Kontinenten. Stars werden zu Weltmarken, die Ablösen explodieren – wer gut einkauft, muss noch besser verkaufen.' },
  { from: 2020, label: 'Fünf Wechsel und volle Terminkalender', text: 'Fünf Wechsel, volle Terminkalender und neue Geldgeber aus aller Welt. Der Abstand zwischen Arm und Reich war nie größer.' },
  { from: 2025, label: 'Daten, Investoren und volle Kalender', text: 'Daten auf jeder Position, Geldgeber aus aller Welt und Spiele fast im Drei-Tage-Takt. Wer seinen Kader klug rotiert, hält die Saison durch.' },
  { from: 2030, label: 'Ein Blick in die Zukunft', text: 'Die Zukunft: Ab hier schreibt deine Spielwelt die Geschichte selbst weiter.' },
];
function stageOf(y: number) {
  let st = EPOCH_STAGES[0];
  for (const e of EPOCH_STAGES) if (y >= e.from) st = e;
  return st;
}
export const epochText = (y: number): string => stageOf(y).text;

/** Titel und Bild des Abschnitts (Platzhalter, wenn das Bild noch fehlt). */
export function epochOf(y: number): { label: string; from: number; image: string | null; file: string } {
  const e = stageOf(y);
  const file = eraImageFile(e.from);
  return { label: e.label, from: e.from, file, image: hasNewGameImage(file) ? `assets/newgame/${file}` : null };
}

export const countryName = (cc: string) => COUNTRY_BY_CC[cc]?.name ?? cc;
