import { useEffect, useRef, useState } from 'react';
import { Dataset } from '../../data/dataset/schema';
import { Col, Explain, FieldForm, TableEditor } from '../TableEditor';
import { BUILTIN_LEGENDS, LEGEND_COUNTRIES, completeLegends, LEGEND_TYPES, STAR_STEPS, fitPotentialToStars, legendGamePot, starPotRange, type LegendDef } from '../../data/legends';
import { exportStars, importStars, starClubName, starClubOptions } from '../starIo';
import { STAR_EXTRA, STARS_TARGET } from '../../data/starRules';
import { downloadText } from '../csv';
import { ALL_POSITIONS } from '../../types';
import { PhotoGallery, PhotoRightsNote } from '../PhotoGallery';
import { legendPhotoSet } from './Photos';
import { PortraitEditor } from '../PortraitEditor';
import { FACE_OPTIONS } from '../../data/faceGroups';
import { LegendCareer } from './LegendCareer';

// =============================================================================
// STARSPIELER der Fußballgeschichte (Datensatz-Feld `legendsV2`, früher „Ausnahmetalente“).
// Liste links, alle Werte des gewählten Eintrags rechts (Charakter, verdeckte Körper-/Entwicklungswerte,
// Persönlichkeit). Datenformat unverändert: alle Zahlen liegen weiter im Feld `hidden`.
// =============================================================================
type P = { ds: Dataset; onChange: () => void };

const opt = (xs: string[]) => xs.map((x) => ({ value: x, label: x }));
const COUNTRY_OPTS = Object.entries(LEGEND_COUNTRIES).map(([value, label]) => ({ value, label: `${label} (${value})` }));
const POS_OPTS = opt(ALL_POSITIONS as string[]);
const STAR_OPTS = STAR_STEPS.map((x) => ({ value: String(x), label: `${String(x).replace('.', ',')} ★` }));
const starLabel = (x: number) => String(x).replace('.', ',');
/** Spannen der Sterne für die Erklärung (aus `STAR_POT`, nie doppelt gepflegt). */
const STAR_TEXT = [1, 2, 3, 3.5, 4, 4.5, 5].map((x) => { const [lo, hi] = starPotRange(x); return `${starLabel(x)} ★ = ${lo}–${hi}`; }).join(', ');
/** Datalist aller Vereine für das Feld „Startverein“ (Heimatland zuerst). */
export const STAR_CLUB_LIST = 'ed-star-clubs';

/** Vereine des Datensatzes, in denen ein Talent dieses Landes aufwachsen kann. */
export function clubsForCountry(ds: Dataset, country: string): { value: string; label: string }[] {
  const c = ds.clubs;
  const west = [...c.tier1, ...c.secondNord, ...c.secondSued];
  // Alle Talente erscheinen in der Spielerliga – deshalb für jedes Land die Vereine wählbar.
  const list = country === 'DDR' ? [...c.ddrOberliga, ...c.ddrLiga, ...west] : west;
  return list.map((x) => ({ value: x.id, label: x.name }));
}

export function LegendsSection({ ds, onChange }: P) {
  if (!Array.isArray(ds.legendsV2)) ds.legendsV2 = JSON.parse(JSON.stringify(BUILTIN_LEGENDS));
  const rows = ds.legendsV2!;
  // Ältere Datensätze ohne Sterne/Laufbahnen: aus der eingebauten Liste ergänzen (sonst „–“ und keine Laufbahn).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (completeLegends(rows)) onChange(); }, [rows]);
  const [sel, setSel] = useState<number | null>(rows.length ? 0 : null);
  const cur = sel != null ? rows[sel] : undefined;
  // Sterne als Zahl speichern; Potenzial folgt in die Spanne der Sterne (types.ts `fitPotentialToStars`).
  const changed = () => { for (const l of rows) { if (typeof l.stars === 'string') l.stars = Number(l.stars); if (l.stars != null) fitPotentialToStars(l); } onChange(); };
  const cols: Col[] = [
    { key: 'firstName', label: 'Vorname', width: 110 }, { key: 'lastName', label: 'Nachname', width: 140 },
    { key: 'birth', label: 'Geburt', width: 100, hint: 'JJJJ-MM-TT – sortiert nach Jahrgang' },
    { key: 'country', label: 'Land', type: 'select', options: COUNTRY_OPTS, width: 170 },
    { key: 'pos', label: 'Pos.', type: 'select', options: POS_OPTS, width: 66 },
    { key: 'stars', label: 'Sterne', type: 'select', options: STAR_OPTS, width: 92, hint: 'legt das Potenzial zum Karrierestart fest; 5 = Jahrhunderttalent' },
    { key: 'club', label: 'Startverein', optional: true, width: 150, listId: STAR_CLUB_LIST, placeholder: (r) => ((r as unknown as LegendDef).career?.length ? 'nach Laufbahn' : 'nach Regeln') , hint: 'Vereins-ID (Vorschläge beim Tippen); leer = Verein der Laufbahn zum Startjahr, ohne Laufbahn nach den Regeln im Heimatland' },
    { key: 'face', label: 'Ethnie', type: 'select', options: FACE_OPTIONS, optional: true, emptyLabel: 'automatisch', width: 120 },
  ];
  const make = (): LegendDef => ({
    id: `talent${rows.length + 1}`, firstName: 'Vorname', lastName: 'Nachname', birth: '2010-01-01', country: 'GER', pos: 'ZM',
    foot: 'right', type: 'regisseur', potential: 86, stars: 3.5, height: 180, maturity: 0, longevity: 0,
    hidden: { consistency: 75, nerves: 75, injury: 25, tempo: 70, professionalism: 80, ambition: 80, adaptability: 70 },
    persona: { loyalitaet: 55, geld: 50, heimat: 55, abenteuer: 50, rampenlicht: 50, familie: 50 },
  });
  return (
    <div className="ed-section">
      <Explain>Starspieler der Fußballgeschichte und eigene Starspieler (beliebig viele über „Hinzufügen“) erscheinen in jedem neuen Spielstand (Option beim Spielstart, Standard an) – still, ohne Nachricht oder Markierung. Dazu entstehen in jedem Jahrgang weltweit zufällige Starspieler. Unter <b>Erscheinen</b> legst du Jahr, Verein und Bedingungen fest (z. B. nur bei Ansehen ≥ 80, sonst zufällig). Mit 15 tauchen sie in der Jugend eines Vereins ihres Heimatlandes auf (Spieler aus Übersee wachsen unsichtbar auf und wechseln im üblichen Alter nach Europa), ältere spielen beim Spielstart schon bei passenden Vereinen. <b>Verein leer</b> = zufällig, Vereine mit besserer Jugendarbeit (meist 1. Liga) sind wahrscheinlicher. Die <b>Sterne</b> (0,5–5, halbe Schritte) legen das Potenzial zum Karrierestart fest ({STAR_TEXT}); <b>5 Sterne</b> = Jahrhunderttalent. Richtwerte nach Ligen: 3,5 ★ gute Erstligaspieler, 3 ★ Stammspieler einer 1. Liga, 2,5 ★ schwächere 1. Liga/Spitze 2. Liga, 2 ★ 2./3. Liga, 1,5 ★ 3./4. Liga, 1 ★ unterste Profi-/Regionalebene, 0,5 ★ Amateure. Unter 2,5 ★ wachsen sie eher bei Vereinen der passenden Ebene auf. Danach entwickelt er sich frei – Auf- und Abwertungen bleiben möglich. <b>Startverein</b> leer = er spielt zum Startjahr beim Verein seiner <b>Laufbahn</b> (die eingebaute Liste hat für jeden Spieler die echte Laufbahn, im Feld steht dann „nach Laufbahn“); ohne Laufbahn erscheint er nach den Regeln in seinem Heimatland. Eigene Stars sind nicht begrenzt – jeder Eintrag erscheint mit seinen Sternen. Je Jahrgang entstehen zusammen mit der Liste rund {STARS_TARGET + STAR_EXTRA[0]} Starspieler: Stehen mehr Einträge eines Geburtsjahrgangs in der Liste, kommen entsprechend weniger zufällige dazu. Über <b>Exportieren/Importieren</b> lässt sich die ganze Liste als Datei weitergeben (wahlweise mit Spielerbildern). Die <b>Charakterwerte</b> (0–100) zeigt das Spielerprofil in fünf Stufen („sehr niedrig“ bis „sehr hoch“), Verletzungsanfälligkeit und Entwicklungstempo bleiben verdeckt (nur Einschätzung). Bitte nur erfundene Namen eintragen.</Explain>
      <StarFileBar ds={ds} onChange={onChange} />
      <BackstoryBar ds={ds} onChange={onChange} />
      <datalist id={STAR_CLUB_LIST}>{starClubOptions(ds, cur?.country ?? 'GER').map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</datalist>
      <div className="ed-split">
        <TableEditor rows={rows} cols={cols} onChange={changed} makeRow={make} selected={sel} onSelect={setSel} searchKeys={['id', 'firstName', 'lastName', 'country', 'club']} csvName="starspieler" pageSize={150} />
        {cur && <LegendForm key={sel} ds={ds} l={cur} onChange={changed} />}
      </div>
    </div>
  );
}

function LegendForm({ ds, l, onChange }: { ds: Dataset; l: LegendDef; onChange: () => void }) {
  if (!l.hidden) l.hidden = { consistency: 70, nerves: 70, injury: 30, tempo: 60, professionalism: 70, ambition: 70, adaptability: 60 };
  const obj = l as unknown as Record<string, unknown>;
  const num = (key: string, label: string, hint?: string, step = 1): Col => ({ key, label, type: 'number', step, hint });
  return (
    <aside className="ed-side ed-legend">
      <div className="ed-side-title">{l.firstName} {l.lastName}</div>
      <div className="ed-sec">Person</div>
      <FieldForm obj={obj} onChange={onChange} cols={[
        { key: 'id', label: 'ID', hint: 'Kleinbuchstaben, Ziffern, _ und -' },
        { key: 'pos2', label: 'Weitere Positionen', type: 'list', hint: 'Komma-getrennt, z. B. DM, IV' },
        { key: 'foot', label: 'Starker Fuß', type: 'select', options: [{ value: 'right', label: 'rechts' }, { value: 'left', label: 'links' }, { value: 'both', label: 'beidfüßig' }] },
        { key: 'type', label: 'Spielertyp', type: 'select', options: LEGEND_TYPES.map((t) => ({ value: t.id, label: t.label })) },
        num('height', 'Größe (cm)'),
        { key: 'parade', label: 'Paradewerte', type: 'list', hint: 'bis zu zwei Fähigkeiten, die 99 erreichen dürfen, Komma-getrennt wie im Profil (z. B. Kopfball, Dribbling); leer = automatisch aus seinen besten Kernwerten. Im Spiel nicht markiert.' },
        { key: 'face', label: 'Ethnie (verdeckt)', type: 'select', options: FACE_OPTIONS, optional: true, emptyLabel: 'automatisch', hint: 'bestimmt nur das Gesicht, nie sichtbar; leer = typisch fürs Land' },
      ]} />
      <div className="ed-sec">Erscheinen</div>
      <FieldForm obj={obj} onChange={onChange} cols={[
        { key: 'spawnYear', label: 'Erscheinungsjahr', type: 'number', optional: true, hint: 'leer = nach Alter (Deutschland ab 15 in der Jugend, Ausland mit 18–27 als Profi); sonst am 1. Juli dieses Jahres – unter 18 in die Jugend, sonst als Profi' },
        { key: 'stars', label: 'Sterne', type: 'select', options: STAR_OPTS, hint: `Potenzial zum Karrierestart ${potText(l)}` },
        { key: 'club', label: 'Startverein', optional: true, listId: STAR_CLUB_LIST, placeholder: (r) => ((r as unknown as LegendDef).career?.length ? 'nach Laufbahn' : 'nach Regeln') , hint: `${clubText(ds, l.club)}Vereins-ID aus der Liste (Heimatland zuerst, auch Auslandsvereine); leer = zufällig nach den Regeln (Jugend nach Ausbildungsqualität, Profis nach Ruf). Spieler aus Übersee wechseln im üblichen Alter dorthin.` },
        { key: 'since', label: 'Im Startverein seit', optional: true, hint: 'JJJJ-MM-TT; nur für Spieler, die schon zum Spielstart bei ihrem Verein spielen – erscheint im Spielerprofil › Historie als Beginn der ersten Station. Leer = passend zum Alter erzeugt.' },
        { key: 'clubIf.minRep', label: 'nur wenn Ansehen ≥', type: 'number', optional: true, hint: 'Ansehen des Vereins 0–100 im Erscheinungsjahr' },
        { key: 'clubIf.maxRep', label: 'nur wenn Ansehen ≤', type: 'number', optional: true },
        { key: 'clubIf.tier1', label: 'nur in der obersten Liga', type: 'bool' },
        { key: 'clubIf.fallback', label: 'Sonst', type: 'select', optional: true, options: [{ value: 'random', label: 'zufälliger Verein' }, { value: 'wait', label: 'ein Jahr warten (bis 23)' }], hint: 'wenn der Verein die Bedingungen nicht erfüllt' },
        { key: 'ownOk', label: 'auch beim Verein des Spielers', type: 'bool', hint: 'sonst nie als Profi zu deinem Verein' },
      ]} />
      <div className="ed-sec">Laufbahn vor dem Spielstart</div>
      <div className="ed-hint">Jede Station = Wechsel zu diesem Verein (Datum, Vereins-ID, Ablöse in Euro wie bei Transfermarkt, Leihe, Vertrag). Beim Spielstart steht er beim Verein seiner Station an diesem Tag – auch bei deinem Verein –, frühere Wechsel stehen in der Historie. Spätere Stationen gelten nicht: ab Spielstart schreibt das Spiel die Geschichte. Verein „-“ = Karriereende. Leer = wie bisher nach den Regeln.</div>
      <LegendCareer ds={ds} l={l} listId={STAR_CLUB_LIST} onChange={onChange} />
      <div className="ed-sec">Karrierekurve</div>
      <FieldForm obj={obj} onChange={onChange} cols={[
        num('maturity', 'Frühreife', '−1 Spätentwickler … +1 früh fertig', 0.1),
        num('longevity', 'Langlebigkeit', '−1 früher Abbau … +1 spielt lange', 0.1),
      ]} />
      <div className="ed-sec">Charakter (0–100)</div>
      <FieldForm obj={obj} onChange={onChange} cols={[
        num('hidden.professionalism', 'Professionalität'), num('hidden.ambition', 'Ehrgeiz'), num('hidden.adaptability', 'Anpassungsfähigkeit'),
        num('hidden.consistency', 'Konstanz'), num('hidden.nerves', 'Nervenstärke'),
      ]} />
      <div className="ed-sec">Körper und Entwicklung (0–100, im Spiel verdeckt)</div>
      <FieldForm obj={obj} onChange={onChange} cols={[
        num('hidden.injury', 'Verletzungsanfälligkeit', 'hoch = anfällig'), num('hidden.tempo', 'Entwicklungstempo'),
      ]} />
      <div className="ed-sec">Persönlichkeit (0–100)</div>
      <FieldForm obj={obj} onChange={onChange} cols={[
        num('persona.loyalitaet', 'Loyalität'), num('persona.geld', 'Geld'), num('persona.heimat', 'Heimatverbundenheit'),
        num('persona.abenteuer', 'Abenteuerlust'), num('persona.rampenlicht', 'Rampenlicht'), num('persona.familie', 'Familie'),
      ]} />
      <div className="ed-sec">Spielerbild (Porträt)</div>
      <PhotoRightsNote />
      <PortraitEditor set={(ds.playerPhotos ?? []).find((x) => x.legendId === l.id)} ensure={() => legendPhotoSet(ds, l.id)} onChange={onChange} />
      <div className="ed-sec">Fotos für Zeitung und Newscenter</div>
      <PhotoGallery set={(ds.playerPhotos ?? []).find((x) => x.legendId === l.id)} onChange={onChange} ensure={() => legendPhotoSet(ds, l.id)} />
    </aside>
  );
}

/** Name des gewählten Startvereins (immer der aktuelle Name aus dem Datensatz). */
function clubText(ds: Dataset, id?: string): string {
  if (!id) return '';
  const n = starClubName(ds, id);
  return n ? `Gewählt: ${n}. ` : `Unbekannte Vereins-ID „${id}“. `;
}

/** Potenzial-Spanne der Sterne und aktueller Wert (Spielskala). */
function potText(l: LegendDef): string {
  if (l.stars == null) return `${legendGamePot(l)}`;
  const [lo, hi] = starPotRange(l.stars);
  return `${lo}–${hi} (dieser Eintrag ${legendGamePot(l)})`;
}

/** Export/Import der ganzen Starspieler-Liste als Datei (Community-Datenbanken). */
function StarFileBar({ ds, onChange }: P) {
  const [photos, setPhotos] = useState(true);
  const [note, setNote] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const mode = useRef<'merge' | 'replace'>('merge');
  const doExport = () => {
    const f = exportStars(ds, photos, new Date().toISOString().slice(0, 10));
    downloadText('starspieler.json', JSON.stringify(f, null, 1), 'application/json;charset=utf-8');
    setNote(`${f.legends.length} Starspieler exportiert${f.photos?.length ? `, ${f.photos.length} mit Bildern` : ''}.`);
  };
  const doImport = async (file?: File) => {
    if (!file) return;
    const r = importStars(ds, await file.text(), mode.current === 'replace');
    setNote(r.ok ? `Import: ${r.added} neu, ${r.replaced} ersetzt${r.skipped ? `, ${r.skipped} unvollständig übersprungen` : ''}${r.photos ? `, ${r.photos} mit Bildern` : ''}.` : r.error ?? 'Import fehlgeschlagen.');
    if (r.ok) onChange();
  };
  const open = (m: 'merge' | 'replace') => { mode.current = m; ref.current?.click(); };
  return (
    <div className="ed-table-bar ed-starfile" data-act="star-file">
      <b>Starspieler-Datenbank</b>
      <button className="ed-btn" data-act="star-export" onClick={doExport} title="Ganze Liste als Datei (Format fm1975-starspieler)">Exportieren</button>
      <label className="ed-check"><input type="checkbox" checked={photos} onChange={(e) => setPhotos(e.target.checked)} /> mit Spielerbildern</label>
      <button className="ed-btn" data-act="star-import" onClick={() => open('merge')} title="Gleiche ID wird ersetzt, neue Einträge angehängt">Importieren (ergänzen)</button>
      <button className="ed-btn" data-act="star-replace" onClick={() => open('replace')} title="Die ganze Liste durch die Datei ersetzen">Importieren (ersetzen)</button>
      <input ref={ref} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void doImport(f); }} />
      {note && <span className="ed-count">{note}</span>}
    </div>
  );
}

/** Regler der erzeugten Vorgeschichte aller übrigen Spieler (Datensatz-Feld `backstory`, game/backstory.ts). */
function BackstoryBar({ ds, onChange }: P) {
  const obj = (ds.backstory ??= {}) as unknown as Record<string, unknown>;
  return (
    <details className="ed-backstory" data-act="backstory">
      <summary>Vorgeschichte der übrigen Spieler</summary>
      <div className="ed-hint">Spieler ohne eingetragene Laufbahn bekommen beim Spielstart frühere Vereine, Wechsel und Ablösen passend zu Alter, Stärke und Herkunft (Eigengewächse nicht). Leer = Standard.</div>
      <FieldForm obj={obj} onChange={onChange} cols={[
        { key: 'off', label: 'keine Vorgeschichte erzeugen', type: 'bool' },
        { key: 'moveEvery', label: 'Jahre je Station', type: 'number', optional: true, step: 0.5, hint: 'Schnitt, Standard 4 (1,5–12)' },
        { key: 'freeShare', label: 'ablösefrei vor 1995', type: 'number', optional: true, step: 0.05, hint: 'Anteil 0–1, Standard 0,25' },
        { key: 'freeShareBosman', label: 'ablösefrei ab 1995', type: 'number', optional: true, step: 0.05, hint: 'Anteil 0–1, Standard 0,4 (Bosman-Urteil)' },
      ]} />
    </details>
  );
}
