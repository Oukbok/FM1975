// =============================================================================
// Neues Spiel – Regeln und Besonderheiten der Epoche zum gewählten Startjahr (Schritt „Epoche“)
// Alle Werte aus den Daten, die das Spiel selbst benutzt (Match-Engine, Meldung, Währung, Chronik).
// =============================================================================
import { countryPointSystem, COUNTRY_BY_CC } from '../../data/world/countries';
import { domesticRulesFor } from '../../data/registrationRules';
import { CURRENCIES } from '../../data/currencies';
import { activeTimeline } from '../../data/timeline';
import { eraFor } from '../../data/briefings/eraTips';
import { ERA_IMAGE_FILES, hasNewGameImage } from '../../data/newgameImages';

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

/** Kurzer Text zur Epoche (eigene Zeilen, keine echten Namen). */
const EPOCH_TEXT: [number, string][] = [
  [1975, 'Libero, Manndeckung und Stehplätze. Trikotwerbung ist neu, Fernsehgeld kaum der Rede wert: Ein Verein lebt von seinen Zuschauern, und ein guter Jahrgang aus der eigenen Jugend kann alles verändern.'],
  [1980, 'Kraft und Kondition prägen das Spiel, die Ränge leeren sich. Wer jetzt klug wirtschaftet und auf Talente setzt, steht da, wenn das Geld zurückkommt.'],
  [1987, 'Das Privatfernsehen entdeckt den Fußball. Die Einnahmen steigen sprunghaft – und mit ihnen die Gehälter. Im Osten öffnet sich bald die Grenze.'],
  [1992, 'Die Rückpassregel macht das Spiel schneller, der Pokal der Landesmeister wird zur Meisterliga. Torhüter müssen plötzlich mitspielen.'],
  [1995, 'Bosman und die Drei-Punkte-Regel: Spieler gehen nach Vertragsende ablösefrei, die Kader werden international. Wer Verträge verschlafen lässt, verliert seine Stars umsonst.'],
  [2000, 'Euro, Fernsehkrise und Leistungszentren. Ein Medienkonzern bricht weg, viele Vereine geraten ins Wanken – und die Jugendarbeit wird Pflicht.'],
  [2005, 'Neue Arenen, ein Fußballsommer im eigenen Land und volle Stadien. Das Spiel wird schneller, die Vermarktung professionell.'],
  [2011, 'Gegenpressing, Datenanalyse und Fernsehmilliarden. Die Großen werden größer – wer mithalten will, braucht Ideen statt nur Geld.'],
  [2020, 'Fünf Wechsel, volle Terminkalender und neue Geldgeber aus aller Welt. Der Abstand zwischen Arm und Reich war nie größer.'],
  [2030, 'Die Zukunft: Ab hier schreibt deine Spielwelt die Geschichte selbst weiter.'],
];
export function epochText(y: number): string {
  let t = EPOCH_TEXT[0][1];
  for (const [from, txt] of EPOCH_TEXT) if (y >= from) t = txt;
  return t;
}

/** Name der Epoche (wie im Saison-Briefing) und Bild der Epoche (Platzhalter, wenn noch nicht vorhanden). */
export function epochOf(y: number): { label: string; from: number; image: string | null; file: string } {
  const e = eraFor(y);
  const file = ERA_IMAGE_FILES[e.from] ?? `era-${e.from}.webp`;
  return { label: e.label, from: e.from, file, image: hasNewGameImage(file) ? `assets/newgame/${file}` : null };
}

export const countryName = (cc: string) => COUNTRY_BY_CC[cc]?.name ?? cc;
