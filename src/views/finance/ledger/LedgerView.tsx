// =============================================================================
// Finanzen › Bilanz (Wunsch Pascal): links groß die gestapelten Balken je Saison
// (zehn Jahre sichtbar, ältere per Scrollen, Details beim Darüberfahren), rechts
// die gewählte Saison im Detail und die Kennzahlen der letzten zehn Jahre.
// =============================================================================
import { useMemo, useState } from 'react';
import type { Game } from '../../../game/state';
import { DashBox, DashPage, KV } from '../../../ui/DashPage';
import { fmtCompactDM, fmtFullDM } from '../../../ui/format';
import { LedgerChart } from './LedgerChart';
import { forecastSeason, INCOME_AREAS, sumIncome } from '../../../game/budgetForecast';
import { ledgerSeasons, type LedgerPart, type LedgerSeason } from './ledgerModel';

function Legend({ parts }: { parts: LedgerPart[] }) {
  return (
    <div className="bil-legend">
      {parts.map((p) => (
        <div key={p.cat.key} className={`bil-leg-row${p.value > 0 ? '' : ' zero'}`}>
          <i className={p.cat.fin ? 'fin' : ''} style={{ background: p.cat.color }} />
          <span className="bil-leg-l">{p.cat.label}</span>
          <span className="bil-leg-v">{p.value > 0 ? fmtCompactDM(p.value) : '–'}</span>
        </div>
      ))}
    </div>
  );
}

function SeasonBox({ s }: { s: LedgerSeason }) {
  const sign = (v: number) => (v >= 0 ? '+' : '−') + fmtCompactDM(Math.abs(v));
  return (
    <DashBox title={`Saison ${s.season}`} info="bilanzSaison" right={s.live ? 'läuft' : undefined} className="bil-detail">
      <KV k="Ergebnis (ohne Kredite)" v={sign(s.result)} color={s.result >= 0 ? 'var(--green)' : 'var(--red)'} strong />
      <KV k={s.live ? 'Kontostand heute' : 'Kontostand Saisonende'} v={fmtFullDM(s.balanceEnd)} color={s.balanceEnd < 0 ? 'var(--red)' : undefined} />
      <div className="dsec">Einnahmen · {fmtCompactDM(s.totalIn)}</div>
      <Legend parts={s.income} />
      <div className="dsec">Ausgaben · {fmtCompactDM(s.totalOut)}</div>
      <Legend parts={s.expense} />
    </DashBox>
  );
}

/** Erste Saison (Paket 3: keine leere Box): Hochrechnung der laufenden Saison wie in Finanzen › Budget. */
function ForecastBox({ g }: { g: Game }) {
  const f = forecastSeason(g);
  const inc = sumIncome(f.income);
  const out = f.personnel + f.operations + f.youthRunning;
  const res = inc - out;
  return (
    <DashBox title={`Hochrechnung ${g.season}`} info="bilanzJahre" right={<span title="Ohne Transfers und Investitionen. Die erste Saisonbilanz entsteht am Saisonende, dann stehen hier die Kennzahlen über die Jahre.">bis Saisonende</span>}>
      <KV k="Erwartetes Ergebnis" v={(res >= 0 ? '+' : '−') + fmtCompactDM(Math.abs(res))} color={res >= 0 ? 'var(--green)' : 'var(--red)'} strong />
      <div className="dsec">Einnahmen · {fmtCompactDM(inc)}</div>
      {INCOME_AREAS.filter((a) => f.income[a.key] > 0).map((a) => <KV key={a.key} k={a.label} v={fmtCompactDM(f.income[a.key])} />)}
      <div className="dsec">Feste Kosten · {fmtCompactDM(out)}</div>
      <KV k="Personal" v={fmtCompactDM(f.personnel)} />
      <KV k="Betrieb" v={fmtCompactDM(f.operations)} />
      {f.youthRunning > 0 && <KV k="Nachwuchs" v={fmtCompactDM(f.youthRunning)} />}
    </DashBox>
  );
}

function DecadeBox({ g, list }: { g: Game; list: LedgerSeason[] }) {
  const done = list.filter((s) => !s.live).slice(-10);
  if (!done.length) return <ForecastBox g={g} />;
  const sum = done.reduce((a, s) => a + s.result, 0);
  const avgIn = done.reduce((a, s) => a + s.totalIn - (s.income.find((p) => p.cat.fin)?.value ?? 0), 0) / done.length;
  const best = done.reduce((a, s) => (s.result > a.result ? s : a));
  const worst = done.reduce((a, s) => (s.result < a.result ? s : a));
  const wages = done.reduce((a, s) => a + (s.expense.find((p) => p.cat.key === 'gehalt')?.value ?? 0), 0);
  const inSum = done.reduce((a, s) => a + s.totalIn - (s.income.find((p) => p.cat.fin)?.value ?? 0), 0);
  const credit = done.reduce((a, s) => a + (s.income.find((p) => p.cat.fin)?.value ?? 0), 0);
  const repaid = done.reduce((a, s) => a + (s.expense.find((p) => p.cat.fin)?.value ?? 0), 0);
  const sign = (v: number) => (v >= 0 ? '+' : '−') + fmtCompactDM(Math.abs(v));
  return (
    <DashBox title={done.length >= 10 ? 'Zehn Jahre' : `${done.length} ${done.length === 1 ? 'Saison' : 'Saisons'}`} info="bilanzJahre" right={`${done[0].season} – ${done[done.length - 1].season}`}>
      <KV k="Summe der Ergebnisse" v={sign(sum)} color={sum >= 0 ? 'var(--green)' : 'var(--red)'} strong />
      <KV k="Ø Einnahmen je Saison" v={fmtCompactDM(avgIn)} />
      <KV k="Anteil Spielergehälter" v={`${Math.round((wages / Math.max(1, inSum)) * 100)} %`} />
      <KV k="Beste Saison" v={`${best.season} · ${sign(best.result)}`} color="var(--green)" />
      <KV k="Schwächste Saison" v={`${worst.season} · ${sign(worst.result)}`} color={worst.result < 0 ? 'var(--red)' : undefined} />
      <KV k="Kredite aufgenommen / getilgt" v={`${fmtCompactDM(credit)} / ${fmtCompactDM(repaid)}`} />
    </DashBox>
  );
}

export function LedgerView({ g }: { g: Game }) {
  const fin = g.clubs[g.managedClubId].finances;
  const list = useMemo(() => ledgerSeasons(fin, g.season), [fin, g.season, g.calendar.currentDate]);
  const [sel, setSel] = useState(g.season);
  const cur = list.find((s) => s.season === sel) ?? list[list.length - 1];
  return (
    <DashPage className="bil-page">
      <DashBox title="Einnahmen und Ausgaben je Saison" info="bilanz" span={2} rows={2} className="bil-main"
        right={<span className="bil-key"><i className="in" />Einnahmen<i className="out" />Ausgaben<i className="fin" />Kredite</span>}>
        <LedgerChart seasons={list} selected={cur.season} onSelect={setSel} />
        <div className="dnote bil-note">Zehn Saisons im Blick, ältere durch Scrollen nach links. Fahre über einen Balken für Details, klicke eine Saison für die Aufstellung rechts. Schraffiert: Kreditauszahlung und Tilgung – sie bewegen das Konto, aber nicht das Ergebnis.</div>
      </DashBox>
      <SeasonBox s={cur} />
      <DecadeBox g={g} list={list} />
    </DashPage>
  );
}
