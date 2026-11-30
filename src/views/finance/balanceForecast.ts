// =============================================================================
// Kontostand-Prognose bis zum Saisonende (Wunsch Pascal: die Seite Konto zeigt schon zu
// Spielbeginn einen Verlauf). Nur Anzeige: dieselben Größen wie `forecastSeasonEnd`
// (feste Monatsposten am 1. jedes Monats, Heimspiele an ihrem Termin), als Punkte je
// Monatserstem und am Saisonende. Endwert = Prognose „Endkontostand“ der Seite.
// =============================================================================
import { economyScale, yearOf } from '../../engine/economy';
import { computeMonthly, forecastSeasonEnd } from '../../engine/finances';
import type { Game } from '../../game/state';

export interface ForecastPoint { date: string; value: number; tip: string }

const iso = (d: Date) => d.toISOString().slice(0, 10);

export function balanceForecast(g: Game): ForecastPoint[] {
  const club = g.clubs[g.managedClubId];
  const today = g.calendar.currentDate.slice(0, 10);
  const end = g.calendar.seasonEndDate.slice(0, 10);
  if (!end || end <= today) return [];
  const homes = g.fixtures.filter((m) => m.homeClubId === g.managedClubId && m.status === 'scheduled' && m.date >= today)
    .map((m) => m.date.slice(0, 10)).sort();
  const f = forecastSeasonEnd(club, g.players, g.table, g.calendar.currentDate, g.calendar.seasonEndDate, homes.length);
  const y = yearOf(today);
  const monthlyNet = computeMonthly(club, g.players, g.table, economyScale(y), y).net;
  // Erlös je Heimspiel so, dass die Summe genau auf die Prognose der Seite kommt.
  const perHome = homes.length ? (f.projectedEndBalance - club.finances.balance - Math.round(monthlyNet * f.monthsRemaining)) / homes.length : 0;
  // Monatserste zwischen heute und Saisonende.
  const firsts: string[] = [];
  const d = new Date(today + 'T00:00:00Z');
  d.setUTCDate(1);
  for (;;) {
    d.setUTCMonth(d.getUTCMonth() + 1);
    const s = iso(d);
    if (s >= end) break;
    firsts.push(s);
  }
  const out: ForecastPoint[] = [];
  let bal = club.finances.balance;
  let hi = 0;
  const homesUntil = (date: string) => { let n = 0; while (hi < homes.length && homes[hi] <= date) { hi++; n++; } return n; };
  for (const s of firsts) {
    bal += monthlyNet + perHome * homesUntil(s);
    out.push({ date: s, value: Math.round(bal), tip: `Prognose ${s.slice(8, 10)}.${s.slice(5, 7)}.${s.slice(0, 4)}` });
  }
  // Rest bis Saisonende: anteiliger Monat wie in forecastSeasonEnd, Ziel = Endkontostand.
  out.push({ date: end, value: Math.round(f.projectedEndBalance), tip: 'Prognose Saisonende' });
  return out;
}

export interface EstRow { label: string; value: number }

/** Feste Monatsposten (Vorzeichen: + Einnahme, − Ausgabe) – für Konto ohne Buchungen. */
export function monthlyRows(g: Game): EstRow[] {
  const club = g.clubs[g.managedClubId];
  const y = yearOf(g.calendar.currentDate);
  const m = computeMonthly(club, g.players, g.table, economyScale(y), y);
  const rows: EstRow[] = [
    { label: 'TV- & Mediengelder', value: m.tv },
    { label: 'Sponsoring & Banden', value: m.sponsorship + m.advertising + m.placementBonus },
    { label: 'Vermarktung & Fanartikel weltweit', value: m.commercial + m.merchGlobal },
    { label: 'Mitgliedsbeiträge', value: m.membership },
    { label: 'Catering-Pacht', value: m.cateringLease },
    { label: 'Spielergehälter', value: -m.wages },
    { label: 'Betreuerstab', value: -m.staffWages },
    { label: 'Stadion & Gebäude', value: -(m.stadiumMaintenance + m.facilities) },
    { label: 'Betrieb & Verwaltung', value: -(m.operations + m.otherFixed) },
  ];
  return rows.filter((r) => Math.round(r.value) !== 0);
}

/** Schätzung der restlichen Saison je Bereich (Konto, solange noch nichts gebucht ist). */
export function seasonEstimate(g: Game): { income: EstRow[]; expense: EstRow[] } {
  const club = g.clubs[g.managedClubId];
  const today = g.calendar.currentDate;
  const homes = g.fixtures.filter((m) => m.homeClubId === g.managedClubId && m.status === 'scheduled').length;
  const f = forecastSeasonEnd(club, g.players, g.table, today, g.calendar.seasonEndDate, homes);
  const k = f.monthsRemaining;
  const rows = monthlyRows(g).map((r) => ({ label: r.label, value: Math.round(r.value * k) }));
  const fixedIn = rows.filter((r) => r.value > 0).reduce((a, r) => a + r.value, 0);
  const matchday = Math.max(0, f.projectedIncome - fixedIn);
  return {
    income: [{ label: `Heimspiele (${homes}): Karten, Catering, Spieltag`, value: matchday }, ...rows.filter((r) => r.value > 0)],
    expense: rows.filter((r) => r.value < 0).map((r) => ({ label: r.label, value: -r.value })),
  };
}
