// =============================================================================
// Begründungen der Auf-/Abwertungen: aus dem Entwicklungs-Protokoll
// (engine/devLog.ts) die tatsächlichen Hauptursachen, nach Gewicht sortiert.
// Nur Ursachen, die in die Rechnung eingegangen sind – keine erfundenen Gründe.
// Schlüssel: alter, abbau, langlebig, training, anlagen, trainer, praxis,
// charakter, umfeld, moral, potenzial, epoche, reife, reifegrad, weltklasse,
// abbau_bremse, abbau_spitze, spezial:<fach>, fokus:<schwerpunkt>, plan,
// foerder, individuell, lager, lager_disziplin, halle, profi_einsatz (game/youthCall.ts), jugend_mittraining (game/youthProTraining.ts), mentor, fleiss, juwel,
// durchbruch, spaetzuender, knick, trainerdecke, trainerniveau, trainer_schub,
// trainer_unter, abbau_trainer (engine/coaching.ts); dazu start (Übertrag) und Hinweise note_*.
// =============================================================================
import type { Player } from '../types';
import type { DevLog, RatingReason } from './devLog';
import { FOCUS_LABEL, type TrainingFocus } from './staffPeople';

const SPEC: Record<string, string> = {
  torwart: 'Torwarttrainer', technik: 'Techniktrainer', taktik: 'Taktiktrainer', athletik: 'Athletiktrainer',
  mental: 'Mentaltrainer', allround: 'Spezialtrainer', jugend: 'Jugendtrainer',
};

/**
 * Bremsen: Ursachen, die nur das Wachstum verlangsamen (Nähe zum Potenzial,
 * Weltklasse, Reifegrad, Decke des Trainerteams) – kein Abzug von der Stärke.
 * Anzeige grau mit eigenem Zeichen statt rotem Minus.
 */
const BRAKE_KEYS = new Set(['potenzial', 'feinschliff', 'weltklasse', 'reifegrad', 'trainerdecke']);
export const isBrake = (r: Pick<RatingReason, 'k' | 'v'>): boolean => r.v < 0 && BRAKE_KEYS.has(r.k.split(':')[0]);
/** Nähe zum Potenzial / Feinschliff – Stärke des Satzes nach der Zahl der Pfeile. */
const potText = (n?: number) => Math.abs(n ?? 0) >= 2
  ? 'kurz vor seinem Potenzial: das Wachstum stockt, die letzten Punkte gibt es nur mit sehr gutem Training und viel Spielpraxis'
  : 'nahe an seinem Potenzial: die letzten Punkte sind die schwersten';

/** Pfeilskala: höchstens so viele Pfeile (Stärkepunkte) je Grund. */
export const MAX_ARROWS = 4;
/** Höchstens so viele Gründe einzeln; der Rest als „kleinere Einflüsse zusammen“. */
const MAX_REASONS = 6;

/**
 * Ganze Stärkepunkte (Pfeile) je Grund aus den Beiträgen `vals` (devPoints): jeder Beitrag
 * mit demselben Maßstab `k` (Anteil der Auszahlung), gerundet, höchstens MAX_ARROWS, nie gegen
 * die Richtung des Beitrags. Danach höchstens ±1 je Grund (größter Rundungsrest zuerst), damit
 * die Summe die Veränderung `target` trifft. Rückgabe: Pfeile und der nicht erklärbare Rest.
 */
/** Werte in ganzen Zehnteln, gerundet nach größtem Rest (Summe = gerundete Summe). */
function toTenths(xs: number[]): number[] {
  const q = xs.map((x) => x * 10);
  const out = q.map(Math.round);
  let diff = Math.round(q.reduce((a, b) => a + b, 0)) - out.reduce((a, b) => a + b, 0);
  const order = q.map((x, i) => i).sort((a, b) => Math.abs(q[b] - out[b]) - Math.abs(q[a] - out[a]));
  for (const i of order) { if (!diff) break; const s = Math.sign(diff); if (Math.sign(q[i] - out[i]) === s) { out[i] += s; diff -= s; } }
  return out;
}

export function arrowsFor(vals: number[], k: number, target: number): { n: number[]; rest: number } {
  const q = vals.map((v) => v * k);
  const n = q.map((x) => Math.max(-MAX_ARROWS, Math.min(MAX_ARROWS, Math.round(x))));
  let diff = target - n.reduce((a, b) => a + b, 0);
  const moved = new Set<number>();
  while (diff !== 0) {
    const s = Math.sign(diff);
    let best = -1, bestR = -Infinity;
    q.forEach((x, i) => {
      if (moved.has(i)) return;
      const next = n[i] + s;
      if (Math.abs(next) > MAX_ARROWS || (next !== 0 && Math.sign(next) !== Math.sign(vals[i]))) return;
      const r = (x - n[i]) * s;
      if (r > bestR) { bestR = r; best = i; }
    });
    // Nur echte Rundungsreste in diese Richtung verschieben – sonst bleibt es ein eigener Rest.
    if (best < 0 || bestR <= 0) break;
    n[best] += s; moved.add(best); diff -= s;
  }
  return { n, rest: diff };
}

const num = (n: number) => Math.round(n).toLocaleString('de-DE');

/** Text einer Ursache je nach Richtung des Beitrags. */
export function reasonText(k: string, v: number, p: Pick<Player, 'age'>, log?: DevLog, year?: number, n?: number): string {
  const up = v > 0;
  const [key, sub] = k.split(':');
  switch (key) {
    case 'alter': {
      // Faktor auf das Grundtraining: jung = lernt schneller, älter = Fortschritte werden kleiner.
      const big = Math.abs(n ?? 0) >= 2;
      if (up) return big ? `Alter ${p.age}: beste Lernjahre, entwickelt sich schnell` : `Alter ${p.age}: junge Spieler lernen schneller`;
      if (p.age <= 24) return big ? `Alter ${p.age}: lernt schon deutlich langsamer als mit 20` : `Alter ${p.age}: lernt etwas langsamer als mit 20`;
      return big ? `Alter ${p.age}: körperlich ausgereift, die Fortschritte werden deutlich kleiner` : `Alter ${p.age}: körperlich ausgereift, die Fortschritte werden kleiner`;
    }
    case 'grundtraining': return log && log.weeks > 0 ? `Training: ${log.weeks} Wochen Einheiten mit der Mannschaft` : 'Training mit der Mannschaft';
    case 'reifung': return 'natürliche Reifung: Körper und Spielverständnis wachsen mit';
    case 'verletzt': return log && log.inj >= 7 ? `${Math.round(log.inj / 7)} Wochen verletzt: Reha statt Training` : 'verletzt: Reha statt Training';
    case 'sonstige': return up ? 'kleinere Einflüsse zusammen' : 'kleinere Bremsen zusammen';
    case 'abbau': return `Alter ${p.age}: natürlicher Abbau`;
    case 'langlebig': return up ? 'robuster Körper: der Abbau setzt später ein' : 'der Körper baut früher ab als bei anderen';
    case 'training': return up ? 'gute Trainingsbedingungen' : 'schwache Trainingsbedingungen';
    case 'anlagen': return up ? 'gute Trainingsanlagen' : 'einfache Trainingsanlagen';
    case 'trainer': return up ? 'starkes Trainerteam' : 'Trainerteam lückenhaft oder zu schwach: Cheftrainer oder Co-Trainer fehlen';
    case 'praxis': {
      const min = log ? num(log.min) : '';
      const res = log && log.res >= 45 ? `, dazu ${num(log.res)} min in der zweiten Mannschaft` : '';
      const inj = log && log.inj >= 14 ? `, ${Math.round(log.inj / 7)} Wochen verletzt` : '';
      if (up) return log ? `viele Einsatzminuten (${min} min${res})` : 'viel Spielpraxis';
      return log ? `kaum Spielpraxis (${min} min${res}${inj})` : 'kaum Spielpraxis';
    }
    case 'charakter': return up ? 'professionelle Einstellung und Ehrgeiz' : 'mangelnde Professionalität';
    case 'tempo': return up ? 'lernt schnell' : 'lernt langsam';
    case 'umfeld': return up ? 'ruhiges, erfolgreiches Umfeld' : 'Unruhe im Verein';
    case 'moral': return up ? 'gute Moral' : 'schlechte Moral';
    case 'potenzial': return Math.abs(n ?? 0) >= 2 ? 'nahe an seinem Leistungsvermögen: das Wachstum stockt' : 'nähert sich seinem Leistungsvermögen: die letzten Punkte sind die schwersten';
    case 'besetzung': return up ? 'Trainerteam vollständig besetzt' : 'Cheftrainer oder Co-Trainer fehlen: das Training leidet';
    case 'talentfoerderer': return 'ein Talentförderer im Trainerteam kümmert sich um die Jungen';
    case 'trainerdecke': return 'das Trainerteam ist zu schwach für sein Potenzial: die letzten Schritte bleiben aus';
    case 'trainerniveau': return up ? 'lernt viel von einem Trainerteam, das klar über seinem Niveau arbeitet' : 'das Trainerteam kann ihm kaum noch etwas beibringen';
    case 'trainer_schub': return 'Schub durch die Arbeit mit dem Trainerteam';
    case 'trainer_unter': return 'unterfordert: kein Trainer auf seinem Niveau';
    case 'abbau_trainer': return up ? 'das Trainerteam hält ihn länger auf der Höhe' : 'schwaches Trainerteam: der Abbau geht schneller';
    case 'epoche': return up ? 'moderne Sportwissenschaft' : `Trainingslehre ${year ?? ''}: Sportwissenschaft noch in den Anfängen`.replace('  ', ' ');
    case 'reife':
      if (p.age <= 22) return up ? 'Frühentwickler: wächst in jungen Jahren schnell' : 'Spätentwickler: der Schub kommt erst später';
      return up ? 'Spätentwickler: holt jetzt auf' : 'früh gereift: viel ist schon erreicht';
    case 'reifegrad': return Math.abs(n ?? 0) >= 2 ? 'für sein Alter schon sehr weit: wächst vorerst deutlich langsamer' : 'für sein Alter schon weit: wächst vorerst langsamer';
    case 'weltklasse': return 'Weltklasse-Niveau: jeder weitere Punkt ist schwer';
    case 'feinschliff': return potText(n);
    case 'abbau_bremse': return up ? 'gutes Training und Professionalität bremsen den Abbau' : 'schwaches Training beschleunigt den Abbau';
    case 'abbau_spitze': return up ? 'wenig Konkurrenz an der Spitze: hält sich länger' : 'großer Konkurrenzdruck an der Spitze';
    case 'spezial': return up ? `${SPEC[sub] ?? 'Spezialtrainer'} im Trainerteam` : 'Spezialtrainer';
    case 'fokus': return `Trainingsschwerpunkt ${FOCUS_LABEL[sub as TrainingFocus] ?? sub}`;
    case 'plan': return up ? 'Trainingsplan mit vielen Entwicklungseinheiten' : 'Trainingsplan mit wenig Entwicklungsinhalten';
    case 'foerder': return up ? 'Förderspieler: das Trainerteam kümmert sich besonders' : 'kein Förderspieler: die Förderung anderer bindet Trainer';
    case 'individuell': return up ? 'individuelle Betreuung' : 'wenig individuelle Betreuung';
    case 'lager': return 'Trainingslager';
    case 'lager_disziplin': return 'Disziplinprobleme im Trainingslager';
    case 'halle': return 'Spielpraxis beim Hallenturnier';
    case 'profi_einsatz': return up ? 'Einsätze bei den Profis schon als Jugendspieler' : 'bei den Profis als Jugendspieler überfordert';
    case 'jugend_mittraining': return 'viele Jugendspieler im Profitraining: weniger Zeit für jeden Einzelnen';
    case 'mentor': return 'Extraschichten mit einem Routinier';
    case 'fleiss': return 'Trainingsfleiß: Extraschichten';
    case 'juwel': return 'der Knoten ist geplatzt';
    case 'durchbruch': return 'Durchbruch: die Spielpraxis zahlt sich aus';
    case 'spaetzuender': return 'Spätzünder: neuer Ehrgeiz';
    case 'knick': return 'Leistungsknick nach schwerer Verletzung oder Überlastung';
    case 'start':
      return log?.partial ? 'Entwicklung vor Beginn der Aufzeichnung (ohne Einzelnachweis)'
        : up ? 'Übertrag aus der letzten Bewertung' : 'offener Abbau aus der letzten Bewertung';
    default: return k;
  }
}

export interface PayoutInfo {
  change: number;
  /** Verfügbare Punkte vor der Auszahlung (start + Σ parts). */
  pts: number;
  /** Rest nach der Auszahlung. */
  rest: number;
  /** Begrenzung, die gegriffen hat. */
  capped?: 'max' | 'pot' | 'coach' | null;
  cap: number;
  /** Die Unschärfe der Bewertung hat den Ausschlag gegeben. */
  close?: boolean;
  /** Durchbruch, Juwel … (nur Anzeige). */
  tag?: string;
}

/**
 * Hauptursachen einer Bewertung. Ohne (vollständiges) Protokoll eine
 * allgemeine Begründung (generic = true).
 */
export function explainRating(p: Player, log: DevLog | undefined, info: PayoutInfo, year: number): { reasons: RatingReason[]; generic: boolean } {
  const notes: RatingReason[] = [];
  if (info.capped === 'pot') notes.push({ k: 'note_pot', v: 0, text: 'an der Grenze seines Potenzials angekommen' });
  if (info.capped === 'coach') notes.push({ k: 'note_coach', v: 0, text: 'mehr ist mit diesem Trainerteam nicht drin – ihm fehlt ein Trainer auf seinem Niveau' });
  if (info.capped === 'max') notes.push({ k: 'note_max', v: 0, text: `mehr als ${info.cap} Punkte auf einmal gibt es in dieser Runde nicht` });
  if (info.close) notes.push({ k: 'note_close', v: 0, text: 'knappe Entscheidung des Trainerteams' });
  if (info.rest >= 0.8 && info.change >= 0) notes.push({ k: 'note_rest', v: 0, text: 'weitere Fortschritte zeichnen sich ab' });
  if (info.rest <= -0.8 && info.change <= 0) notes.push({ k: 'note_rest', v: 0, text: 'der Abbau setzt sich fort' });

  if (!log || (log.partial && Math.abs(log.start) > Math.abs(info.pts - log.start))) {
    const reasons: RatingReason[] = [];
    if (p.age >= 29 && info.change < 0) reasons.push({ k: 'abbau', v: -1, n: info.change, s: info.change, text: reasonText('abbau', -1, p) });
    else if (info.change > 0) reasons.push({ k: 'grundtraining', v: 1, n: info.change, s: info.change, text: reasonText('grundtraining', 1, p) });
    reasons.push({ k: 'generic', v: 0, text: 'Entwicklung aus Alter, Training und Spielpraxis seit der letzten Bewertung (noch ohne Einzelnachweis)' });
    return { reasons: [...reasons, ...notes], generic: true };
  }
  // Geburtstag in der Periode: Aufbau- und Abbau-Wochen zu einer Altersursache zusammenfassen.
  const parts = { ...log.parts };
  // Ältere Protokolle buchten die ganze Grundrate des Wachstums auf „alter“: das ist Trainingsarbeit.
  // (Neu ist „alter“ beim Wachstum nur der Faktor – positiv höchstens bis 20. Wer in der Periode 21 wurde,
  // bekommt die Wochen mit 20 als Training gutgeschrieben: „Alter 21: lernt schneller“ wäre falsch.)
  if ((parts.alter ?? 0) > 0 && p.age > 20) { parts.grundtraining = (parts.grundtraining ?? 0) + parts.alter; delete parts.alter; }
  if (parts.alter != null && parts.abbau != null) {
    const net = parts.alter + parts.abbau;
    delete parts.alter; delete parts.abbau;
    parts[net >= 0 ? 'alter' : 'abbau'] = net;
  }
  // Nähe zum Potenzial und Feinschliff sagen fast dasselbe: eine Zeile.
  const potMerged = parts.potenzial != null && parts.feinschliff != null;
  if (potMerged) { parts.potenzial += parts.feinschliff; delete parts.feinschliff; }
  const all: RatingReason[] = Object.entries(parts)
    .filter(([, v]) => Math.abs(v) >= 0.05)
    .map(([k, v]) => ({ k, v, text: '' }));
  if (Math.abs(log.start) >= 0.3) all.push({ k: 'start', v: log.start, text: '' });
  // Pfeile: alle Gründe mit demselben Maßstab (ausgezahlter Anteil der Punkte), Summe = Veränderung.
  const share = info.change !== 0 && Math.sign(info.pts) === Math.sign(info.change) && Math.abs(info.pts) >= 0.25
    ? Math.min(1.5, Math.max(0.5, info.change / info.pts)) : info.change === 0 ? 0.7 : 1;
  // Stärkepunkte je Grund (eine Nachkommastelle): Beitrag × Anteil; was übrig bleibt, ist eine eigene Zeile.
  const tenths = toTenths(all.map((r) => r.v * share));
  all.forEach((r, i) => { r.s = tenths[i] / 10; });
  const restS = Math.round(info.change * 10 - tenths.reduce((a, b) => a + b, 0)) / 10;
  // Pfeile aus denselben Punkten – so passen Zahl und Pfeile immer zusammen.
  const { n, rest } = arrowsFor(all.map((r) => r.s!), 1, info.change - Math.round(restS));
  all.forEach((r, i) => { r.n = n[i]; });
  all.sort((a, b) => Math.abs(b.n ?? 0) - Math.abs(a.n ?? 0) || Math.abs(b.s ?? 0) - Math.abs(a.s ?? 0) || Math.abs(b.v) - Math.abs(a.v));
  // Die gewichtigsten Gründe einzeln, der Rest zusammengefasst (Pfeile bleiben in der Summe).
  const keep = all.slice(0, MAX_REASONS), tail = all.slice(MAX_REASONS);
  if (tail.length) {
    const v = tail.reduce((a, r) => a + r.v, 0), nn = tail.reduce((a, r) => a + (r.n ?? 0), 0);
    const ss = Math.round(tail.reduce((a, r) => a + (r.s ?? 0), 0) * 10) / 10;
    if (Math.abs(v) >= 0.05 || nn || ss) keep.push({ k: 'sonstige', v: v || nn, text: '', n: nn, s: ss });
  }
  for (const r of keep) r.text = k2text(r, p, log, year, potMerged);
  // Was die Gründe nicht erklären (Grenze, Höchstwert der Runde, Unschärfe, Rest für später): eigene Zeile.
  const restN = rest + Math.round(restS);
  if (restN || Math.abs(restS) >= 0.05) {
    const toward = Math.sign(restS || restN) !== Math.sign(info.change) || info.change === 0;
    const key = info.capped === 'pot' ? 'note_pot' : info.capped === 'coach' ? 'note_coach' : info.capped === 'max' ? 'note_max' : info.close ? 'note_close' : '';
    const note = notes.find((x) => x.k === key);
    if (note) notes.splice(notes.indexOf(note), 1);
    keep.push({ k: 'auszahlung', v: restS || restN, n: restN, s: restS, text: note?.text ?? (toward ? 'ein Teil der Punkte wird erst in der nächsten Runde ausgezahlt' : 'knappe Entscheidung des Trainerteams') });
  }
  // In Richtung des Ergebnisses zuerst, dann die Gegengründe.
  const dir = Math.sign(info.change);
  const same = keep.filter((r) => dir === 0 || Math.sign(r.v) === dir);
  const other = keep.filter((r) => dir !== 0 && Math.sign(r.v) !== dir);
  const top = keep;
  // ±0 trotz Wachstum: sagen, dass es noch kein ganzer Punkt war und der Rest bleibt.
  if (info.change === 0 && info.pts > 0 && info.rest > 0 && info.rest < 0.8 && !info.capped) {
    const braked = top.some(isBrake);
    notes.push({ k: 'note_zero', v: 0, text: braked
      ? 'Wachstum fast ganz gebremst: noch kein ganzer Punkt, der Rest zählt in der nächsten Runde'
      : 'noch kein ganzer Punkt: der Rest zählt in der nächsten Runde' });
  }
  return { reasons: [...same, ...other, ...notes], generic: false };
}

function k2text(r: RatingReason, p: Player, log: DevLog, year: number, potMerged: boolean): string {
  if (r.k === 'potenzial' && potMerged) return potText(r.n);
  return reasonText(r.k, r.v, p, log, year, r.n);
}
