// =============================================================================
// KADER › SPIELERMELDUNG (Wunsch Pascal, #35): Regeln der Saison (je Heimatland),
// Kaderauflagen der Liga, Ausländer im Kader, Meldelisten je Spieler (RegistrationLists) –
// dieselbe Logik wie die Box „Registrierung“ in Kader › Kader (Popup RegistrationModal). Logik: game/registrationComps.ts, Regeln: data/registrationRules.ts
// + data/registrationAbroad.ts.
// =============================================================================
import { EURO_RULES, domesticRuleRows, euroRulesFor } from '../../data/registrationRules';
import { countsAsForeign, hasEUStatus, homeRules, isAssimilated, isDomesticGroup, isNational, matchForeignCap, needsWorkPermit, regCountry, workPermitOf } from '../../engine/registration';
import { EUROPE_NATS } from '../../data/registrationRules';
import { domesticStatus, foreignLabel } from '../../game/registrationGame';
import type { Game } from '../../game/state';
import type { Player } from '../../types';
import { DashBox, DashPage, Empty, KV, Kpi } from '../../ui/DashPage';
import { NatFlag } from '../../components/competition/CountryFlag';
import { PlayerLink } from '../../components/playerMenu/PlayerLink';
import { seasonLabelOf } from '../../data/world/countries';
import { RegistrationButtons, RegistrationLists } from './RegistrationLists';

const GROUP_ORDER: Record<string, number> = { TW: 0, LIB: 1, IV: 1, RV: 1, LV: 1, DM: 2, ZM: 2, RM: 2, LM: 2, OM: 2, RA: 3, LA: 3, HS: 3, MS: 3 };

function foreignStatus(p: Player, year: number): { text: string; counts: boolean; tip?: string } {
  if (isNational(p, year)) return { text: 'Einheimisch', counts: false };
  if (needsWorkPermit(p, year)) {
    const wp = workPermitOf(p, year);
    return { text: wp.ok ? (p.permit ? `Arbeitserlaubnis (${p.permit.y})` : 'Arbeitserlaubnis') : 'ohne Arbeitserlaubnis', counts: !wp.ok || countsAsForeign(p, year), tip: [wp.short, ...wp.lines].join('\n') };
  }
  const counts = countsAsForeign(p, year);
  const d = homeRules(year);
  if (!counts && isDomesticGroup(p, year, d)) return { text: 'zählt als Einheimischer', counts };
  if (!counts && d.scope === 'nonEurope' && EUROPE_NATS.has(p.nationality)) return { text: 'Europäer – frei', counts };
  if (!counts && d.scope === 'nonEU' && hasEUStatus(p, year, d)) return { text: 'EU-Status – frei', counts };
  if (!counts && d.assimilated && isAssimilated(p)) return { text: regCountry() === 'ger' ? 'Fußball-Deutscher' : 'assimiliert', counts };
  if (!counts) return { text: 'ohne Beschränkung', counts };
  return { text: `${d.scope === 'all' ? 'Ausländer' : foreignLabel(year)} – zählt`, counts };
}

export function RegistrationView({ g, onChange }: { g: Game; onChange?: () => void }) {
  const club = g.clubs[g.managedClubId];
  const year = parseInt(g.season.slice(0, 4), 10);
  const dr = homeRules(year), er = euroRulesFor(year);
  const st = domesticStatus(g);
  const squad = club.playerIds.map((id) => g.players[id]).filter(Boolean)
    .sort((a, b) => (GROUP_ORDER[a.naturalPosition] ?? 9) - (GROUP_ORDER[b.naturalPosition] ?? 9) || b.overall - a.overall);
  const foreigners = squad.filter((p) => !isNational(p, year));
  const t = club.tactics;
  const xiIds = t?.startingXI?.length ? t.startingXI : Object.values(t?.lineupMap ?? {});
  const sheet = [...new Set([...xiIds, ...(t?.substitutes ?? [])])].map((id) => g.players[id]).filter(Boolean);
  const cap = matchForeignCap(year);
  const sheetForeign = sheet.filter((p) => countsAsForeign(p, year)).length;
  const years = Array.from({ length: Math.max(1, year - 1974) }, (_, i) => 1975 + i);
  const rows = domesticRuleRows(regCountry(), years);

  return (
    <DashPage className="reg-page">
      <DashBox title={`Regeln ${seasonLabelOf(year)}`} info="spielermeldung">
        <div className="dsec">Liga & Pokal</div>
        <div className="reg-rule">{dr.text}</div>
        <div className="dsec">Europapokal</div>
        <div className="reg-rule">{er.text}</div>
        <div className="dsec">Verlauf</div>
        {rows.filter((r, i) => r.from >= 1975 || rows[i + 1]?.from == null || rows[i + 1].from > 1975).map((r) => (
          <div key={r.from} className={`reg-era ${r.from === dr.from ? 'on' : ''}`}><b>{r.from <= 1975 ? 'ab 1975' : `ab ${seasonLabelOf(r.from)}`}</b><span>{r.text}</span></div>
        ))}
        {EURO_RULES.filter((r) => r.from >= 1991).map((r) => (
          <div key={`e${r.from}`} className={`reg-era ${r === er ? 'on' : ''}`}><b>Europa {seasonLabelOf(r.from)}</b><span>{r.text}</span></div>
        ))}
      </DashBox>

      <DashBox title="Kaderauflagen der Liga" className="reg-aufl" right={st.issues.length ? `${st.issues.length} offen` : 'erfüllt'}>
        <div className="dkpis">
          <Kpi value={cap == null ? '–' : `${st.foreignCount}`} label={cap == null ? 'Ausländer ohne Grenze' : `${foreignLabel(year)} (je Spiel ${cap})`} />
          {st.minNational != null && <Kpi value={`${st.national}/${st.minNational}`} label="Einheimische" color={st.national < st.minNational ? 'var(--red)' : undefined} />}
          {st.contractMax != null && <Kpi value={`${st.contract}/${st.contractMax}`} label={`${foreignLabel(year)} unter Vertrag`} color={st.contract > st.contractMax ? 'var(--red)' : undefined} />}
          {dr.listForeign != null && <Kpi value={`${st.foreignCount}/${dr.listForeign}`} label={`${foreignLabel(year)} meldbar`} color={st.foreignCount > dr.listForeign ? 'var(--red)' : undefined} />}
          {st.noPermit > 0 && <Kpi value={`${st.noPermit}`} label="ohne Arbeitserlaubnis" color="var(--red)" />}
          {st.local && <Kpi value={`${st.localAssoc}/${st.local[0]}`} label={`Local Player (${st.localClub}/${st.local[1]} im Verein)`} color={st.localAssoc < st.local[0] || st.localClub < st.local[1] ? 'var(--red)' : undefined} />}
        </div>
        {st.issues.length ? st.issues.map((x) => <div key={x} className="dnote" style={{ color: 'var(--red)' }}>{x}</div>)
          : <div className="dnote">Alle Auflagen erfüllt. Geprüft wird jeweils nach dem Transferfenster (1.9. und 1.2.); Verstöße kosten eine Geldstrafe.</div>}
        <div className="dsec">Spielberichtsbogen (aktuelle Aufstellung)</div>
        <KV k="Ausländer in Startelf + Bank" v={cap == null ? `${sheetForeign} – keine Grenze` : `${sheetForeign} / ${cap}`} color={cap != null && sheetForeign > cap ? 'var(--red)' : undefined} strong />
        <div className="dnote">Überzählige Ausländer ersetzt der Co-Trainer beim Anpfiff durch den passendsten Einheimischen.</div>
        <RegistrationButtons g={g} onChange={onChange} />
      </DashBox>

      <DashBox title="Ausländer im Kader" rows={2} right={`${foreigners.length}`} info={dr.workPermit ? 'arbeitserlaubnis' : undefined}>
        {foreigners.length ? (
          <div className="reg-flist">
            {foreigners.map((p) => { const s = foreignStatus(p, year); return (
              <div key={p.id} className="reg-frow" data-pid={p.id}>
                <span className="reg-flag"><NatFlag nat={p.nationality} /></span>
                <span className="reg-fname"><PlayerLink id={p.id}>{p.fullName}</PlayerLink></span>
                <span className={`reg-st ${s.counts ? 'counts' : ''}`} title={s.tip}>{s.text}</span>
              </div>
            ); })}
          </div>
        ) : <Empty icon="squad">Nur einheimische Spieler im Kader.</Empty>}
      </DashBox>

      {/* Meldelisten je Spieler (Paket 3): die Box „Registrierung“ steht schon in Kader › Kader. */}
      <RegistrationLists g={g} squad={squad} />
    </DashPage>
  );
}
