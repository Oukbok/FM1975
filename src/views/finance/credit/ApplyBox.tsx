// =============================================================================
// Finanzen › Kredite, Box „Kredit beantragen“ (Wunsch Pascal: deutlich ansehnlicher –
// Kacheln für den Zweck, Betrag groß, Kennzahlen als Kacheln, Zahlungsplan als
// Mini-Grafik, großer Haupt-Knopf). Rechnung unverändert über game/creditGame.ts.
// =============================================================================
import { useState } from 'react';
import Icon, { type IconName } from '../../../components/Icon';
import { APPLY_KINDS, KIND_INFO, type LoanKind } from '../../../engine/credit';
import { creditBlocked, quoteCredit, takeCredit } from '../../../game/creditGame';
import type { Game } from '../../../game/state';
import { DashBox } from '../../../ui/DashPage';
import { fmtCompactDM, fmtFullDM } from '../../../ui/format';
import Seg from '../../../ui/Seg';
import { RepayPlan } from './RepayPlan';

const pct = (r: number) => `${(r * 100).toFixed(2).replace('.', ',')} %`;
const KIND_UI: Partial<Record<LoanKind, { name: string; icon: IconName; tag: string; note: string }>> = {
  liquidity: { name: 'Liquidität', icon: 'finances', tag: 'kurz · ohne Sicherheit', note: 'Betriebsmittel für Engpässe: etwas teurer, aber günstiger als die Überziehung des Kontos.' },
  transfer: { name: 'Transfers', icon: 'transfers', tag: 'ins Transferbudget', note: 'Geld für Ablösen: Der Betrag kommt ins Transferbudget. Die Bank prüft, ob die Raten zum Umsatz passen.' },
  infra: { name: 'Investition', icon: 'facilities', tag: 'lang · günstig', note: 'Für Stadion, Gelände und Akademie: Der Betrag erweitert das Infrastruktur-Budget.' },
};
const QUICK = [25, 50, 75, 100];

export function ApplyBox({ g, onChange }: { g: Game; onChange: () => void }) {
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
  const ui = KIND_UI[kind];
  const off = max < 10000 || !!block;
  const warn = block ?? (!o.ok ? o.reason : null);
  return (
    <DashBox title="Kredit beantragen" info="kreditAntrag" rows={2} className="kr-apply">
      <div className="kra">
        <div className="kra-kinds" role="radiogroup" aria-label="Zweck">
          {APPLY_KINDS.map((k) => {
            const u = KIND_UI[k];
            const t = KIND_INFO[k].terms;
            return (
              <button key={k} type="button" role="radio" aria-checked={k === kind} className={`kra-kind${k === kind ? ' on' : ''}`}
                onClick={() => { setKind(k); reset(); }}>
                <Icon name={u?.icon ?? 'finances'} size={22} />
                <span className="kra-kind-n">{u?.name ?? KIND_INFO[k].label}</span>
                <span className="kra-kind-t">{t[0]}–{t[t.length - 1]} Jahre · {u?.tag}</span>
              </button>
            );
          })}
        </div>
        <div className="kra-note">{ui?.note}</div>

        <div className="kra-opts">
          <div className="kra-opt">
            <span className="kra-lbl">Laufzeit</span>
            <div className="kra-years">
              {info.terms.map((t) => (
                <button key={t} type="button" className={`b3 b3-s${t === years ? ' on' : ''}`} onClick={() => { setYears(t); reset(); }}>{t} J.</button>
              ))}
            </div>
          </div>
          <div className="kra-opt">
            <span className="kra-lbl">Tilgung</span>
            {info.bulletOk ? (
              <Seg size="s" value={bullet ? 'b' : 'a'} onChange={(v) => { setBullet(v === 'b'); reset(); }} aria-label="Tilgung"
                options={[{ v: 'a', label: 'Raten' }, { v: 'b', label: 'Endfällig', title: 'Nur Zinsen, Rückzahlung am Ende – nur bei guter Bonität' }]} />
            ) : <span className="kra-fixed">monatliche Raten</span>}
          </div>
        </div>

        <div className="kra-amount">
          <div className="kra-amount-top">
            <span className="kra-lbl">Betrag</span>
            <b className="kra-amt">{fmtCompactDM(amount)}</b>
            <span className="kra-max">Höchstsumme der Bank<b>{fmtCompactDM(max)}</b></span>
          </div>
          <input type="range" className="kr-range" min={0} max={100} step={5} value={share} disabled={off}
            onChange={(e) => { setShare(Number(e.target.value)); reset(); }} aria-label="Betrag" />
          <div className="kra-quick">
            {QUICK.map((q) => (
              <button key={q} type="button" className={`b3 b3-s${share === q ? ' on' : ''}`} disabled={off} onClick={() => { setShare(q); reset(); }}>{q === 100 ? 'Höchstsumme' : `${q} %`}</button>
            ))}
          </div>
        </div>

        <div className="kra-tiles">
          <div className="kra-tile"><b>{pct(o.annualRate)}</b><span>Zins im Jahr</span></div>
          <div className="kra-tile"><b>{fmtCompactDM(o.monthly)}</b><span>{o.bullet ? 'Zinsen je Monat' : 'Rate je Monat'}</span></div>
          <div className="kra-tile neg"><b>{fmtCompactDM(o.interestTotal)}</b><span>Zinskosten gesamt</span></div>
          <div className="kra-tile"><b>{fmtCompactDM(o.principal + o.interestTotal)}</b><span>Rückzahlung gesamt</span></div>
        </div>
        {bullet && !o.bullet && <div className="kra-note">Endfällig gibt die Bank nur bei guter Bonität – gerechnet wird mit Raten.</div>}

        <div className="kra-plan">
          <div className="kra-plan-h"><span>Zahlungsplan je Jahr</span><span className="kra-plan-key"><i className="t" />Tilgung<i className="z" />Zinsen<i className="r" />Restschuld</span></div>
          <RepayPlan principal={o.principal} monthly={o.monthly} rate={o.annualRate} years={o.years} bullet={o.bullet} />
        </div>

        <div className="kra-go">
          {confirm ? <>
            <button type="button" className="b3 b3-l b3-primary kra-main" onClick={() => { setMsg(takeCredit(g, kind, amount, years, bullet).text); setConfirm(false); onChange(); }}>
              Ja, {fmtCompactDM(amount)} aufnehmen
            </button>
            <button type="button" className="b3 b3-l" onClick={() => setConfirm(false)}>Abbrechen</button>
          </> : (
            <button type="button" className="b3 b3-l b3-primary kra-main" disabled={!!block || !o.ok} title={warn ?? ''} onClick={() => setConfirm(true)}>
              Kredit über {fmtCompactDM(amount)} beantragen
            </button>
          )}
        </div>
        {warn && <div className="kra-note kr-warn">{warn}</div>}
        {msg && <div className="kra-note kr-msg">{msg}</div>}
        {!msg && !warn && <div className="kra-note dim">Monatliche Belastung genau: {fmtFullDM(o.monthly)}{o.bullet ? `, am Ende ${fmtFullDM(o.principal)} auf einmal` : ""}.</div>}
      </div>
    </DashBox>
  );
}
