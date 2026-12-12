import { useMemo, useState } from 'react';
import { DatasetCombine } from './DatasetCombine';
import { CountryFlag } from '../../components/competition/CountryFlag';
import { StarRating } from '../../components/StarRating';
import { cachedSummaries } from '../../data/dataset/storage';
import { repTargetAt } from '../../data/leagueReputation';
import { countryImageFile, newGameImage } from '../../data/newgameImages';
import { COUNTRY_BY_CC, seasonLabelOf } from '../../data/world/countries';
import { playableCountries } from '../../game/worldCompose';
import { InfoTip } from '../../ui/InfoTip';
import { backgroundLevels, leaguePreview, leaguesFor } from './clubPreview';
import type { NewGameDraft } from './draft';
import { currencyFact, eraRules } from './eraFacts';

// Schritt 4: Land — links alle spielbaren Länder des Startjahres als Kacheln (nach Ligaruf), rechts das gewählte
// Land groß: Ligaruf, Ligenpyramide (wählbare Ligen + Unterbau), Währung und Regeln, Datensatz.
// Keine Simulationstiefe: alle Länder laufen Spieltag für Spieltag (Messung docs/research/newgame-start.md).

const repStars = (rep: number) => Math.max(0.5, Math.min(5, Math.round(rep / 10) / 2));

function Pyramid({ cc, year }: { cc: string; year: number }) {
  const leagues = useMemo(() => leaguesFor(cc, year), [cc, year]);
  const lower = useMemo(() => backgroundLevels(cc, year), [cc, year]);
  const counts = useMemo(() => Object.fromEntries(leagues.map((l) => [l.key, leaguePreview(l.key, cc, year).length])), [leagues, cc, year]);
  const tiers = [...new Set(leagues.map((l) => l.tier))].sort((a, b) => a - b);
  const rows = [
    ...tiers.map((t) => ({ tier: t, boxes: leagues.filter((l) => l.tier === t).map((l) => ({ name: l.name, sub: `${counts[l.key] ?? 0} Vereine`, off: false })) })),
    ...lower.slice(0, Math.max(0, 5 - tiers.length)).map((l) => ({
      tier: l.tier, boxes: [{ name: l.name, sub: l.staffeln > 1 ? `${l.staffeln} Staffeln` : l.teams ? `${l.teams} Vereine` : 'Unterbau', off: true }],
    })),
  ];
  return (
    <div className="ng-pyr">
      {rows.map((r, i) => (
        <div key={`${r.tier}-${i}`} className="ng-pyr-row" style={{ width: `${Math.min(100, 46 + i * 14)}%` }}>
          <span className="ng-pyr-tier">Ebene {r.tier}</span>
          <div className="ng-pyr-boxes">
            {r.boxes.slice(0, 4).map((b) => <div key={b.name} className={`ng-pyr-box ${b.off ? 'off' : ''}`}><b>{b.name}</b><small>{b.sub}</small></div>)}
            {r.boxes.length > 4 && <div className="ng-pyr-box more"><b>+{r.boxes.length - 4}</b><small>Staffeln</small></div>}
          </div>
        </div>
      ))}
    </div>
  );
}

export function StepCountry({ d, chooseCountry, chooseDataset }: {
  d: NewGameDraft; chooseCountry: (cc: string) => void; chooseDataset: (id: string) => void;
}) {
  const y = d.startYear;
  const list = useMemo(() => playableCountries(y)
    .map((cc) => ({ cc, def: COUNTRY_BY_CC[cc], rep: repTargetAt(COUNTRY_BY_CC[cc].key, y) }))
    .sort((a, b) => b.rep - a.rep || a.def.name.localeCompare(b.def.name, 'de')), [y, d.datasetId]);
  const sel = list.find((c) => c.cc === d.country) ?? list[0];
  const rank = list.findIndex((c) => c.cc === sel.cc) + 1;
  const cur = currencyFact(sel.cc, y);
  const rules = eraRules(y, sel.cc).filter((r) => r.k === 'points' || r.k === 'foreign');
  const img = newGameImage(countryImageFile(sel.cc));
  const datasets = cachedSummaries();
  const [combine, setCombine] = useState(false);
  return (
    <div className="ng-country">
      <section className="ng-panel ng-clist-panel">
        <div className="ng-h-row">
          <h3 className="ng-h">Länder {seasonLabelOf(y)}</h3>
          <span className="ng-h-side">{list.length} spielbar · nach Ligaruf</span>
        </div>
        <div className="ng-clist sb-out">
          {list.map((c) => (
            <button key={c.cc} type="button" data-cc={c.cc} className={`ng-ctile ${c.cc === sel.cc ? 'on' : ''}`} onClick={() => chooseCountry(c.cc)}>
              <CountryFlag country={c.def.key} height={22} />
              <b>{c.def.name}</b>
              <StarRating lo={repStars(c.rep)} hi={repStars(c.rep)} size={13} label="Ligaruf" plain />
            </button>
          ))}
        </div>
      </section>

      <section className="ng-panel ng-cdetail" data-img={countryImageFile(sel.cc)}>
        <div className="ng-cdetail-head" style={img ? { backgroundImage: `url(${img})` } : undefined}>
          <span className="ng-cdetail-flag"><CountryFlag country={sel.def.key} height={64} /></span>
          <div>
            <h2>{sel.def.name}</h2>
            <span>Nr. {rank} unter den spielbaren Ländern · Ligaruf {Math.round(sel.rep)} <InfoTip k="ligaruf" /></span>
          </div>
        </div>
        <div className="ng-cdetail-body">
          <div className="ng-cfacts">
            <div className="ng-rule"><span>Währung</span><b>{cur.now}</b><small>{cur.next ?? 'bleibt bis heute'}</small></div>
            {rules.map((r) => <div key={r.k} className="ng-rule"><span>{r.label}</span><b>{r.value}</b><small>{r.note}</small></div>)}
          </div>
          <div className="ng-cpyr">
            <h3 className="ng-h">Ligensystem <InfoTip k="ngLigensystem" /></h3>
            <Pyramid cc={sel.cc} year={y} />
          </div>
        </div>
        {datasets.length > 1 && (
          <div className="ng-datasets">
            <h3 className="ng-h">Datensatz</h3>
            <div className="ng-dsrow">
              <div className="ng-seg">
                {datasets.map((ds) => <button key={ds.id} type="button" className={d.datasetId === ds.id ? 'on' : ''} onClick={() => chooseDataset(ds.id)}>{ds.name}</button>)}
              </div>
              <button type="button" className="b3" data-act="ds-combine" title="Bereiche mehrerer Datensätze zu einem neuen Datensatz zusammenstellen" onClick={() => setCombine(true)}>Kombinieren …</button>
            </div>
            {combine && <DatasetCombine baseId={d.datasetId} onClose={() => setCombine(false)} onDone={(id) => { setCombine(false); chooseDataset(id); }} />}
          </div>
        )}
        <p className="ng-note ng-push">{sel.cc === 'gdr'
          ? 'Deine Liga bekommt volle Kader, die 1. Liga im Westen läuft im Hintergrund mit. Zur Saison 1991/92 geht es in den gesamtdeutschen Fußball.'
          : 'Deine Liga spielt mit vollen Kadern Minute für Minute. Alle anderen Länder spielen ihre Ligen Spieltag für Spieltag im Hintergrund – mit Tabellen, Auf- und Abstieg, Transfers und Talenten.'}</p>
      </section>
    </div>
  );
}
