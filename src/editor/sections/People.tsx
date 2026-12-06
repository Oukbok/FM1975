import { useNavTarget } from '../nav';
import { FACE_OPTIONS } from '../../data/faceGroups';
import { ReactNode, useRef, useState } from 'react';
import Icon from '../../components/Icon';
import { applyCsv, downloadText, toCsv } from '../csv';
import { Dataset, OriginData } from '../../data/dataset/schema';
import { Cell, Col, Explain, FieldForm, SortTh, TableEditor, useSort } from '../TableEditor';
import { NameErasEditor } from './NameEras';
import { TRANSFER_RECORD_RAW } from '../../data/transferRecords';
import { FACE } from '../../data/dataset/english';

// =============================================================================
// ALLGEMEIN, NAMEN, WIRTSCHAFT, GESCHICHTE
// =============================================================================
type P = { ds: Dataset; onChange: () => void };

const FACES: { value: string; label: string }[] = FACE_OPTIONS;

export function NamesSection({ ds, onChange }: P) {
  const target = useNavTarget();
  const [tab, setTab] = useState<'origins' | 'eras' | 'mix' | 'ethnie' | 'blocked'>(target?.tab === 'mix' || target?.tab === 'blocked' ? target.tab : 'origins');
  const n = ds.names;
  return (
    <div className="ed-section">
      <div className="ed-tabs">
        {([['origins', 'Herkünfte'], ['eras', 'Vornamen je Jahrgang'], ['mix', 'Mischung je Jahr'], ['ethnie', 'Ethnie'], ['blocked', 'Gesperrte Namen']] as const).map(([k, l]) =>
          <button key={k} className={`ed-tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === 'origins' && <>
        <Explain>Herkünfte liefern Vor- und Nachnamen, Nationalität und Gesichtstyp der erzeugten Spieler. Namen werden zufällig kombiniert – je mehr Namen, desto vielfältiger. Listen mit Komma trennen.</Explain>
        <TableEditor rows={n.origins} onChange={onChange} searchKeys={['id', 'nationality']}
          cols={[
            { key: 'id', label: 'ID', width: 90 }, { key: 'nationality', label: 'Nation', width: 70, hint: 'Kürzel, z. B. GER' },
            { key: 'face', label: 'Ethnie (Vorgabe)', type: 'select', options: FACES, width: 130, csv: FACE },
            { key: 'first', label: 'Vornamen', type: 'list', width: 380 }, { key: 'last', label: 'Nachnamen', type: 'list', width: 380 },
          ]}
          makeRow={(): OriginData => ({ id: `herkunft${n.origins.length + 1}`, nationality: 'GER', face: 'mitteleuropa', first: [], last: [] })} />
      </>}
      {tab === 'eras' && <NameErasEditor ds={ds} onChange={onChange} />}
      {tab === 'mix' && <MixEditor ds={ds} onChange={onChange} />}
      {tab === 'ethnie' && <FaceMixEditor ds={ds} onChange={onChange} />}
      {tab === 'blocked' && <>
        <Explain>Namenskombinationen, die nie erzeugt werden (z. B. um Ähnlichkeiten mit echten Personen zu vermeiden). Ein Name pro Zeile: „Vorname Nachname“.</Explain>
        <textarea key={n.blocked.length} className="ed-in ed-code" rows={18} defaultValue={n.blocked.join('\n')}
          onBlur={(e) => { n.blocked = e.target.value.split('\n').map((x) => x.trim()).filter(Boolean); onChange(); }} />
      </>}
    </div>
  );
}

function MixEditor({ ds, onChange }: P) {
  const mix = ds.names.mix;
  const fmt = (r: Record<string, number>) => Object.entries(r).map(([k, v]) => `${k}:${v}`).join(', ');
  const parse = (s: string) => Object.fromEntries(s.split(',').map((x) => x.trim().split(':')).filter((p) => p.length === 2 && p[0] && Number.isFinite(Number(p[1]))).map(([k, v]) => [k.trim(), Number(v)]));
  const st = useSort();
  const order = st.sorted(mix.map((_, i) => i), (i, k) => k === 'year' ? mix[i][0] : Object.keys(mix[i][1]).length);
  return (
    <>
      <Explain>Anteile der Herkünfte bei neu erzeugten Spielern, je Stützjahr (<code>herkunft:gewicht</code>). Zwischen den Jahren wird übergeblendet. Die Gewichte müssen nicht 100 ergeben.</Explain>
      <div className="ed-table-scroll">
        <table className="ed-table">
          <thead><tr><SortTh k="year" label="Jahr" sort={st.sort} onSort={st.toggle} style={{ width: 90 }} /><SortTh k="n" label="Gewichte" sort={st.sort} onSort={st.toggle} title="Nach Zahl der Herkünfte sortieren" /><th style={{ width: 40 }} /></tr></thead>
          <tbody>
            {order.map((i) => mix[i]).map((row) => { const i = mix.indexOf(row); return (
              <tr key={`${i}-${row[0]}`}>
                <td><input className="ed-in num" type="number" defaultValue={row[0]} onBlur={(e) => { row[0] = Number(e.target.value); mix.sort((a, b) => a[0] - b[0]); onChange(); }} /></td>
                <td><textarea className="ed-in ed-list" defaultValue={fmt(row[1])} onBlur={(e) => { row[1] = parse(e.target.value); onChange(); }} /></td>
                <td><button className="ed-mini danger" title="Löschen" onClick={() => { mix.splice(i, 1); onChange(); }}>×</button></td>
              </tr>
            ); })}
          </tbody>
        </table>
      </div>
      <div className="ed-row"><button className="ed-btn on" onClick={() => { const last = mix[mix.length - 1]; mix.push([(last?.[0] ?? 2020) + 10, { ...(last?.[1] ?? { ger: 100 }) }]); onChange(); }}>Stützjahr hinzufügen</button></div>
    </>
  );
}

/** Verdeckte Ethnie je Herkunft: Zeilen „Jahr: gruppe gewicht, …“ (Wunsch Pascal). */
function FaceMixEditor({ ds, onChange }: P) {
  const groups = FACES.map((f) => f.value);
  const fmt = (m?: [number, Record<string, number>][]) => (m ?? []).map(([y, r]) => `${y}: ${Object.entries(r).map(([k, v]) => `${k} ${v}`).join(', ')}`).join('\n');
  const parse = (txt: string): [number, Record<string, number>][] | undefined => {
    const rows: [number, Record<string, number>][] = [];
    for (const line of txt.split('\n')) {
      const m = line.match(/^\s*(\d{4})\s*:(.*)$/);
      if (!m) continue;
      const r: Record<string, number> = {};
      for (const part of m[2].split(',')) {
        const [k, v] = part.trim().split(/\s+/);
        if (k && groups.includes(k) && Number.isFinite(Number(v)) && Number(v) > 0) r[k] = Number(v);
      }
      if (Object.keys(r).length) rows.push([Number(m[1]), r]);
    }
    rows.sort((a, b) => a[0] - b[0]);
    return rows.length ? rows : undefined;
  };
  const st = useSort();
  const origins = st.sorted(ds.names.origins, (o, k) => k === 'id' ? o.id : k === 'nat' ? o.nationality : k === 'face' ? o.face : o.faceMix?.length ?? 0);
  return (
    <>
      <Explain>Die <b>Ethnie</b> ist verdeckt: Sie erscheint nie im Spiel und bestimmt nur, welches Gesicht ein Spieler bekommt – unabhängig von seiner Nationalität. So kann ein Engländer schwarz sein. Je Herkunft eine Zeile pro Stützjahr (Jahr, in dem die Spieler etwa 20 sind): <code>2025: mitteleuropa 60, westafrika 34</code>. Dazwischen wird übergeblendet. Leer = immer die Vorgabe der Herkunft. Gruppen: {groups.join(', ')}. Weicht die Ethnie eines neuen Spielers von der Vorgabe seiner Herkunft ab, passt sein Name dazu (Nachname aus einer Herkunft dieser Ethnie, Vorname je nach Jahrgang aus dem Land oder der Familie). Je Spieler legst du die Ethnie unter <b>Ausnahmetalente</b> bzw. <b>Spielerbilder &amp; Fotos</b> fest.</Explain>
      <div className="ed-table-scroll">
        <table className="ed-table">
          <thead><tr>
            <SortTh k="id" label="Herkunft" sort={st.sort} onSort={st.toggle} style={{ width: 110 }} />
            <SortTh k="nat" label="Nation" sort={st.sort} onSort={st.toggle} style={{ width: 70 }} />
            <SortTh k="face" label="Vorgabe" sort={st.sort} onSort={st.toggle} style={{ width: 120 }} />
            <SortTh k="mix" label="Anteile je Stützjahr" sort={st.sort} onSort={st.toggle} title="Nach Zahl der Stützjahre sortieren" />
          </tr></thead>
          <tbody>
            {origins.map((o) => (
              <tr key={o.id}>
                <td>{o.id}</td><td>{o.nationality}</td><td>{o.face}</td>
                <td><textarea className="ed-in ed-list" rows={Math.max(1, o.faceMix?.length ?? 1)} defaultValue={fmt(o.faceMix)}
                  placeholder={`${o.face} 100`} onBlur={(e) => { const v = parse(e.target.value); o.faceMix = v ?? []; onChange(); }} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** Betrag lesbar: „6,33 Mrd. €“, „61,4 Mio. €“, darunter mit Tausenderpunkten. */
export function fmtMoney(v: number): string {
  const a = Math.abs(v);
  const n = (x: number, d: number) => x.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: d });
  if (a >= 1e9) return `${n(v / 1e9, 2)} Mrd. €`;
  if (a >= 1e6) return `${n(v / 1e6, 1)} Mio. €`;
  return `${n(Math.round(v), 0)} €`;
}
/** Eingabe „6,33 Mrd“, „61,4 Mio.“, „250.000“ oder „1e9“ → Zahl (null = ungültig). */
export function parseMoney(raw: string): number | null {
  const s = raw.trim().toLowerCase().replace(/€|eur/g, '').trim();
  const m = s.match(/^(-?[\d.,]+)\s*(mrd\.?|milliarden?|mio\.?|millionen?|tsd\.?)?$/);
  if (!m) { const x = Number(s); return Number.isFinite(x) && s !== '' ? x : null; }
  let num = m[1];
  // Mit Einheit: Komma = Dezimalzeichen; ohne Einheit: Punkte = Tausender.
  num = m[2] ? num.replace(/\./g, num.includes(',') ? '' : '.').replace(',', '.') : num.replace(/\./g, '').replace(',', '.');
  const x = Number(num);
  if (!Number.isFinite(x)) return null;
  const f = !m[2] ? 1 : m[2].startsWith('mrd') || m[2].startsWith('milliard') ? 1e9 : m[2].startsWith('tsd') ? 1e3 : 1e6;
  return x * f;
}

/** Geldfeld: ohne Fokus lesbar, mit Fokus die genaue Zahl (gerundet auf ganze Euro). */
function MoneyIn({ row, col, onChange }: { row: Record<string, unknown>; col: Col; onChange: () => void }) {
  const v = Number(row[col.key] ?? 0);
  const [edit, setEdit] = useState<string | null>(null);
  return (
    <input className="ed-in num ed-money" value={edit ?? fmtMoney(v)} title={`${Math.round(v).toLocaleString('de-DE')} €`}
      onFocus={() => setEdit(String(Math.round(v)))} onChange={(e) => setEdit(e.target.value)}
      onBlur={() => { const x = edit == null ? null : parseMoney(edit); if (x != null && Math.round(x) !== Math.round(v)) { row[col.key] = x; onChange(); } setEdit(null); }}
      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
  );
}

/** Anteil als Prozent: Anzeige „12 %“, Eingabe in Prozent, gespeichert als Bruch (0,12). */
function PctIn({ row, col, onChange }: { row: Record<string, unknown>; col: Col; onChange: () => void }) {
  const v = Number(row[col.key] ?? 0);
  const pct = Math.round(v * 1000) / 10;
  const [edit, setEdit] = useState<string | null>(null);
  return (
    <input className="ed-in num ed-money" value={edit ?? `${pct.toLocaleString('de-DE')} %`}
      onFocus={() => setEdit(pct.toLocaleString('de-DE'))} onChange={(e) => setEdit(e.target.value)}
      onBlur={() => { const x = edit == null ? NaN : Number(edit.replace('%', '').trim().replace(',', '.')); if (Number.isFinite(x) && x / 100 !== v) { row[col.key] = Math.round(x * 10) / 1000; onChange(); } setEdit(null); }}
      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
  );
}

/** Zeitreihe ohne Werkzeugleiste: Zeilen bearbeiten/entfernen, Eintrag anhängen, CSV. */
function SeriesTable<T extends object>({ rows, cols, makeRow, onChange, csvName, extra }: { rows: T[]; cols: Col[]; makeRow: () => T; onChange: () => void; csvName: string; extra?: { label: string; hint?: string; render: (r: T) => ReactNode } }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState('');
  // Reihenfolge wie gespeichert (nicht live sortieren: sonst springt die Zeile beim Tippen der Jahreszahl).
  const order = rows.map((r, i) => ({ r, i }));
  const importCsv = async (f?: File) => {
    if (!f) return;
    const text = await f.text();
    // Ohne Schlüsselspalte ersetzt die Datei die Zeilen der Reihe nach: Liste vorher leeren, alles neu anlegen.
    const before = rows.splice(0, rows.length);
    const r = applyCsv(rows, cols, text, makeRow);
    if (!rows.length) rows.push(...before);
    setNote(`CSV: ${rows.length} Einträge${r.bad.length ? ` – ${r.bad.join(' · ')}` : ''}`);
    onChange();
  };
  return (
    <>
      <div className="ed-series-t">
        <table className="ed-table ed-rows ed-st-tab">
          <colgroup>{cols.map((c) => <col key={c.key} />)}{extra && <col className="c-f" />}<col className="c-x" /></colgroup>
          <thead><tr>{cols.map((c) => <th key={c.key} title={c.hint}>{c.label}</th>)}{extra && <th className="num" title={extra.hint}>{extra.label}</th>}<th /></tr></thead>
          <tbody>
            {order.map(({ r, i }) => (
              <tr key={i} data-row={i}>
                {cols.map((c) => <td key={c.key}>{c.money ? <MoneyIn row={r as Record<string, unknown>} col={c} onChange={onChange} /> : c.pct ? <PctIn row={r as Record<string, unknown>} col={c} onChange={onChange} /> : <Cell row={r as Record<string, unknown>} col={c} onChange={onChange} />}</td>)}
                {extra && <td className="num ed-dim">{extra.render(r)}</td>}
                <td className="x"><button type="button" className="ed-ib danger" title="Eintrag entfernen" aria-label="entfernen" onClick={() => { rows.splice(i, 1); onChange(); }}><Icon name="close" size={14} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="ed-lfoot">
        <span className="ed-hint">{note}</span>
        <button type="button" className="b3 b3-s" data-act="st-add" onClick={() => { rows.push(makeRow()); onChange(); }}><Icon name="plus" size={15} /> Eintrag</button>
        <button type="button" className="b3 b3-s" data-act="csv-export" onClick={() => downloadText(`${csvName}.csv`, toCsv(order.map(({ r }) => r), cols))}>CSV</button>
        <button type="button" className="b3 b3-s" data-act="csv-import" title="CSV einlesen: ersetzt die Einträge" onClick={() => fileRef.current?.click()}>Import</button>
        <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void importCsv(f); }} />
      </div>
    </>
  );
}

/** Kasten im Raster der Bereiche Wirtschaft/Zeitabschnitte: Kopf, kurze Erklärung, Tabelle. */
function SeriesBox({ title, explain, children }: { title: string; explain: ReactNode; children: ReactNode }) {
  return (
    <div className="ed-box ed-series">
      <div className="ed-box-h"><span className="ed-box-t">{title}</span></div>
      <div className="ed-box-b"><div className="ed-series-x">{explain}</div>{children}</div>
    </div>
  );
}

export function EconomySection({ ds, onChange }: P) {
  const e = ds.economy;
  if (!e.transferRecords) e.transferRecords = [];
  return (
    <div className="ed-series-grid">
      <SeriesBox title="Geldentwicklung" explain={<>Die Teuerung im Fußball für <b>alle Länder</b>: Gemessen wird sie am <b>Gesamtumsatz aller Vereine der deutschen 1. Liga</b> als Referenzkurve (1975 rund 120 Mio. DM, 2024 rund 6,3 Mrd. €, das ist derzeit allerdings der Wert von 1. und 2. Liga zusammen; Werte vor 2002 aus DM in Euro umgerechnet). Das Spiel nutzt nur das <b>Verhältnis zu 1975</b> (Spalte „× 1975“): Um diesen Faktor wachsen Preise, Gehälter, Ablösen, Zuschauer- und TV-Erlöse in jedem Land. Unterschiede zwischen Ländern und Ligen kommen vom Ligaansehen und der Vereinsgröße, nicht von hier. Zwischen den Jahren wird interpoliert, nach dem letzten Jahr fortgeschrieben.</>}>
        <SeriesTable rows={e.anchors} onChange={onChange} csvName="revenue-anchors"
          cols={[{ key: 'year', label: 'Jahr', type: 'number', width: 80 }, { key: 'value', label: 'Umsatz (Referenz)', type: 'number', width: 140, money: true }]}
          extra={{ label: '× 1975', hint: 'Teuerungsfaktor gegenüber 1975, gilt weltweit', render: (r) => { const b = e.anchors.find((x) => x.year === 1975)?.value ?? e.anchors[0]?.value; return b ? (r.value / b).toLocaleString('de-DE', { maximumFractionDigits: 1 }) : '–'; } }}
          makeRow={() => ({ year: (e.anchors[e.anchors.length - 1]?.year ?? 2025) + 5, value: e.anchors[e.anchors.length - 1]?.value ?? 100_000_000 })} />
      </SeriesBox>
      <SeriesBox title="Erlös-Mix" explain={<>Anteile von Spieltag (Eintritt), TV/Medien und Vermarktung (Werbung, Sponsoren, Fanartikel) am Umsatz, Referenz wieder die deutsche 1. Liga. Der Rest bis 100 % sind Transfererlöse und Sonstiges, die das Spiel selbst rechnet. Wirksam ist je Erlösart nur die <b>Veränderung gegenüber 1975</b>: Steigt der TV-Anteil von 7 % auf 40 %, wachsen die TV-Erlöse fast sechsmal so stark wie die Geldentwicklung. Gilt für alle Länder gleich.</>}>
        <SeriesTable rows={e.revenueMix} onChange={onChange} csvName="revenue-mix"
          cols={[
            { key: 'year', label: 'Jahr', type: 'number', width: 80 }, { key: 'matchday', label: 'Spieltag', type: 'number', width: 90, pct: true },
            { key: 'tv', label: 'TV', type: 'number', width: 90, pct: true }, { key: 'commercial', label: 'Vermarktung', type: 'number', width: 90, pct: true },
          ]}
          extra={{ label: 'Rest', hint: 'Transfererlöse und Sonstiges (rechnet das Spiel selbst)', render: (r) => `${Math.round((1 - r.matchday - r.tv - r.commercial) * 100)} %` }}
          makeRow={() => ({ year: (e.revenueMix[e.revenueMix.length - 1]?.year ?? 2025) + 5, matchday: 0.15, tv: 0.45, commercial: 0.3 })} />
      </SeriesBox>
      <SeriesBox title="Spitzenablösen" explain={<>Keine Rekordliste, sondern eine <b>geglättete Kurve der typischen Spitzenablöse</b> eines Jahres (in Euro, damals gezahlt). Sie ist eine <b>weiche Obergrenze</b>: Marktwerte und Forderungen richten sich danach, einzelne Wettbieten dürfen sie übertreffen (etwa jedes zehnte Spitzengeschäft, bis +60 %). Ausreißer wie 222 Mio. € im Jahr 2017 heben die Kurve deshalb nur teilweise an. „International“ gilt für Vereine im Ausland, „Heimatliga“ für die Vereine deiner Liga. Spalte „echt“: höchste tatsächlich gezahlte Ablöse des Jahres zum Vergleich. Nach dem letzten Jahr wächst die Kurve mit der Geldentwicklung.</>}>
        <SeriesTable rows={e.transferRecords} onChange={onChange} csvName="transfer-records"
          cols={[{ key: 'year', label: 'Jahr', type: 'number', width: 80 }, { key: 'world', label: 'International', type: 'number', width: 150, money: true }, { key: 'germany', label: 'Heimatliga', type: 'number', width: 150, money: true }]}
          extra={{ label: 'echt', hint: 'Höchste tatsächlich gezahlte Ablöse des Jahres (weltweit)', render: (r) => { const x = TRANSFER_RECORD_RAW.find(([y]) => y === r.year); return x ? fmtMoney(x[1] * 1e6) : '–'; } }}
          makeRow={() => { const l = e.transferRecords![e.transferRecords!.length - 1]; return { year: (l?.year ?? 2025) + 5, world: l?.world ?? 100_000_000, germany: l?.germany ?? 50_000_000 }; }} />
      </SeriesBox>
    </div>
  );
}

export function HistorySection({ ds, onChange }: P) {
  const h = ds.history;
  return (
    <div className="ed-series-grid">
      <SeriesBox title="Zuschauer-Beschränkungen" explain={<>Zeiträume mit weniger Publikum. Faktor 0 = Spiele ohne Zuschauer, 0,5 = halbe Auslastung. Datum als JJJJ-MM-TT.</>}>
        <SeriesTable rows={h.attendanceRestrictions} onChange={onChange} csvName="attendance-restrictions"
          cols={[{ key: 'from', label: 'Von', width: 110, hint: 'JJJJ-MM-TT' }, { key: 'to', label: 'Bis', width: 110 }, { key: 'factor', label: 'Faktor', type: 'number', step: 0.05, width: 80 }]}
          makeRow={() => ({ from: '2040-01-01', to: '2040-06-30', factor: 0.5 })} />
      </SeriesBox>
      <SeriesBox title="TV-Markt" explain={<>Schwankungen der TV-Erlöse je Jahr: 1 = normal, 0,8 = Einbruch, 1,2 = Boom.</>}>
        <SeriesTable rows={h.tvMarket} onChange={onChange} csvName="tv-market"
          cols={[{ key: 'year', label: 'Jahr', type: 'number', width: 80 }, { key: 'factor', label: 'Faktor', type: 'number', step: 0.05, width: 80 }]}
          makeRow={() => ({ year: 2040, factor: 1 })} />
      </SeriesBox>
      <SeriesBox title="Pokalsieger-Wettbewerb" explain={<>Letzte Saison des Europapokals der Pokalsieger (Startjahr, 1998 = 1998/99). Danach spielen die Pokalsieger im Europa-Pokal.</>}>
        <div className="ed-series-t"><FieldForm obj={h as unknown as Record<string, unknown>} onChange={onChange} cols={[
          { key: 'cupWinnersCupLastSeason', label: 'Letzte Saison', type: 'number' },
        ]} /></div>
      </SeriesBox>
    </div>
  );
}
