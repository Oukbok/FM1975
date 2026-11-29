// =============================================================================
// Finanzen › Kredite (Wunsch Pascal): Bonität, Kredit beantragen (Zweck, Betrag,
// Laufzeit, Tilgung), laufende Kredite mit Ablösung, Fans um Geld bitten
// (Spendenaufruf, Fan-Anleihe) und Anteile/Börse. Logik: game/creditGame.ts.
// =============================================================================
import { useState } from 'react';
import type { Game } from '../../../game/state';
import { APPLY_KINDS, GRADE_LABEL, KIND_INFO, kindOf, type LoanKind } from '../../../engine/credit';
import { appealView, askFans, creditBlocked, fanBondView, issueFanBond, payoffLoan, payoffQuote, quoteCredit, takeCredit } from '../../../game/creditGame';
import { creditRating } from '../../../engine/credit';
import { yearOf } from '../../../engine/economy';
import { DashBox, DashPage, Empty, KV, Meter } from '../../../ui/DashPage';
import { fmtCompactDM, fmtFullDM, fmtRep } from '../../../ui/format';
import Seg from '../../../ui/Seg';
import Select from '../../../ui/Select';
import { CorporateBox } from '../businessBoxes';

const pct = (r: number) => `${(r * 100).toFixed(2).replace('.', ',')} %`;
const KIND_SHORT: Partial<Record<LoanKind, string>> = { liquidity: 'Liquidität', transfer: 'Transfers', infra: 'Investition' };
const KIND_NOTE: Partial<Record<LoanKind, string>> = {
  liquidity: 'Betriebsmittel für Engpässe: kurz, ohne Sicherheit, etwas teurer – günstiger als die Überziehung des Kontos.',
  transfer: 'Geld für Ablösen: Der Betrag kommt ins Transferbudget. Die Bank prüft, ob die Raten zum Umsatz passen.',
  infra: 'Für Stadion, Gelände und Akademie: lang laufend und günstig, der Betrag erweitert das Infrastruktur-Budget.',
};

function RatingBox({ g }: { g: Game }) {
  const r = creditRating(g.clubs[g.managedClubId], yearOf(g.calendar.currentDate));
  const tone = r.grade === 'A' || r.grade === 'B' ? 'var(--green)' : r.grade === 'C' ? 'var(--yellow)' : 'var(--red)';
  return (
    <DashBox title="Bonität" info="bonitaet" right={`${r.score} / 100`}>
      <div className="cr-grade">
        <span className="cr-grade-tile" style={{ borderColor: tone, color: tone }}>{r.grade}</span>
        <div><div className="cr-grade-l">{GRADE_LABEL[r.grade]}</div><div className="dnote">So schätzt die Hausbank den Verein ein. Davon hängen Zins und Höchstsumme ab.</div></div>
      </div>
      <Meter label="Bewertung" value={r.score} color={tone} text={String(r.score)} />
      <div className="dsec">Was zählt</div>
      {r.factors.length ? r.factors.slice(0, 7).map((f) => (
        <KV key={f.label} k={f.label} v={`${f.delta > 0 ? '+' : '−'}${Math.abs(f.delta).toLocaleString('de-DE')}`} color={f.delta > 0 ? 'var(--green)' : 'var(--red)'} />
      )) : <div className="dnote">Keine Auffälligkeiten.</div>}
    </DashBox>
  );
}

function ApplyBox({ g, onChange }: { g: Game; onChange: () => void }) {
  const [kind, setKind] = useState<LoanKind>('liquidity');
  const info = KIND_INFO[kind];
  const [yearsPick, setYears] = useState(0);
  const years = info.terms.includes(yearsPick) ? yearsPick : info.terms[Math.min(1, info.terms.length - 1)];
  const [bullet, setBullet] = useState(false);
  const [share, setShare] = useState(50);
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const block = creditBlocked(g);
  const max = quoteCredit(g, kind, 0, years, bullet).maxPrincipal;
  const amount = Math.max(0, Math.round((max * share) / 100 / 10000) * 10000);
  const o = quoteCredit(g, kind, amount, years, bullet);
  const reset = () => { setConfirm(false); setMsg(null); };
  return (
    <DashBox title="Kredit beantragen" info="kreditAntrag" className="cr-apply">
      <Seg size="s" fill value={kind} onChange={(v) => { setKind(v); reset(); }} aria-label="Zweck"
        options={APPLY_KINDS.map((k) => ({ v: k, label: KIND_SHORT[k] ?? KIND_INFO[k].label }))} />
      <div className="dnote mt8">{KIND_NOTE[kind]}</div>
      <div className="cr-row">
        <span className="cr-lbl">Laufzeit</span>
        <Select size="s" width={120} value={years} onChange={(v) => { setYears(Number(v)); reset(); }} options={info.terms.map((t) => ({ value: t, label: `${t} ${t === 1 ? 'Jahr' : 'Jahre'}` }))} />
        {info.bulletOk && (
          <Seg size="s" value={bullet ? 'b' : 'a'} onChange={(v) => { setBullet(v === 'b'); reset(); }} aria-label="Tilgung"
            options={[{ v: 'a', label: 'Raten' }, { v: 'b', label: 'Endfällig', title: 'Nur Zinsen, Rückzahlung am Ende – nur bei guter Bonität' }]} />
        )}
      </div>
      <div className="cr-row">
        <span className="cr-lbl">Betrag</span>
        <input type="range" className="cr-range" min={0} max={100} step={5} value={share} disabled={max < 10000 || !!block}
          onChange={(e) => { setShare(Number(e.target.value)); reset(); }} aria-label="Betrag" />
        <b className="cr-amt">{fmtCompactDM(amount)}</b>
      </div>
      <KV k="Höchstsumme der Bank" v={fmtCompactDM(max)} />
      <KV k="Zins" v={pct(o.annualRate)} />
      <KV k={o.bullet ? 'Zinsen je Monat' : 'Rate je Monat'} v={fmtFullDM(o.monthly)} />
      <KV k="Zinskosten gesamt" v={fmtCompactDM(o.interestTotal)} color="var(--red)" />
      {bullet && !o.bullet && <div className="dnote">Endfällig gibt die Bank nur bei guter Bonität – gerechnet wird mit Raten.</div>}
      <div className="dbtnrow mt8">
        <button className={`b3 b3-s${confirm ? ' b3-primary' : ''}`} disabled={!!block || !o.ok}
          title={block ?? o.reason ?? ''}
          onClick={() => { if (!confirm) { setConfirm(true); return; } setMsg(takeCredit(g, kind, amount, years, bullet).text); setConfirm(false); onChange(); }}>
          {confirm ? `Ja, ${fmtCompactDM(amount)} aufnehmen` : 'Kredit beantragen'}
        </button>
      </div>
      {(block || (!o.ok && o.reason)) && <div className="dnote mt8 cr-warn">{block ?? o.reason}</div>}
      {msg && <div className="dnote mt8 cr-msg">{msg}</div>}
    </DashBox>
  );
}

function LoansListBox({ g, onChange }: { g: Game; onChange: () => void }) {
  const loans = g.clubs[g.managedClubId].loans ?? [];
  const [confirm, setConfirm] = useState<string | null>(null);
  const total = loans.reduce((a, l) => a + l.remaining, 0);
  const monthly = loans.reduce((a, l) => a + l.monthlyRate, 0);
  return (
    <DashBox title="Laufende Kredite" info="kredite" rows={2} right={loans.length ? `${loans.length}` : undefined}>
      {loans.length ? <>
        <KV k="Restschuld gesamt" v={fmtFullDM(total)} strong />
        <KV k="Zahlungen je Monat" v={fmtFullDM(monthly)} color="var(--red)" />
        {loans.map((l) => {
          const q = payoffQuote(g, l.id);
          const left = Math.max(0, l.months - l.paidMonths);
          return (
            <div key={l.id} className="cr-loan">
              <div className="cr-loan-h"><b>{l.purpose}</b><span>{l.lender ?? 'Hausbank'}</span></div>
              <KV k="Restschuld" v={fmtFullDM(l.remaining)} />
              <KV k="Zins · Rate" v={`${pct(l.annualRate)} · ${fmtCompactDM(l.monthlyRate)}/Monat${l.bullet ? ' (nur Zinsen)' : ''}`} />
              <Meter label={`noch ${Math.floor(left / 12)} J. ${left % 12} M.`} value={l.paidMonths} max={l.months} text={`${Math.round((l.paidMonths / Math.max(1, l.months)) * 100)} %`} />
              {kindOf(l) !== 'fanbond' && (
                <div className="dbtnrow">
                  <button className={`dchip${confirm === l.id ? ' on' : ''}`} disabled={!q.ok} title={q.reason ?? ''}
                    onClick={() => { if (confirm !== l.id) { setConfirm(l.id); return; } payoffLoan(g, l.id); setConfirm(null); onChange(); }}>
                    {confirm === l.id ? `Ja, für ${fmtCompactDM(q.total)} ablösen` : `Ablösen${q.fee ? ` (+${fmtCompactDM(q.fee)} Gebühr)` : ''}`}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </> : <Empty icon="finances">Keine Kredite. Neue Kredite beantragst du links, Stadionausbauten lassen sich auch direkt unter „Stadion“ finanzieren.</Empty>}
    </DashBox>
  );
}

function FansBox({ g, onChange }: { g: Game; onChange: () => void }) {
  const a = appealView(g);
  const b = fanBondView(g);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const year = yearOf(g.calendar.currentDate);
  const act = (key: string, fn: () => string) => { if (confirm !== key) { setConfirm(key); return; } setMsg(fn()); setConfirm(null); onChange(); };
  const chance = a.chance >= 0.6 ? 'gut' : a.chance >= 0.3 ? 'mäßig' : 'gering';
  return (
    <DashBox title="Fans um Geld bitten" info="spendenaufruf">
      <div className="dsec">Spendenaufruf</div>
      <KV k="Lage" v={a.crisis ? 'Konto im Minus – die Fans verstehen die Not' : 'keine Not – ein Aufruf wirkt befremdlich'} color={a.crisis ? 'var(--orange)' : undefined} />
      <KV k="Aussicht" v={`${chance} · bis etwa ${fmtCompactDM(a.amount)}`} />
      <KV k="Kostet Ansehen" v={`−${fmtRep(a.repCostOk)} bei Erfolg, −${fmtRep(a.repCostFail)} sonst`} color="var(--red)" />
      <div className="dbtnrow mt8">
        <button className={`dchip${confirm === 'sp' ? ' on' : ''}`} disabled={!!a.block} title={a.block ?? ''} onClick={() => act('sp', () => askFans(g))}>
          {confirm === 'sp' ? 'Ja, Aufruf starten' : 'Spendenaufruf starten'}
        </button>
      </div>
      {a.done && <div className="dnote mt8">{a.done.ok ? `Diese Saison: ${fmtCompactDM(a.done.amount)} gespendet.` : 'Der Aufruf dieser Saison blieb ohne Erfolg.'}</div>}
      <div className="dsec">Fan-Anleihe{year < 2011 ? ' (ab 2011)' : ''}</div>
      {year >= 2011 ? <>
        <KV k="Volumen · Zins" v={`${fmtCompactDM(b.volume)} · ${pct(b.rate)}`} />
        <KV k="Laufzeit" v={`${b.years} Jahre, Rückzahlung am Ende`} />
        <div className="dbtnrow mt8">
          <button className={`dchip${confirm === 'fb' ? ' on' : ''}`} disabled={!b.ok} title={b.reason ?? ''} onClick={() => act('fb', () => issueFanBond(g))}>
            {confirm === 'fb' ? `Ja, ${fmtCompactDM(b.volume)} ausgeben` : 'Fan-Anleihe ausgeben'}
          </button>
        </div>
        {!b.ok && b.reason && <div className="dnote mt8">{b.reason}</div>}
      </> : <div className="dnote">Anleihen für Fans kamen erst in den 2010er-Jahren auf.</div>}
      {msg && <div className="dnote mt8 cr-msg">{msg}</div>}
    </DashBox>
  );
}

export function CreditView({ g, onChange }: { g: Game; onChange: () => void }) {
  return (
    <DashPage className="cr-page">
      <RatingBox g={g} />
      <ApplyBox g={g} onChange={onChange} />
      <LoansListBox g={g} onChange={onChange} />
      <FansBox g={g} onChange={onChange} />
      <CorporateBox g={g} onChange={onChange} />
    </DashPage>
  );
}
