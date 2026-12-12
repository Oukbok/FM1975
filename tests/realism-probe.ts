// Realismus-Prüfung eines Spielstands (Nachtauftrag 12/2026): Finanzen eigener Verein vs. Liga,
// Saisonbilanzen, Ausreißer. Aufruf: node scripts/run-ts.mjs tests/realism-probe.ts <stand.txt>
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { economyScale } from '../src/engine/economy';
const raw = readFileSync(process.argv[2], 'utf8');
const data = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
const g = data.game;
const y = Number(String(g.season).slice(0, 4));
const sc = economyScale(y);
const M = (v: number) => (v / 1e6).toFixed(1) + 'M';
const me = g.clubs[g.managedClubId];
console.log('Saison', g.season, 'Datum', g.calendar?.currentDate, 'Skala', sc.toFixed(2), 'eigener Verein', me.name, 'Liga', me.leagueId);
const tab: any[] = Array.isArray(g.table) ? g.table : (g.table?.entries ?? g.table?.rows ?? Object.values(g.table ?? {}));
const ids = new Set(tab.map((r: any) => r.clubId ?? r.id));
const lg = Object.values(g.clubs).filter((c: any) => ids.has(c.id)) as any[];
console.log('Vereine in der Liga', lg.length);
const rows = lg.map((c) => { const h = c.finances?.seasonHistory?.at(-1); return { n: c.name, bal: c.finances.balance, rev: h?.revenue ?? 0, res: h?.result ?? 0, wr: h?.wageRatio ?? 0 }; })
  .sort((a, b) => b.bal - a.bal);
for (const r of rows) console.log(`  ${r.n.padEnd(24)} Konto ${M(r.bal).padStart(9)}  Umsatz Vorsaison ${M(r.rev).padStart(8)}  Ergebnis ${M(r.res).padStart(8)}  Gehaltsquote ${(r.wr * 100).toFixed(0)}%`);
const eur = y >= 2002 ? 1 / 1.95583 : 1;
const sumRev = rows.reduce((a, r) => a + r.rev, 0) * eur, sumBal = rows.reduce((a, r) => a + r.bal, 0) * eur;
const meRev = (me.finances.seasonHistory?.at(-1)?.revenue ?? 0) * eur;
console.log(`Liga-Summe Umsatz Vorsaison ${M(sumRev)} (Währung des Jahres), Summe Konten ${M(sumBal)}, eigener Umsatz ${M(meRev)} = ${(100 * meRev / sumRev).toFixed(0)} % der Liga, eigenes Konto ${M(me.finances.balance * eur)}`);
console.log('Eigene Saisonbilanzen:');
for (const h of me.finances.seasonHistory ?? []) {
  const inc = Object.entries(h.income).filter(([, v]) => (v as number) > 0).sort((a: any, b: any) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${M(v as number)}`).join(', ');
  const ex = Object.entries(h.expenses).filter(([, v]) => (v as number) > 0).sort((a: any, b: any) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${M(v as number)}`).join(', ');
  console.log(`  ${h.season} Umsatz ${M(h.revenue)} Ergebnis ${M(h.result)} Konto ${M(h.balanceEnd)} Quote ${(h.wageRatio * 100).toFixed(0)}% | ein: ${inc} | aus: ${ex}`);
}
