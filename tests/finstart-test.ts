// =============================================================================
// Finanzen je Startjahr ohne UI (Wunsch Pascal): Startschulden als Kredit „Altschulden“,
// Strahlkraft begrenzt und relativ zur Liga, Startguthaben je Epoche.   npm run test:finstart
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { leagueClubs } from '../src/game/season';
import { legacyFx, LEGACY_MAX, LEGACY_MIN } from '../src/engine/clubLegacy';
import { startCashShare } from '../src/engine/economy';
import { START_DEBTS, startDebtFor } from '../src/data/startDebts';
import type { Game } from '../src/game/state';

let seed = 7;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let fails = 0;
const ok = (c: boolean, msg: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };
const game = (club: string, year: number, cc: string): Game => createNewGame({
  managedClubId: club, manager: { name: 'T', nationality: 'GER', birthYear: year - 40, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300, startYear: year, country: cc,
} as any);

ok(startCashShare(1975) === 1 && startCashShare(2025) < 0.5, `Startguthaben-Anteil 1975 ${startCashShare(1975)}, 2025 ${startCashShare(2025)}`);
ok(START_DEBTS.every((d) => d.from <= d.to && d.mio > 0 && d.years > 0), `${START_DEBTS.length} Einträge Startschulden plausibel`);
ok(!!startDebtFor('n_dor', 2005) && !startDebtFor('n_dor', 1995), 'Dortmund: Schulden 2005, nicht 1995');

// England 2005: Manchester Rot startet mit den Übernahme-Krediten.
const e = game('eng-manchester-rot', 2005, 'eng');
const mu = e.clubs['eng-manchester-rot'];
const start = (mu?.loans ?? []).filter((l) => l.kind === 'start');
ok(start.length === 1 && Math.abs(start[0].principal - 950e6 * 1.95583) < 1e4, `Manchester Rot 2005: Altschulden ${start.length ? Math.round(start[0].principal / 1.95583 / 1e6) : 0} Mio. €`);
ok(start[0]?.monthlyRate > 0 && start[0].annualRate > 0.03, `Rate ${Math.round((start[0]?.monthlyRate ?? 0) / 1.95583 / 1e6 * 10) / 10} Mio. €/Monat, Zins ${(start[0]?.annualRate ?? 0) * 100} %`);
const others = leagueClubs(e).filter((c) => c.id !== mu.id && (c.loans ?? []).some((l) => l.kind === 'start'));
ok(others.every((c) => !!startDebtFor(c.id, 2005)), `Andere Vereine mit Altschulden nur laut Tabelle (${others.map((c) => c.shortName).join(', ') || '-'})`);

// Deutschland 2025: Strahlkraft begrenzt, Median ≈ 1, der Rekordmeister darüber.
const g = game('mgl', 2025, 'ger');
const fx = leagueClubs(g).map((c) => legacyFx(c.id)).sort((a, b) => a - b);
ok(fx.every((f) => f >= LEGACY_MIN && f <= LEGACY_MAX), `Strahlkraft in ${LEGACY_MIN}–${LEGACY_MAX} (${fx[0].toFixed(2)}–${fx[fx.length - 1].toFixed(2)})`);
ok(Math.abs(fx[fx.length >> 1] - 1) < 0.1, `Median der 1. Liga ≈ 1 (${fx[fx.length >> 1].toFixed(2)})`);
ok(legacyFx('muc') > 1.2, `München Rot 2025 aus der Historie ×${legacyFx('muc').toFixed(2)}`);
const bal = leagueClubs(g).map((c) => c.finances.balance / 1.95583 / 1e6).sort((a, b) => a - b);
ok(bal[bal.length >> 1] < 60, `Startguthaben Median 2025 ${bal[bal.length >> 1].toFixed(1)} Mio. € (vorher ≈ 70)`);

if (fails) { console.log(`\n${fails} Prüfung(en) fehlgeschlagen.`); process.exit(1); }
console.log('\nFinanzen-Startjahr-Test bestanden.');
