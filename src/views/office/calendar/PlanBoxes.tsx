// Kalender › rechte Spalte (Wunsch Pascal 12/2026): zehn Kacheln zum Planen im Raster 2 × 5 – Freundschaftsspiel,
// Trainingslager, Teambuilding, Benefizspiel, Abschiedsspiel, Jugendsichtungstag, Sponsorentermin, Fanclubbesuche,
// Sommertournee und Weihnachtsfeier (8.12.2026, game/clubTrips.ts).
// Foto mit Titel, darunter der Stand in einer Zeile und „Planen“; Geplantes lässt sich stornieren. Das
// Abschiedsspiel ist gesperrt, solange kein Spieler die Bedingungen erfüllt – der Hover erklärt warum
// (mit Ladekreis wie alle Erklärungen, ui/hoverRing.ts). Popups: PlanModal.tsx.
import { type ReactNode, useEffect, useRef, useState } from 'react';
import FaceThumb from '../../../components/FaceThumb';
import Icon from '../../../components/Icon';
import type { ActivityType, PlannedActivity } from '../../../data/activities';
import {
  FAREWELL_APPS, FAREWELL_MONTHS, FAREWELL_YEARS, type FarewellCand, benefitThisSeason, farewellCands, friendlyOffers, lastFanVisit,
  planPhoto, sponsorDayInSeason, tbInHalf, youthDayInYear,
} from '../../../game/calendarPlans';
import { lastTrip, tourInSeason, tourOffers, tourOpen, xmasInSeason, xmasOpen } from '../../../game/clubTrips';
import type { Game } from '../../../game/state';
import { cancelRest, claimHover, restAt } from '../../../ui/hoverRing';
import { fmtDay } from '../../../ui/format';
import { type CampWindowInfo, campBoxPhoto, rangeLabel, shortDay } from './planInfo';
import { clubMgmt } from '../../../game/clubMgmt';

export type PlanKind = ActivityType;

interface TileDef { kind: PlanKind; title: string; photo: string | null; status: ReactNode; planned?: PlannedActivity; locked?: boolean; action?: string; /** höchstens einmal je Jahr/Saison: geplant → kein zweites „Planen“ */ once?: boolean }

function Tile({ t, onOpen, onCancel, tip }: { t: TileDef; onOpen: (k: PlanKind) => void; onCancel: (id: string) => void; tip?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const me = useRef({}).current;
  useEffect(() => () => cancelRest(me), [me]);
  const hover = tip ? {
    onMouseMove: (e: React.MouseEvent) => { if (!claimHover(e.nativeEvent)) return; if (!open) restAt(me, e.clientX, e.clientY, () => setOpen(true)); },
    onMouseLeave: () => { cancelRest(me); setOpen(false); },
  } : {};
  return (
    <div className={`pl8-tile pl8-tile-${t.kind} ${t.locked ? 'off' : ''}`} {...hover}>
      <div className="pl8-tph" style={t.photo ? { backgroundImage: `url('${t.photo}')` } : undefined}>
        <b>{t.title}</b>
        {t.locked && <span className="pl8-lock"><Icon name="lockClosed" size={16} /></span>}
      </div>
      <div className="pl8-tb">
        <span className="pl8-ts">{t.status}</span>
        {t.planned && !t.planned.applied && (
          <button className="b3 b3-s" onClick={() => onCancel(t.planned!.id)} title="Planung zurücknehmen, Kosten werden erstattet">Stornieren</button>
        )}
        {!(t.once && t.planned) && <button className={`b3 b3-s ${t.locked ? '' : 'b3-primary'}`} disabled={t.locked} onClick={() => onOpen(t.kind)}>{t.locked ? 'Gesperrt' : t.action ?? 'Planen'}</button>}
      </div>
      {open && tip && <div className="pl8-tip" role="tooltip">{tip}</div>}
    </div>
  );
}

function FarewellTip({ near }: { near?: FarewellCand }) {
  return (
    <>
      <b>Abschiedsspiel noch nicht möglich</b>
      <span>Ein Abschiedsspiel gibt es für verdiente Spieler: mindestens {FAREWELL_APPS} Spiele für den Verein, {FAREWELL_YEARS} Jahre im Club, höchstens {FAREWELL_MONTHS} Monate Restvertrag und angekündigtes Karriereende.</span>
      {near && (
        <span className="pl8-tip-row">
          <FaceThumb p={near.p} size={30} />
          <span><b>{near.p.fullName}</b> ist am nächsten dran: {near.apps} Spiele, {near.years} Jahre im Verein, Vertrag bis {fmtDay(near.p.contract.expiryDate)} – <u>{near.missing.join(', ')}</u>.</span>
        </span>
      )}
    </>
  );
}

export function PlanBoxes({ g, camps, msg, onOpen, onCancel }: {
  g: Game; camps: CampWindowInfo[]; msg: string | null; onOpen: (k: PlanKind) => void; onCancel: (id: string) => void;
}) {
  const today = g.calendar.currentDate;
  const next = (type: ActivityType) => (clubMgmt(g).activities ?? []).filter((a) => a.type === type && a.startDate > today && !a.applied).sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
  const when = (a: PlannedActivity) => (a.startDate === a.endDate ? shortDay(a.startDate) : rangeLabel(a.startDate, a.endDate));
  const plannedLine = (a: PlannedActivity, label: string) => <span>Geplant: <strong>{when(a)}</strong>{label ? ` · ${label}` : ''}</span>;
  const em = (t: string) => <em>{t}</em>;

  const fr = next('friendly');
  const offers = friendlyOffers(g).length;
  const openCamp = camps.find((c) => !c.booked);
  const booked = camps.find((c) => c.booked);
  const tb = next('teambuilding');
  const tbUsed = tbInHalf(g, addDay(today), true).length;
  const be = next('benefit');
  const beDone = benefitThisSeason(g);
  const cands = farewellCands(g);
  const fwOk = cands.filter((c) => c.ok);
  const fw = next('farewell');
  const yd = next('youthday');
  const ydYear = youthDayInYear(g, today.slice(0, 4));
  const sp = next('sponsorday');
  const spDone = sponsorDayInSeason(g);
  const fv = next('fanvisit');
  const fvLast = lastFanVisit(g);
  const to = next('tour');
  const toDone = tourInSeason(g);
  const toOffers = tourOffers(g);
  const toOpen = tourOpen(g);
  const toLast = lastTrip(g, 'tour');
  const xm = next('xmas');
  const xmDone = xmasInSeason(g);
  const nearest = cands.filter((c) => !c.done).sort((a, b) => a.missing.length - b.missing.length || b.apps - a.apps)[0];

  const tiles: TileDef[] = [
    { kind: 'friendly', title: 'Freundschaftsspiel', photo: planPhoto(g, 'friendly'), planned: fr, status: fr ? plannedLine(fr, fr.label.replace(/^Testspiel /, '')) : `${offers} Vereine suchen einen Gegner` },
    {
      kind: 'camp', title: 'Trainingslager', photo: campBoxPhoto(booked ?? openCamp), locked: !openCamp && !booked,
      action: !openCamp && booked ? 'Ansehen' : undefined,
      status: booked?.booked ? <span>Gebucht: <strong>{rangeLabel(booked.booked.start, booked.booked.end)}</strong></span> : openCamp ? `${openCamp.season === 'winter' ? 'Winterpause' : 'Sommer'} frei · ${rangeLabel(openCamp.from, openCamp.to)}` : 'Gerade kein Fenster offen',
    },
    {
      kind: 'teambuilding', title: 'Teambuilding', photo: planPhoto(g, 'teambuilding'), planned: tb,
      status: tb ? plannedLine(tb, tb.label.replace(/^Teambuilding: /, '')) : <><span>{tbUsed} von 2 Events im Halbjahr</span><span className="pl8-bar pl8-bar-s"><i style={{ width: `${Math.min(100, tbUsed * 50)}%` }} /></span></>,
    },
    {
      kind: 'benefit', once: true, title: 'Benefizspiel', photo: planPhoto(g, 'benefit'), planned: be, locked: !!beDone && !be,
      status: be ? plannedLine(be, be.label.replace(/^Benefizspiel /, '')) : beDone ? `Diese Saison schon: ${shortDay(beDone.startDate)}` : 'Für einen guten Zweck oder einen Verein in Not',
    },
    {
      kind: 'farewell', once: true, title: 'Abschiedsspiel', photo: planPhoto(g, 'farewell'), planned: fw, locked: !fwOk.length && !fw,
      status: fw ? plannedLine(fw, fw.label.replace(/^Abschiedsspiel /, '')) : fwOk.length ? em(`${fwOk.map((c) => c.p.lastName).join(', ')} verabschieden`) : 'Kein Spieler erfüllt die Bedingungen',
    },
    {
      kind: 'youthday', once: true, title: 'Jugendsichtungstag', photo: planPhoto(g, 'youthday'), planned: yd, locked: !!ydYear && !yd,
      status: yd ? plannedLine(yd, yd.plan?.area != null ? ['Stadt', 'Umland', 'Region'][yd.plan.area] : '') : ydYear ? `${today.slice(0, 4)} schon: ${shortDay(ydYear.startDate)}` : em('1× im Jahr · noch offen'),
    },
    {
      kind: 'sponsorday', once: true, title: 'Sponsorentermin', photo: planPhoto(g, 'sponsorday'), planned: sp, locked: !!spDone && !sp,
      status: sp ? plannedLine(sp, sp.label.replace(/^Sponsorentermin: /, '')) : spDone ? `Diese Saison schon: ${shortDay(spDone.startDate)}` : em('1× pro Saison · noch offen'),
    },
    {
      kind: 'fanvisit', title: 'Fanclubbesuche', photo: planPhoto(g, 'fanvisit'), planned: fv,
      status: fv ? plannedLine(fv, `${fv.plan?.pids?.length ?? 0} Spieler`) : fvLast ? `Letzter Besuch: ${fmtDay(fvLast.startDate)}` : 'Noch keine Besuche',
    },
    {
      kind: 'tour', once: true, title: 'Sommertournee', photo: planPhoto(g, 'tour'), planned: to, locked: !to && (!!toDone || !toOpen || !toOffers.length),
      status: to ? plannedLine(to, to.label.replace(/^Sommertournee: /, '')) : toDone ? `Diese Saison: ${toDone.label.replace(/^Sommertournee: /, '')}`
        : toOpen && toOffers.length ? em(`${toOffers.length} ${toOffers.length === 1 ? 'Einladung' : 'Einladungen'} · Vorbereitung`) : toLast ? `Zuletzt: ${toLast.label} (${toLast.season})` : 'Einladungen kommen im Juli',
    },
    {
      kind: 'xmas', once: true, title: 'Weihnachtsfeier', photo: planPhoto(g, 'xmas'), planned: xm, locked: !xm && (!!xmDone || !xmasOpen(g)),
      status: xm ? plannedLine(xm, xm.label.replace(/^Weihnachtsfeier: /, '')) : xmDone ? `Diese Saison: ${xmDone.label.replace(/^Weihnachtsfeier: /, '')}` : xmasOpen(g) ? em('1.–23. Dezember · noch offen') : 'Wieder im nächsten Dezember',
    },
  ];
  return (
    <div className="calx-side pl8-side">
      <div className="calx-head"><span>Planen</span></div>
      {msg && <div className="calx-msg">{msg}</div>}
      <div className="pl8-grid">
        {tiles.map((t) => <Tile key={t.kind} t={t} onOpen={onOpen} onCancel={onCancel} tip={t.kind === 'farewell' && t.locked ? <FarewellTip near={nearest} /> : undefined} />)}
      </div>
    </div>
  );
}
const addDay = (iso: string) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
