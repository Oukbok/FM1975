import { useEffect, useMemo } from 'react';
import { contentLangs, langName } from '../contentLang';
import Icon from '../../components/Icon';
import { builtinDataset } from '../../data/dataset/builtin';
import { Dataset } from '../../data/dataset/schema';
import { competitionDefs } from '../../data/competitions/registry';
import { FieldForm } from '../TableEditor';
import { diffDataset } from '../diff';
import { countImages, fmtStand } from '../library';
import { groupOf, Sec, secLabel, SECTIONS, useGoto } from '../nav';
import { targetFor } from '../search';
import type { Issue } from '../validate';
import { clubCountries, rowsOf } from './clubs/model';

// =============================================================================
// ÜBERSICHT › START (Umbau 12/2026, Mockup 11): geöffneter Datensatz mit Name/Autor und den
// wichtigsten Knöpfen, Prüfung mit den ersten Hinweisen (Sprung zum Eintrag), Inhalt je
// Hauptmenü mit Zahl der Änderungen gegenüber dem Standard, Änderungen je Bereich.
// Für Tests: Wurzel `.ed-start`, Kacheln `[data-tile=<Hauptmenü>]`, `[data-act=start-*]`.
// =============================================================================
interface Props {
  ds: Dataset; onChange: () => void; dirty: boolean;
  issues: Issue[] | null; onCheck: () => void; onJump: (i: Issue) => void;
  onSave: () => void; onExport: () => void;
}

/** Bilder im Datensatz (für die Kachel „Bilder“, auch wenn sie unter Vereine/Spieler gepflegt werden). */
const IMG_TOPS = new Set(['crests', 'crestEras', 'kits', 'playerPhotos']);

interface Tile { group: string; sec: Sec; n: number; sub: string }

function tiles(ds: Dataset): Tile[] {
  const ccs = clubCountries(ds);
  const clubs = new Set(ccs.flatMap((cc) => rowsOf(ds, cc).map((r) => r.id))).size;
  // Nur Starspieler; Kaderspieler der echten Kader (`squad`) haben einen eigenen Bereich.
  const all = ds.legendsV2 ?? [];
  const legs = all.filter((l) => !l.squad);
  const squad = all.length - legs.length;
  const years = legs.map((l) => Number(String(l.birth).slice(0, 4))).filter((y) => y > 1800).sort((a, b) => a - b);
  const wd = Object.values(ds.worldData ?? {});
  const withData = wd.filter((e) => Object.keys(e.seasons).length).length;
  const seasons = wd.reduce((n, e) => n + Object.keys(e.seasons).length, 0);
  const comps = competitionDefs().length;
  const own = Object.keys(ds.competitions ?? {}).length;
  const img = countImages(ds);
  const crests = Object.keys(ds.crests ?? {}).length;
  const kits = Object.keys(ds.kits ?? {}).length;
  return [
    { group: 'Vereine', sec: 'clubs', n: clubs, sub: `in ${ccs.length} Ländern` },
    { group: 'Spieler', sec: 'legends', n: legs.length, sub: `${years.length ? `Starspieler, Jg. ${years[0]}–${years[years.length - 1]}` : 'Starspieler'}${squad ? ` · ${squad.toLocaleString('de-DE')} Kaderspieler` : ''}` },
    { group: 'Länder & Ligen', sec: 'world', n: withData, sub: `Länder, ${seasons.toLocaleString('de-DE')} Saisons` },
    { group: 'Wettbewerbe', sec: 'competitions', n: comps, sub: own ? `${own} mit eigenen Perioden` : 'alle wie im Standard-Reglement' },
    { group: 'Regeln & Welt', sec: 'timeline', n: ds.timeline.length + ds.leagues.reforms.length, sub: `${ds.timeline.length} Chronik · ${ds.leagues.reforms.length} Reformen` },
    { group: 'Bilder', sec: 'graphics', n: img.images + kits, sub: `Wappen ${crests} · Trikots ${kits} · Fotos ${img.images - crests}` },
  ];
}

export function StartSection({ ds, onChange, dirty, issues, onCheck, onJump, onSave, onExport }: Props) {
  const goto = useGoto();
  const std = useMemo(() => builtinDataset(), []);
  useEffect(() => { if (!issues) onCheck(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const { bySec, more, nImg } = useMemo(() => {
    const { changes, more: m } = diffDataset(std, { ...ds, meta: std.meta }, 5000);
    const map = new Map<Sec, number>();
    let img = 0;
    for (const c of changes) {
      const s = targetFor(ds, c.path).sec; map.set(s, (map.get(s) ?? 0) + 1);
      if (IMG_TOPS.has(String(c.path[0]))) img++;
    }
    return { bySec: map, more: m, nImg: img };
  }, [std, ds]);
  const byGroup = new Map<string, number>();
  for (const [s, n] of bySec) byGroup.set(groupOf(s), (byGroup.get(groupOf(s)) ?? 0) + n);
  byGroup.set('Bilder', nImg); // Wappen/Trikots/Fotos zählen zusätzlich bei Vereine bzw. Spieler
  const total = [...bySec.values()].reduce((a, b) => a + b, 0);
  const nErr = issues?.filter((i) => i.level === 'error').length ?? 0;
  const nWarn = (issues?.length ?? 0) - nErr;
  const m = ds.meta as unknown as Record<string, unknown>;
  const list = (issues ?? []).slice().sort((a, b) => (a.level === b.level ? 0 : a.level === 'error' ? -1 : 1));
  const order = SECTIONS.map((s) => s.key);

  return (
    <div className="ed-start">
      <div className="ed-box ed-st-ds">
        <div className="ed-box-h"><span className="ed-box-t">Geöffneter Datensatz</span></div>
        <div className="ed-box-b ed-st-pad">
          <div className="ed-st-title">
            <b>{ds.meta.name || 'Ohne Namen'}</b><span className="ed-hint">{ds.meta.id}</span>
            {dirty && <span className="ed-tag" data-state="dirty">ungespeicherte Änderungen</span>}
          </div>
          <div className="ed-hint">Auf Basis des Standard-Datensatzes · Stand {fmtStand(ds.meta)}</div>
          <FieldForm obj={m} onChange={onChange} cols={[
            { key: 'id', label: 'ID', hint: 'Dateiname, z. B. meine-liga-1975' },
            { key: 'name', label: 'Name' },
            { key: 'author', label: 'Autor', optional: true },
            { key: 'created', label: 'Erstellt', hint: 'JJJJ-MM-TT' },
            { key: 'lang', label: 'Grundsprache der Texte', type: 'select', optional: true, emptyLabel: 'Deutsch', hint: 'Sprache, in der die Textfelder selbst geschrieben sind. Andere Sprachen pflegst du über „Sprache der Inhalte“ links.',
              options: contentLangs().filter((l) => l !== 'de').map((l) => ({ value: l, label: langName(l) })) },
            { key: 'description', label: 'Beschreibung', type: 'longtext', optional: true, loc: true },
          ]} />
          <div className="ed-st-acts">
            <button type="button" className="b3 b3-s b3-primary" data-act="start-save" onClick={onSave}><Icon name="save" size={15} /> Speichern</button>
            <button type="button" className="b3 b3-s" data-act="start-export" onClick={onExport}><Icon name="download" size={15} /> Exportieren</button>
            <button type="button" className="b3 b3-s" data-act="start-library" onClick={() => goto('home')}>Datensätze verwalten …</button>
          </div>
        </div>
      </div>

      <div className="ed-box ed-st-check">
        <div className="ed-box-h"><span className="ed-box-t">Prüfung</span>
          <span className="ed-box-r"><button type="button" className="ed-hbtn" data-act="start-check" onClick={onCheck}><Icon name="check" size={15} /> Neu prüfen</button></span></div>
        <div className="ed-box-b ed-st-pad">
          <div className="ed-st-nums">
            <div className={nErr ? 'bad' : 'good'}><b>{issues ? nErr : '–'}</b><span>Fehler</span></div>
            <div className={nWarn ? 'warn' : ''}><b>{issues ? nWarn : '–'}</b><span>Hinweise</span></div>
            <span className="ed-hint">{nErr ? 'Mit Fehlern lässt sich der Datensatz nicht speichern.' : 'Fehler verhindern das Speichern, Hinweise nicht.'}</span>
          </div>
          <div className="ed-st-list">
            {list.slice(0, 40).map((i, k) => (
              <button key={k} type="button" className={`ed-st-iss ${i.level}`} data-act="start-issue" onClick={() => onJump(i)}>
                <Icon name={i.level === 'error' ? 'close' : 'warn'} size={15} />
                <span className="ed-tag">{i.area}</span><span className="ed-st-it">{i.text}</span><Icon name="navNext" size={14} />
              </button>
            ))}
            {issues && !issues.length && <div className="ed-empty">Keine Fehler und keine Hinweise.</div>}
            {list.length > 40 && <button type="button" className="ed-link inl" onClick={() => goto('check')}>Alle {list.length} unter „Prüfen“ zeigen</button>}
          </div>
        </div>
      </div>

      <div className="ed-box ed-st-content">
        <div className="ed-box-h"><span className="ed-box-t">Inhalt</span></div>
        <div className="ed-box-b ed-st-pad">
          <div className="ed-st-tiles">
            {tiles(ds).map((t) => {
              const n = byGroup.get(t.group) ?? 0;
              return (
                <button key={t.group} type="button" className="ed-st-tile" data-tile={t.group} onClick={() => goto(t.sec)}>
                  <span className="ed-st-tl">{t.group}</span>
                  <b>{t.n.toLocaleString('de-DE')}</b>
                  <span className="ed-st-ts">{t.sub}</span>
                  <span className={`ed-tag ${n ? 'chg' : ''}`}>{n ? `${n.toLocaleString('de-DE')} geändert` : 'wie Standard'}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="ed-box ed-st-chg">
        <div className="ed-box-h"><span className="ed-box-t">Änderungen</span>
          <span className="ed-box-r"><button type="button" className="ed-hbtn" onClick={() => goto('changes')}>Alle zeigen</button></span></div>
        <div className="ed-box-b ed-st-pad">
          <div className="ed-st-nums"><div><b>{total.toLocaleString('de-DE')}{more ? '+' : ''}</b><span>gegenüber dem Standard</span></div></div>
          <div className="ed-st-list">
            {[...bySec].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).map(([s, n]) => (
              <button key={s} type="button" className="ed-st-row" data-act="start-chg" data-sec={s} onClick={() => goto('changes', { tab: s })}>
                <span className="ed-st-rg">{groupOf(s)}</span><span className="ed-st-it">{secLabel(s)}</span><em>{n.toLocaleString('de-DE')}</em><Icon name="navNext" size={14} />
              </button>
            ))}
            {!total && <div className="ed-empty">Noch keine Änderungen – der Datensatz entspricht dem Standard.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
