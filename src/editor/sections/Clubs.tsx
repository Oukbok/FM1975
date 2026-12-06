import { useState } from 'react';
import Icon from '../../components/Icon';
import { Dataset } from '../../data/dataset/schema';
import { Target, useNavTarget } from '../nav';
import { ALL, ClubList, DEFAULT_FILTER, orderRows, yearsFor, type ClubFilter } from './clubs/ClubList';
import { ClubCard, type ClubTab } from './clubs/ClubCard';
import { addClub, clubCountries, deleteClub, rowsOf, START_CC, type ClubRow, type StartKey } from './clubs/model';

// =============================================================================
// VEREINE (Umbau 12/2026, Muster Liste + Karteikarte; Wunsch Pascal: international statt
// rein deutsch). Links alle Vereine eines Landes (oder aller Länder) mit Liga der gewählten
// Saison, rechts die Karteikarte des Vereins: Daten, Stadion, Namen im Lauf der Zeit,
// Ligen je Saison, Wappen & Trikots. Deutschland/DDR haben zusätzlich die Startaufstellung
// 1975/76 (`clubs.*`); Name/Kürzel/Stadt/Farben gelten dort in beiden Datenquellen.
// Logik: sections/clubs/model.ts, Spiegeln Start ↔ Weltdaten: editor/clubMirror.ts.
// =============================================================================

// Auswahl, Filter und Reiter bleiben beim Wechsel zwischen Bereichen erhalten.
let memo: { sel: string | null; filter: ClubFilter; tab: ClubTab } = { sel: null, filter: DEFAULT_FILTER, tab: 'club' };

/** Sprungziel (Suche, Prüfen, Änderungen) → Land, Saison und gewählter Verein. */
function fromTarget(ds: Dataset, t: Target | null): { cc: string; id: string | null } | null {
  if (!t) return null;
  if (t.id) for (const cc of clubCountries(ds)) if (rowsOf(ds, cc).some((r) => r.id === t.id)) return { cc, id: t.id };
  if (t.tab && t.tab in START_CC) return { cc: START_CC[t.tab as StartKey], id: null };
  if (t.cc) return { cc: t.cc, id: null };
  return null;
}

export function ClubsSection({ ds, onChange }: { ds: Dataset; onChange: () => void }) {
  const target = useNavTarget();
  const [init] = useState(() => {
    const hit = fromTarget(ds, target);
    if (!hit) return memo;
    return { sel: hit.id, filter: { ...DEFAULT_FILTER, cc: hit.cc, year: target?.year ?? memo.filter.year }, tab: memo.tab };
  });
  const [sel, setSelS] = useState<string | null>(init.sel);
  const [filter, setFilterS] = useState<ClubFilter>(init.filter);
  const [tab, setTabS] = useState<ClubTab>(init.tab);
  const [about, setAbout] = useState(false);
  const setSel = (v: string | null) => { memo = { ...memo, sel: v }; setSelS(v); };
  const setFilter = (f: ClubFilter) => { memo = { ...memo, filter: f }; setFilterS(f); };
  const setTab = (t: ClubTab) => { memo = { ...memo, tab: t }; setTabS(t); };

  const years = yearsFor(ds, filter.cc);
  const year = years.includes(filter.year) ? filter.year : years.find((y) => y >= 1975) ?? years[0];
  const pool = filter.cc === ALL ? clubCountries(ds).flatMap((cc) => rowsOf(ds, cc)) : rowsOf(ds, filter.cc);
  const cur: ClubRow | undefined = pool.find((r) => r.id === sel) ?? (sel == null ? orderRows(ds, pool, filter, year)[0]?.r : undefined);

  const add = () => {
    if (filter.cc === ALL) return;
    const id = addClub(ds, filter.cc);
    setFilter({ ...filter, q: '', tier: '' }); setSel(id); setTab('club'); onChange();
  };
  const del = () => {
    if (!cur) return;
    const i = pool.indexOf(cur);
    deleteClub(ds, cur);
    const next = pool.filter((r) => r !== cur)[Math.min(i, pool.length - 2)];
    setSel(next?.id ?? null); onChange();
  };

  return (
    <div className="ed-rec ed-clubs">
      <div className="ed-box ed-rec-list">
        <div className="ed-box-h">
          <span className="ed-box-t">Vereine</span>
          <span className="ed-box-r">
            <button type="button" className={`ed-hbtn ${about ? 'on' : ''}`} data-act="club-about" onClick={() => setAbout((a) => !a)}><Icon name="info" size={15} /> So funktioniert es</button>
          </span>
        </div>
        <div className="ed-box-b">
          <div className="ed-about" hidden={!about}>
            <div className="ed-explain">
              <p>Jeder Verein gehört zu einem Land. Für jedes Land gilt dasselbe: <b>Name, Kürzel, Stadt, Farben</b>, auf Wunsch <b>Gründung und Stadion</b>, spätere <b>Umbenennungen</b> sowie <b>Wappen und Trikots</b>. Die Namen erscheinen im Spiel in der Landessprache; ein eigener Name ersetzt sie.</p>
              <p>In welcher Liga ein Verein spielt, steht je Saison in den Weltdaten (Reiter „Ligen“ der Karteikarte oder Länder & Ligen › Ligen je Saison). Daraus entstehen beim Spielstart in jedem Jahr und jedem Land die Ligen; Ansehen und Stärke folgen aus der Tabelle der Vorsaison.</p>
              <p>Deutschland und die DDR haben für den Start 1975/76 zusätzlich eine feste <b>Startaufstellung</b> mit Ansehen bzw. Stärke je Verein.</p>
              <p>IDs eingebauter Vereine bleiben fest: Spielstände, Wappen, Trikots und Laufbahnen hängen an ihnen. Bitte nur erfundene Vereinsnamen eintragen (Stadt + Farbe o. Ä.).</p>
            </div>
          </div>
          <ClubList ds={ds} sel={cur?.id ?? null} onSelect={(r) => setSel(r.id)} filter={{ ...filter, year }} setFilter={setFilter} onAdd={add} onBulk={onChange} onBulkDeleted={() => { setSel(null); onChange(); }} />
        </div>
      </div>
      <div className="ed-box ed-rec-card">
        {cur
          ? <ClubCard key={`${cur.cc}-${cur.id}`} ds={ds} r={cur} year={year} tab={tab} setTab={setTab} onChange={onChange} onDelete={del} onRenamed={(id) => setSel(id)} />
          : <div className="ed-empty">Links einen Verein wählen oder mit „Neuer Verein“ anlegen.</div>}
      </div>
    </div>
  );
}
