// Kalender › Planen › Trainingslager (Wunsch Pascal 12/2026): ein Popup, das Schritt für Schritt durch die Planung
// führt – Zeitraum, Ziel, Unterkunft, Programm, Reisegruppe, Testspiele, Buchen. Rechts immer „Deine Planung“ und
// ein Satz vom Co-Trainer. Rechnung und Buchung: game/trainingCampGame.ts (`quoteCamp`, `bookCamp`).
import { useState } from 'react';
import Icon from '../../../../components/Icon';
import { campPhoto } from '../../../../data/campImages';
import { CAMP_CLIMATE, CAMP_REGION_LABEL, CAMP_TRANSPORT_LABEL } from '../../../../data/campDestinations';
import { LODGING_KIND_LABEL, lodgingsFor } from '../../../../data/campLodgings';
import { CAMP_FOCUS, CAMP_FOCUS_ORDER, CAMP_MAX_DAYS, CAMP_MIN_DAYS, campYear } from '../../../../engine/trainingCamp';
import { CAMP_MIN_GROUP, bookCamp, quoteCamp } from '../../../../game/trainingCampGame';
import type { CampSeason } from '../../../../game/winterShared';
import Seg from '../../../../ui/Seg';
import { fmtCompactDM, fmtDM } from '../../../../ui/format';
import { Stepper, useCampPlan } from '../CampPlanPane';
import { PlanDatePicker } from '../PlanDatePicker';
import { type CampWindowInfo, rangeLabel } from '../planInfo';
import { Face, Foot, H4, Kv, Note, type PaneProps, Pick } from './planParts';

const STEPS = ['Zeitraum', 'Ziel', 'Unterkunft', 'Programm', 'Reisegruppe', 'Testspiele', 'Buchen'];

export function CampWizard({ g, dayInfo, onClose, windows, onBooked, onCampPage }: PaneProps & { windows: CampWindowInfo[]; onBooked: (text: string) => void; onCampPage: () => void }) {
  const s = useCampPlan(g, windows);
  const today = g.calendar.currentDate;
  const club = g.clubs[g.managedClubId];
  const [step, setStep] = useState(0);
  const [lodgingId, setLodgingId] = useState<string | null>(null);
  const pros = club.playerIds.map((id) => g.players[id]).filter((p) => p && !p.isYouth).sort((a, b) => b.overall - a.overall);
  const [squad, setSquad] = useState<string[]>(pros.map((p) => p.id));
  const [err, setErr] = useState<string | null>(null);
  const year = campYear(g.season, s.season);
  const d = s.sel?.d;
  const lodgings = d ? lodgingsFor(d.id, year) : [];
  const lodging = lodgings.find((l) => l.id === lodgingId) ?? lodgings[0];
  const quote = d && s.start ? quoteCamp(g, d.id, s.season, s.start, s.days, { focus: s.focus, lodgingId: lodging?.id, squad }) : null;
  const month = Number((s.start ?? s.min).slice(5, 7)) - 1;
  const temp = d ? CAMP_CLIMATE[d.climate].temp[month] : null;
  const stepError = [
    !s.start ? 'Starttag im Kalender wählen.' : s.dateCheck?.error,
    !d ? 'Ziel wählen.' : undefined,
    !lodging ? 'Unterkunft wählen.' : undefined,
    undefined,
    squad.length < CAMP_MIN_GROUP ? `Mindestens ${CAMP_MIN_GROUP} Spieler.` : undefined,
    undefined,
    quote?.error ?? (quote && quote.cost > club.finances.balance ? 'Kontostand zu niedrig.' : undefined),
  ];
  const blockedAt = stepError.findIndex((e, i) => i <= step && e);
  const canNext = !stepError[step];
  const goto = (i: number) => { if (i <= step || stepError.slice(0, i).every((e) => !e)) setStep(i); };
  const book = () => {
    if (!d || !s.start) return;
    const e = bookCamp(g, d.id, s.season, s.start, s.days, s.tests, { focus: s.focus, lodgingId: lodging?.id, squad });
    if (e) { setErr(e); return; }
    onBooked(`Trainingslager ${d.name} gebucht (${fmtDM(quote?.cost ?? 0)}).`);
    onClose();
  };
  const coach = !d ? '„Erst der Zeitraum, dann suchen wir das passende Ziel.“'
    : temp != null && temp < 6 ? `„In ${d.name} haben wir um ${temp} °C. Bei Frost verlieren wir zwei, drei Tage – dann laufen wir eben.“`
      : `„In ${d.name} können wir bei ${temp} °C voll trainieren.“`;
  const summary: [string, string, number][] = [
    ['Zeitraum', s.start ? `${rangeLabel(s.start, quote?.end ?? s.start)} · ${s.days} Tage` : '–', 0],
    ['Ziel', d?.name ?? '–', 1],
    ['Unterkunft', lodging ? `${lodging.name}` : '–', 2],
    ['Programm', CAMP_FOCUS[s.focus].label, 3],
    ['Reisegruppe', `${squad.length} Profis`, 4],
    ['Testspiele', s.tests ? `${s.tests} vor Ort` : 'keine', 5],
  ];

  return (
    <>
      <div className="mx-body cpl-body pl8-camp">
        <section className="cpl-left sb-keep">
          <div className="pl8-steps">
            {STEPS.map((t, i) => (
              <button key={t} type="button" className={i < step ? 'done' : i === step ? 'on' : ''} onClick={() => goto(i)}>
                <b>{i < step ? <Icon name="check" size={14} /> : i + 1}</b>{t}
              </button>
            ))}
          </div>
          <H4 t={`Schritt ${step + 1} von 7: ${['Wann?', 'Wohin?', 'Wo wohnen wir?', 'Was trainieren wir?', 'Wer fährt mit?', 'Gegen wen testen wir?', 'Alles richtig?'][step]}`}
            sub={s.w ? `${s.season === 'winter' ? 'Winterpause' : 'Sommervorbereitung'}${s.start ? `, ${rangeLabel(s.start, quote?.end ?? s.start)}` : ''}` : ''} />
          <div className="pl8-stepbody sb-keep">
            {step === 0 && <>
              {s.open.length > 1 && <Seg<CampSeason> value={s.season} fill onChange={s.switchSeason} options={s.open.map((x) => ({ v: x.season, label: `${x.season === 'winter' ? 'Winterpause' : 'Sommervorbereitung'} · ${rangeLabel(x.from, x.to)}` }))} />}
              <PlanDatePicker key={s.season} today={today} min={s.min} max={s.max} start={s.start} days={s.days} dayInfo={dayInfo} valid={!!s.start && !s.dateCheck?.error} onPick={s.setStart} />
              <section className="cpl-sec cpl-inline"><h4>Dauer</h4><Stepper value={s.days} min={CAMP_MIN_DAYS} max={CAMP_MAX_DAYS} unit={['Tag', 'Tage']} onChange={s.setDays} /></section>
            </>}
            {step === 1 && (
              <div className="pl8-dgrid">
                {s.rows.map(({ d: x, status, q }) => {
                  const ok = status.ok && !q.error?.startsWith('Sponsor');
                  const photo = campPhoto(x.id);
                  return (
                    <button key={x.id} type="button" className={`pl8-dc ${s.destId === x.id ? 'on' : ''}`} disabled={!ok} onClick={() => { s.setDestId(x.id); setLodgingId(null); }} title={ok ? `${x.place} (${x.country})` : status.reason ?? q.error}>
                      <span className="pl8-dph" style={photo ? { backgroundImage: `url('${photo}')` } : undefined} />
                      <b>{x.name}</b>
                      <span>{CAMP_REGION_LABEL[x.region]} · {CAMP_CLIMATE[x.climate].temp[month]} °C · {CAMP_TRANSPORT_LABEL[x.transport]} {x.travelH} Std.</span>
                      <span className="pl8-dcp">{ok ? `ca. ${fmtCompactDM(q.cost)}` : status.reason ?? q.error}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {step === 2 && <div className="pl8-list">{lodgings.map((l) => (
              <Pick key={l.id} on={lodging?.id === l.id} title={l.name} text={`${LODGING_KIND_LABEL[l.kind]} · ${'★'.repeat(l.tier)} · ${l.pitches} Plätze · ${l.note}`}
                value={`ca. ${fmtCompactDM(quoteCamp(g, d!.id, s.season, s.start ?? s.min, s.days, { focus: s.focus, lodgingId: l.id, squad }).cost)}`} onClick={() => setLodgingId(l.id)} />
            ))}</div>}
            {step === 3 && <>
              <div className="pl8-goals">{CAMP_FOCUS_ORDER.map((f) => (
                <button key={f} type="button" className={`pl8-goal ${s.focus === f ? 'on' : ''}`} onClick={() => s.setFocus(f)}><b>{CAMP_FOCUS[f].label}</b><span>{CAMP_FOCUS[f].text}</span></button>
              ))}</div>
              <Note>Feinere Einstellungen (Punkte je Bereich, Taktik-Inhalte) gibt es im großen Planer.</Note>
            </>}
            {step === 4 && <div className="pl8-guests pl8-guests-wide">{pros.map((p) => (
              <button key={p.id} type="button" className={`pl8-guest chk ${squad.includes(p.id) ? 'on' : ''}`} aria-pressed={squad.includes(p.id)}
                onClick={() => setSquad((cur) => (cur.includes(p.id) ? cur.filter((x) => x !== p.id) : [...cur, p.id]))}>
                <Face p={p} size={38} /><b>{p.lastName}</b><i>{p.naturalPosition}</i>
              </button>
            ))}</div>}
            {step === 5 && <>
              <section className="cpl-sec cpl-inline"><h4>Testspiele vor Ort</h4><Stepper value={s.tests} min={0} max={4} unit={['Spiel', 'Spiele']} onChange={s.setTests} /></section>
              <Note>Gegner vor Ort sucht der Veranstalter: meist Vereine, die im selben Ort ihr Lager haben. Testspiele bringen Spielpraxis und etwas Form.</Note>
            </>}
            {step === 6 && quote && <>
              <div className="pl8-sel"><span className="pl8-selph" style={d && campPhoto(d.id) ? { backgroundImage: `url('${campPhoto(d.id)}')` } : undefined} /><div><b>{d?.name}</b><span>{rangeLabel(s.start!, quote.end)} · {lodging?.name}</span></div></div>
              <Kv rows={[['Kosten', fmtDM(quote.cost)], ['Konto danach', fmtCompactDM(club.finances.balance - quote.cost)], ['Kurzfristig', quote.surcharge ? 'mit Aufschlag' : 'nein']]} />
            </>}
          </div>
        </section>
        <section className="cpl-right sb-keep">
          <H4 t="Deine Planung" />
          <div className="pl8-plan">
            {summary.map(([k, v, i]) => <button key={k} type="button" className={i < step ? 'done' : i === step ? 'on' : ''} onClick={() => goto(i)}><b>{i < step && <Icon name="check" size={14} />}{k}</b><span>{v}</span></button>)}
          </div>
          <H4 t="Was der Co-Trainer sagt" />
          <p className="pl8-quote">{coach}</p>
          <H4 t="Bisher" />
          <Kv rows={[['Kosten', quote && !quote.error ? `ca. ${fmtCompactDM(quote.cost)}` : '–'], ['Kontostand', fmtCompactDM(club.finances.balance)]]} />
        </section>
      </div>
      <div className="mx-foot cpl-foot">
        <Foot main={d ? `${d.name}${s.start ? ` · ${rangeLabel(s.start, quote?.end ?? s.start)}` : ''}${quote && !quote.error ? ` · ca. ${fmtCompactDM(quote.cost)}` : ''}` : 'Trainingslager'}
          sub={err ?? (blockedAt >= 0 ? stepError[blockedAt] : step < 6 ? `Weiter: ${STEPS[step + 1]}` : 'Alles bereit.')} neg={!!err || blockedAt >= 0}>
          <button className="b3" onClick={onCampPage}>Großer Planer</button>
          <button className="b3" disabled={step === 0} onClick={() => setStep(step - 1)}>Zurück</button>
          <button className="b3" onClick={onClose}>Abbrechen</button>
          {step < 6
            ? <button className="b3 b3-primary" disabled={!canNext} onClick={() => setStep(step + 1)}>Weiter</button>
            : <button className="b3 b3-primary" disabled={!!stepError[6]} onClick={book}>Buchen</button>}
        </Foot>
      </div>
    </>
  );
}
