import { useState } from 'react';
import { Dataset, FacilityData } from '../../data/dataset/schema';
import { LeagueReform, DivisionTarget } from '../../data/reforms';
import { StaffRole } from '../../data/staff';
import { MarketingArea } from '../../data/marketing';
import { TimelineEvent } from '../../data/timeline';
import { JsonBlock } from '../JsonBlock';
import { Col, Explain, TableEditor } from '../TableEditor';
import { RecordPage } from '../RecordPage';
import { LEAGUE_GROUP, STAFF_GROUP } from '../../data/dataset/english';

// =============================================================================
// REGELN & EPOCHEN: Chronik, Ligen/Reformen, Einrichtungen, Mitarbeiter-Rollen,
// Marketing-Kanäle. Jahre steuern, wann etwas kommt oder verschwindet.
// =============================================================================
type P = { ds: Dataset; onChange: () => void };

const TYPE_OPTS = [
  { value: 'rule', label: 'Spielregel' }, { value: 'competition', label: 'Wettbewerb' }, { value: 'law', label: 'Reglement' },
  { value: 'tech', label: 'Technik' }, { value: 'finance', label: 'Finanzen' }, { value: 'reform', label: 'Ligareform' },
];

const typeLabel = (v: string) => TYPE_OPTS.find((o) => o.value === v)?.label ?? v;
const yearSpan = (from?: number, to?: number) => (from && to ? `${from}–${to}` : from ? `ab ${from}` : to ? `bis ${to}` : 'immer');

export function TimelineSection({ ds, onChange }: P) {
  return (
    <RecordPage<TimelineEvent> memoKey="timeline" csvName="timeline" rows={ds.timeline} onChange={onChange} listTitle="Chronik" noun={['Ereignis', 'Ereignisse']}
      idOf={(r) => r.id} titleOf={(r) => r.title} searchOf={(r) => `${r.id} ${r.title} ${r.season} ${r.description}`}
      sortBy={(a, b) => a.year - b.year || a.season.localeCompare(b.season)}
      subOf={(r) => <><span>Saison {r.season}</span><span className="ed-tag">{typeLabel(r.type)}</span>{r.fictional && <span className="ed-tag">fiktiv</span>}</>}
      hint="nach Jahr sortiert"
      listCols={[
        { label: 'Jahr', cls: 'c-y', num: true, render: (r) => r.year },
        { label: 'Ereignis', render: (r) => <span className="ed-nm-t">{r.title}</span> },
        { label: 'Art', cls: 'c-t', render: (r) => <span className="ed-dim">{typeLabel(r.type)}</span> },
      ]}
      explain={<>Meilensteine erscheinen zu Saisonbeginn als Nachricht und in der Chronik. Mit einem <b>Effekt</b> verändern sie das Spiel: Punkteregel umstellen, die Zuschauer anheben oder eine <b>Regeländerung</b> (Wechsel, Nachspielzeit, Zeitstrafe, Kaderkostenquote). „Fiktiv“ markiert erfundene Zukunft (nur mit der Option „Zukünftige Regeländerungen“), „Nur in Ländern“ nationale Ereignisse.</>}
      groups={[
        { title: 'Ereignis', cols: [
          { key: 'title', label: 'Titel' },
          { key: 'season', label: 'Saison', hint: 'z. B. 1995/96' },
          { key: 'year', label: 'Jahr', type: 'number' },
          { key: 'type', label: 'Art', type: 'select', options: TYPE_OPTS },
          { key: 'description', label: 'Beschreibung', type: 'longtext' },
          { key: 'fictional', label: 'Fiktiv (erfundene Zukunft)', type: 'bool' },
          { key: 'countries', label: 'Nur in Ländern', type: 'list', optional: true, hint: 'Länderkürzel mit Komma, z. B. ger, eng; leer = überall' },
        ] },
        { title: 'Wirkung im Spiel', explain: 'Leer = nur Nachricht und Chronik.', cols: [
          { key: 'effect.pointSystem', label: 'Punkteregel', type: 'select', optional: true, emptyLabel: 'unverändert',
            options: [{ value: '2-point', label: '2 Punkte je Sieg' }, { value: '3-point', label: '3 Punkte je Sieg' }] },
          { key: 'effect.unlock', label: 'Schaltet frei', optional: true, hint: 'Feature-Schlüssel, z. B. shirt_sponsorship' },
          { key: 'effect.attendanceBoost', label: 'Zuschauer +', type: 'number', optional: true, step: 0.01, hint: 'Anteil, 0,05 = +5 %' },
        ] },
        { title: 'Regeländerung', explain: 'Gilt ab dieser Saison, bis ein späterer Eintrag den Wert ändert. Fiktive Einträge nur mit „Zukünftige Regeländerungen“.', cols: [
          { key: 'effect.rules.maxSubs', label: 'Auswechslungen', type: 'number', optional: true, hint: 'je Spiel, z. B. 6' },
          { key: 'effect.rules.stoppageExtra', label: 'Nachspielzeit +', type: 'number', optional: true, step: 0.1, hint: 'Minuten je Spiel' },
          { key: 'effect.rules.sinBin', label: 'Zeitstrafen-Anteil', type: 'number', optional: true, step: 0.05, hint: 'Anteil der Gelben, 0,3 = 30 %' },
          { key: 'effect.rules.concussionSub', label: 'Kopfverletzungs-Wechsel extra', type: 'bool' },
          { key: 'effect.rules.goalFactor', label: 'Torgefahr ×', type: 'number', optional: true, step: 0.01, hint: '1,03 = +3 %' },
          { key: 'effect.rules.wageCap', label: 'Kaderkostenquote', type: 'number', optional: true, step: 0.05, hint: '0,7 = 70 % des Umsatzes' },
          { key: 'effect.rules.wageCapScope', label: 'Quote gilt für', type: 'select', optional: true, emptyLabel: 'Europapokal',
            options: [{ value: 'europe', label: 'Europapokal-Teilnehmer' }, { value: 'all', label: 'alle Vereine der Liga' }] },
        ] },
        { title: 'Kennung', cols: [{ key: 'id', label: 'ID', hint: 'Eindeutig; Spielstände merken sich ausgelöste IDs' }] },
      ]}
      makeRow={(): TimelineEvent => ({ id: `ereignis_${ds.timeline.length + 1}`, season: '2030/31', year: 2030, type: 'rule', title: 'Neue Regel', description: '', fictional: true })} />
  );
}

const DIV_COLS: Col[] = [
  { key: 'id', label: 'ID', width: 120 }, { key: 'tier', label: 'Ebene', type: 'number', width: 70 },
  { key: 'group', label: 'Staffel', type: 'select', optional: true, width: 110, csv: LEAGUE_GROUP, options: [
    { value: 'nord', label: 'Nord' }, { value: 'sued', label: 'Süd' }, { value: 'nordost', label: 'Nordost' }, { value: 'west', label: 'West' },
    { value: 'suedwest', label: 'Südwest' }, { value: 'bayern', label: 'Bayern' }] },
  { key: 'name', label: 'Name', width: 180 }, { key: 'teamCount', label: 'Vereine', type: 'number', width: 80, hint: 'gerade Zahl' },
];

export function LeaguesSection({ ds, onChange }: P) {
  const [sel, setSel] = useState<number | null>(null);
  const reform = sel != null ? ds.leagues.reforms[sel] : undefined;
  const fixGroup = (rows: DivisionTarget[]) => { for (const r of rows) if (r.group === undefined) r.group = null; };
  const ch = () => { fixGroup(ds.leagues.base); ds.leagues.reforms.forEach((r) => fixGroup(r.targetStructure)); onChange(); };
  return (
    <div className="ed-section">
      <Explain>Die Ligapyramide zum Start und ihre Reformen. Jede Reform beschreibt die <b>vollständige</b> Struktur ab ihrer Saison. Auf- und Abstiege beim Übergang regelt das Spiel. Die vier eingebauten Reformen (<code>reform-1981-…</code>, <code>-1991-</code>, <code>-1994-</code>, <code>-2008-</code>) haben eigene Übergangsregeln, die über die Reform-ID verknüpft sind – behalte diese IDs, wenn du sie anpasst. Reformen mit eigener ID bauen die Pyramide derzeit noch nicht um (nur normaler Auf- und Abstieg).</Explain>
      <div className="ed-sec">Startstruktur 1975/76</div>
      <TableEditor rows={ds.leagues.base} cols={DIV_COLS} onChange={ch}
        makeRow={(): DivisionTarget => ({ id: 'tier3', tier: 3, group: null, name: '3. Liga', teamCount: 18 })} />
      <div className="ed-sec">Reformen (Zeile wählen, um die Zielstruktur zu bearbeiten)</div>
      <TableEditor rows={ds.leagues.reforms} onChange={ch} selected={sel} onSelect={setSel} searchKeys={['reformId', 'title']}
        cols={[
          { key: 'reformId', label: 'ID', width: 90 }, { key: 'effectiveSeason', label: 'Ab Saison', width: 90 },
          { key: 'title', label: 'Titel', width: 220 }, { key: 'description', label: 'Beschreibung', type: 'longtext', width: 300 },
          { key: 'qualificationRule', label: 'Qualifikation', type: 'longtext', width: 260 },
        ]}
        makeRow={(): LeagueReform => ({ reformId: `reform_${ds.leagues.reforms.length + 1}`, effectiveSeason: '2030/31', title: 'Neue Reform', description: '', affectedTiers: [], qualificationRule: '', targetStructure: ds.leagues.base.map((d) => ({ ...d })) })} />
      {reform && <>
        <div className="ed-sec">Zielstruktur: {reform.title}</div>
        <TableEditor rows={reform.targetStructure} cols={DIV_COLS} onChange={ch}
          makeRow={(): DivisionTarget => ({ id: `div${reform.targetStructure.length + 1}`, tier: 3, group: null, name: 'Neue Liga', teamCount: 18 })} />
        <div className="ed-hint">Betroffene Ebenen (für die Chronik):</div>
        <JsonBlock value={reform.affectedTiers} rows={2} onApply={(v) => { reform.affectedTiers = Array.isArray(v) ? v.map(Number) : []; onChange(); }} />
      </>}
    </div>
  );
}

export function FacilitiesSection({ ds, onChange }: P) {
  return (
    <RecordPage<FacilityData> memoKey="facilities" csvName="facilities" rows={ds.facilities as FacilityData[]} onChange={onChange} listTitle="Einrichtungen" noun={['Einrichtung', 'Einrichtungen']}
      idOf={(r) => r.key} titleOf={(r) => r.name} searchOf={(r) => `${r.key} ${r.name} ${r.desc}`}
      subOf={(r) => <><span>{yearSpan(r.unlockYear, r.obsoleteYear)}</span><span className="ed-tag">{r.key}</span></>}
      hint="Arten fest im Spiel"
      listCols={[
        { label: 'Einrichtung', render: (r) => <span className="ed-nm-t">{r.name}</span> },
        { label: 'Zeitraum', cls: 'c-t', render: (r) => <span className="ed-dim">{yearSpan(r.unlockYear, r.obsoleteYear)}</span> },
        { label: 'Grundpreis', cls: 'c-n', num: true, render: (r) => r.baseCost.toLocaleString('de-DE') },
      ]}
      explain={<>Die Wirkung (Stufen, Effekte) bleibt im Spiel fest. Editierbar sind Name, Beschreibung, Grundpreis (DM-Basis 1975, wächst mit der Teuerung) und die Jahre, ab denen eine Einrichtung baubar ist bzw. nicht mehr ausgebaut werden kann. Neue Arten lassen sich nicht anlegen.</>}
      groups={[
        { title: 'Einrichtung', cols: [
          { key: 'name', label: 'Name' }, { key: 'baseCost', label: 'Grundpreis (DM 1975)', type: 'number' },
          { key: 'desc', label: 'Beschreibung', type: 'longtext' },
        ] },
        { title: 'Zeitraum', cols: [
          { key: 'unlockYear', label: 'Baubar ab Jahr', type: 'number', optional: true, hint: 'leer = von Anfang an' },
          { key: 'obsoleteYear', label: 'Nicht mehr ausbaubar ab', type: 'number', optional: true, hint: 'leer = immer' },
        ] },
      ]} />
  );
}

const STAFF_GROUPS = [
  { value: 'trainer', label: 'Trainerstab' }, { value: 'medical', label: 'Medizin' }, { value: 'scouting', label: 'Scouting' },
  { value: 'media', label: 'Medien' }, { value: 'admin', label: 'Verwaltung' },
];
const COST = ['K1', 'K2', 'K3', 'K4', 'K5'].map((k) => ({ value: k, label: k }));
const groupLabel = (v: string) => STAFF_GROUPS.find((o) => o.value === v)?.label ?? v;

export function StaffSection({ ds, onChange }: P) {
  return (
    <RecordPage<StaffRole> memoKey="staff" csvName="staff-roles" rows={ds.staff} onChange={onChange} listTitle="Mitarbeiter-Rollen" noun={['Rolle', 'Rollen']}
      idOf={(r) => r.id} titleOf={(r) => r.name} searchOf={(r) => `${r.id} ${r.name} ${groupLabel(r.group)}`}
      sortBy={(a, b) => STAFF_GROUPS.findIndex((g) => g.value === a.group) - STAFF_GROUPS.findIndex((g) => g.value === b.group) || a.unlockYear - b.unlockYear}
      subOf={(r) => <><span>{groupLabel(r.group)} · {yearSpan(r.unlockYear, r.obsoleteYear)}</span><span className="ed-tag">{r.costClass}</span></>}
      hint="nach Bereich"
      listCols={[
        { label: 'Rolle', render: (r) => <span className="ed-nm-t">{r.name}</span> },
        { label: 'Bereich', cls: 'c-t', render: (r) => <span className="ed-dim">{groupLabel(r.group)}</span> },
        { label: 'Ab', cls: 'c-y', num: true, render: (r) => r.unlockYear },
      ]}
      explain={<>Ab welchem Jahr eine Rolle anstellbar ist, was sie kostet (Klasse K1 günstig bis K5 teuer) und was sie bewirkt. Die Effektwerte sind Anteile (0,08 = 8 %), werden über alle Mitarbeiter zusammengezählt und gedeckelt.</>}
      groups={[
        { title: 'Rolle', cols: [
          { key: 'name', label: 'Name' },
          { key: 'group', label: 'Bereich', type: 'select', options: STAFF_GROUPS, csv: STAFF_GROUP },
          { key: 'costClass', label: 'Kostenklasse', type: 'select', options: COST },
          { key: 'unlockYear', label: 'Anstellbar ab', type: 'number' },
          { key: 'obsoleteYear', label: 'Nicht mehr ab', type: 'number', optional: true },
          { key: 'effect', label: 'Wirkung (Text im Spiel)', type: 'longtext' },
        ] },
        { title: 'Wirkung im Spiel', explain: 'Leer = keine Wirkung dieser Art.', cols: [
          { key: 'injuryReduction', label: 'Verletzungen −', type: 'number', optional: true, step: 0.01 },
          { key: 'rehabReduction', label: 'Reha-Dauer −', type: 'number', optional: true, step: 0.01 },
          { key: 'recovery', label: 'Regeneration', type: 'number', optional: true, step: 0.1 },
          { key: 'scouting', label: 'Scouting', type: 'number', optional: true, step: 0.01 },
          { key: 'reach', label: 'Reichweite', type: 'number', optional: true, step: 0.01 },
          { key: 'flavor', label: 'Nur Flair (ohne Wirkung)', type: 'bool' },
        ] },
        { title: 'Kennung', cols: [{ key: 'id', label: 'ID' }] },
      ]}
      makeRow={(): StaffRole => ({ id: `rolle_${ds.staff.length + 1}`, name: 'Neue Rolle', group: 'trainer', unlockYear: 2030, costClass: 'K2', effect: '' })} />
  );
}

export function MarketingSection({ ds, onChange }: P) {
  return (
    <RecordPage<MarketingArea> memoKey="marketing" csvName="marketing" rows={ds.marketing} onChange={onChange} listTitle="Marketing-Kanäle" noun={['Kanal', 'Kanäle']}
      idOf={(r) => r.id} titleOf={(r) => r.name} searchOf={(r) => `${r.id} ${r.name} ${r.desc}`}
      sortBy={(a, b) => a.unlockYear - b.unlockYear}
      subOf={(r) => <><span>{yearSpan(r.unlockYear, r.obsoleteYear)}</span><span className="ed-tag">{r.id}</span></>}
      hint="nach Jahr"
      listCols={[
        { label: 'Kanal', render: (r) => <span className="ed-nm-t">{r.name}</span> },
        { label: 'Zeitraum', cls: 'c-t', render: (r) => <span className="ed-dim">{yearSpan(r.unlockYear, r.obsoleteYear)}</span> },
        { label: 'Max.', cls: 'c-y', num: true, render: (r) => r.maxUnits },
      ]}
      explain={<>Je Kanal stellst du Stufen ein (bis <b>Max.</b>) zum Monatspreis je Stufe (DM-Basis 1975). Die Reichweite steigt bis <b>Max. Nutzen</b> (Indexpunkte) mit abnehmendem Ertrag: je höher <b>k</b>, desto schneller ist der Kanal gesättigt.</>}
      groups={[
        { title: 'Kanal', cols: [
          { key: 'name', label: 'Name' },
          { key: 'unlockYear', label: 'Verfügbar ab', type: 'number' },
          { key: 'obsoleteYear', label: 'Nicht mehr ab', type: 'number', optional: true },
          { key: 'desc', label: 'Beschreibung', type: 'longtext' },
        ] },
        { title: 'Wirkung', cols: [
          { key: 'maxUnits', label: 'Max. Stufen', type: 'number' },
          { key: 'costPerUnit', label: 'Preis je Stufe (DM 1975)', type: 'number' },
          { key: 'maxBenefit', label: 'Max. Nutzen', type: 'number' },
          { key: 'k', label: 'Sättigung k', type: 'number', step: 0.01 },
        ] },
        { title: 'Kennung', cols: [{ key: 'id', label: 'ID' }] },
      ]}
      makeRow={(): MarketingArea => ({ id: `kanal_${ds.marketing.length + 1}`, name: 'Neuer Kanal', unlockYear: 2030, desc: '', maxUnits: 5, costPerUnit: 3000, maxBenefit: 15, k: 1 })} />
  );
}
