// Teil von tests/knowledge-test.ts (Wunsch Pascal, Stufe 3):
//  a) je Attribut eigene Erkenntnis-Geschwindigkeit: Spanne monoton fallend, wahrer Wert immer drin,
//     ab der attributabhängigen Schwelle genau; sichtbare Werte (Abschluss, Tempo …) früher genau als
//     verdeckte (Ausdauer, Konzentration …); Schwellen je Spieler verschieden.
//  b) Marktwert/Gehalt fremder Spieler als Spanne (wahrer Wert drin), eigene Liga und Weltstars sehr genau.
//  c) Ø Stärke der stärksten Elf, Hinweis „geschätzt“ bei überwiegend kaum bekannter Elf.
//  d) Positionsvertrautheit als Spanne, Stammposition und eigene Spieler genau.
import type { Game } from '../src/game/state';
import type { Player, PlayerAttributes, Position } from '../src/types';
import { attrRule, famRule, famSpan, knownSpans, knowledgeOf, KNOW, shownPlayer } from '../src/game/knowledge';
import { spanAround, poolRows, knowCtx } from '../src/game/playerPool';
import { ATTR_CLASS, OV_EXACT } from '../src/data/attrKnowledge';
import { bestEleven, moneyAround, moneyKnowledge, valueSpan, wageSpan, MONEY_EXACT, trueMoney } from '../src/game/knownMoney';
import { skillOf } from '../src/engine/positionSkill';
import { isOwn, rowForPlayer } from '../src/game/knowledge';

type Ok = (c: unknown, msg: string) => void;
const KEYS = Object.keys(ATTR_CLASS) as (keyof PlayerAttributes)[];

export function checkSpans(g: Game, ok: Ok, foreign: Player[], own: Player[]): void {
  // a) Attribute
  {
    let bad = 0, n = 0;
    const thrBy: Record<string, number[]> = { sichtbar: [], mittel: [], verdeckt: [] };
    const sample = foreign.slice(0, 120);
    for (const p of sample) {
      for (const key of KEYS) {
        const r = attrRule(p.id, key);
        thrBy[ATTR_CLASS[key]].push(r.thr);
        const v = Math.round(p.attributes[key] ?? 0);
        let prev = spanAround(p.id, `a|${key}`, v, 0.03, r.scale, 1, 100, r.thr);
        for (let k = 0.05; k <= 0.99; k += 0.02) {
          const s = spanAround(p.id, `a|${key}`, v, k, r.scale, 1, 100, r.thr);
          n++;
          if (s.lo < prev.lo || s.hi > prev.hi || s.lo > v || s.hi < v) bad++;
          if (k >= r.thr && !(s.lo === v && s.hi === v)) bad++;
          prev = s;
        }
      }
    }
    ok(bad === 0, `Attribut-Spannen nicht monoton/genau ab Schwelle (${bad} von ${n})`);
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const ms = mean(thrBy.sichtbar), mm = mean(thrBy.mittel), mv = mean(thrBy.verdeckt);
    ok(ms + 0.08 < mm && mm + 0.08 < mv, `Schwellen je Klasse nicht gestaffelt (${ms.toFixed(2)} / ${mm.toFixed(2)} / ${mv.toFixed(2)})`);
    ok(Math.max(...thrBy.verdeckt) <= 0.97, 'Schwelle über 0,97 – Weltstars nie genau');
    const distinct = new Set(sample.map((p) => attrRule(p.id, 'shooting').thr.toFixed(3))).size;
    ok(distinct > sample.length * 0.5, `Schwelle je Spieler kaum verschieden (${distinct})`);
    // Pascals Beispiel: bei mittlerer Kenntnis ist der Abschluss oft schon genau, die Ausdauer noch eine Spanne.
    let shotExact = 0, stamExact = 0, mid = 0;
    for (const p of foreign) {
      const kp = knownSpans(g, p);
      if (!kp || kp.k < 0.7 || kp.k > 0.88) continue;
      mid++;
      if (kp.attr('shooting').exact) shotExact++;
      if (kp.attr('stamina').exact) stamExact++;
      ok(kp.attr('stamina').hi - kp.attr('stamina').lo >= kp.attr('shooting').hi - kp.attr('shooting').lo || ATTR_CLASS.stamina !== 'verdeckt', `${p.fullName}: Ausdauer schmaler als Abschluss`);
    }
    ok(mid === 0 || shotExact > stamExact * 2, `Abschluss nicht früher genau als Ausdauer (${shotExact} / ${stamExact} von ${mid})`);
    // Wunsch Pascal: Die Gesamtstärke ist als Erstes genau – vor jedem Einzelwert (und im Schnitt deutlich früher).
    {
      const allThr = sample.flatMap((p) => KEYS.map((key) => attrRule(p.id, key).thr));
      ok(Math.min(...allThr) > OV_EXACT, `Ein Einzelwert wird vor der Gesamtstärke genau (${Math.min(...allThr).toFixed(2)} ≤ ${OV_EXACT})`);
      let ovExactAttrNot = 0, attrExactOvNot = 0, seen = 0;
      for (const p of foreign) {
        const kp = knownSpans(g, p);
        const k = knowledgeOf(g, p);
        const ovEx = !kp || kp.ov.exact;
        if (k >= OV_EXACT) ok(ovEx, `${p.fullName}: Stärke bei Kenntnis ${k.toFixed(2)} nicht genau`);
        if (!kp) continue;
        seen++;
        const attrsExact = KEYS.filter((key) => kp.attr(key).exact).length;
        if (ovEx && attrsExact < KEYS.length) ovExactAttrNot++;
        if (!ovEx && attrsExact > 0) { attrExactOvNot++; }
      }
      ok(attrExactOvNot === 0, `${attrExactOvNot} Spieler mit genauem Einzelwert, aber Stärke noch als Spanne`);
      const meanThr = allThr.reduce((a, b) => a + b, 0) / allThr.length;
      console.log(`  Gesamtstärke genau ab Kenntnis ${OV_EXACT} (Einzelwerte frühestens ${Math.min(...allThr).toFixed(2)}, Ø ${meanThr.toFixed(2)}); Stärke genau, Einzelwerte noch offen: ${ovExactAttrNot} von ${seen}`);
    }
    // Sicht = Mitte der eigenen Spanne
    for (const p of foreign.slice(0, 60)) {
      const kp = knownSpans(g, p); if (!kp) continue;
      const v = shownPlayer(g, p);
      for (const key of ['shooting', 'stamina', 'decisions'] as const) ok(v.attributes[key] === kp.attr(key).mid, `${p.fullName}: Sicht-${key} ≠ Mitte`);
    }
    console.log(`  Attribute: Schwellen sichtbar ${ms.toFixed(2)} · mittel ${mm.toFixed(2)} · verdeckt ${mv.toFixed(2)}; Kenntnis 0,7–0,88: Abschluss genau ${shotExact}, Ausdauer genau ${stamExact} von ${mid}`);
  }

  // b) Marktwert/Gehalt
  {
    const ctx = knowCtx(g);
    let bad = 0, league = 0, leagueTight = 0, other = 0, otherSpan = 0, mono = 0;
    // Eigene, aber verliehene Spieler gelten als eigene (genauer Wert, unten geprüft), nicht als fremde.
    for (const p of foreign.filter((x) => !isOwn(g, x)).slice(0, 400)) {
      const r = rowForPlayer(g, p);
      const t = trueMoney(g, r);
      const v = valueSpan(g, p, ctx), w = wageSpan(g, p, ctx);
      if (!(v.lo <= t.value + 1e-6 && t.value <= v.hi + 1e-6)) bad++;
      const tw = p.contract.weeklyWage;
      if (!(w.lo <= tw + 1e-6 && tw <= w.hi + 1e-6)) bad++;
      const inLeague = ctx.leagueIds.has(p.clubId);
      if (inLeague) { league++; if (v.hi / Math.max(1, v.lo) <= 1.12) leagueTight++; }
      else { other++; if (!v.exact) otherSpan++; }
      // monoton in der Kenntnis
      let prev = moneyAround(p.id, 'mv', t.value, 0);
      for (let m = 0.05; m <= 1; m += 0.05) { const s = moneyAround(p.id, 'mv', t.value, m); if (s.lo < prev.lo - 1e-6 || s.hi > prev.hi + 1e-6) mono++; prev = s; }
      if (!moneyAround(p.id, 'mv', t.value, MONEY_EXACT).exact) mono++;
    }
    for (const p of own) { ok(valueSpan(g, p).exact && wageSpan(g, p).exact && valueSpan(g, p).lo === p.contract.transferValue, `${p.fullName}: eigener Marktwert nicht genau`); }
    ok(bad === 0, `Marktwert/Gehalt: wahrer Wert außerhalb der Spanne (${bad})`);
    ok(mono === 0, `Geld-Spanne nicht monoton (${mono})`);
    ok(league === 0 || leagueTight / league >= 0.9, `eigene Liga nicht sehr genau (${leagueTight}/${league} mit ≤ 12 %)`);
    // Weltstars: genau
    const top = poolRows(g).rows.filter((r) => !r.youth && r.clubId !== g.managedClubId).sort((a, b) => b.ov - a.ov).slice(0, 20);
    const year = Number(g.calendar.currentDate.slice(0, 4));
    const topExact = top.filter((r) => moneyKnowledge(g, r, knowledgeOf(g, r.id, ctx), ctx) >= MONEY_EXACT).length;
    if (year >= 1985) ok(topExact >= 17, `Weltstars Marktwert nicht genau (${topExact}/20)`);
    console.log(`  Marktwert/Gehalt: eigene Liga ${leagueTight}/${league} innerhalb ±12 %, übrige ${otherSpan}/${other} als Spanne, Top 20 der Welt genau ${topExact}/20`);
  }

  // c) Ø stärkste Elf
  {
    let est = 0, n = 0;
    const clubs = Object.values(g.clubs).filter((c) => c.id !== g.managedClubId && c.playerIds.length >= 11).slice(0, 40);
    for (const c of clubs) {
      const sq = c.playerIds.map((id) => g.players[id]).filter(Boolean);
      const e = bestEleven(g, sq);
      n++; if (e.estimated) est++;
      ok(e.n === 11 && e.avg > 0, `${c.name}: Elf ${e.n}, Ø ${e.avg}`);
      const all = Math.round(sq.reduce((s, p) => s + shownPlayer(g, p).overall, 0) / sq.length);
      ok(e.avg >= all, `${c.name}: Ø Elf ${e.avg} < Ø Kader ${all}`);
      ok(e.estimated === (e.vague * 2 > e.n), `${c.name}: Hinweis „geschätzt“ falsch`);
    }
    const mine = bestEleven(g, own);
    ok(!mine.estimated && mine.vague === 0, 'eigene Elf als geschätzt markiert');
    console.log(`  Ø stärkste Elf: ${n} Vereine, ${est} mit Hinweis „geschätzt“ (Kenntnis < ${KNOW.rough})`);
  }

  // d) Positionsvertrautheit
  {
    let bad = 0, unsure = 0, n = 0;
    const POS: Position[] = ['TW', 'IV', 'LV', 'RV', 'DM', 'ZM', 'OM', 'LM', 'RM', 'LA', 'RA', 'HS', 'MS'];
    for (const p of foreign.slice(0, 200)) {
      for (const pos of POS) {
        const v = Math.round(skillOf(p, pos)); const s = famSpan(p, pos, g); n++;
        if (s.lo > v || s.hi < v) bad++;
        if (pos === p.naturalPosition && !s.exact) bad++;
        if (!s.exact) unsure++;
        const r = famRule(p.id, pos);
        if (knowledgeOf(g, p) >= r.thr && !s.exact && pos !== p.naturalPosition) bad++;
      }
    }
    for (const p of own.slice(0, 20)) for (const pos of POS) if (!famSpan(p, pos, g).exact) bad++;
    ok(bad === 0, `Positionsvertrautheit: ${bad} Fehler`);
    ok(unsure > 0, 'keine unsichere Vertrautheit gefunden');
    console.log(`  Positionsvertrautheit: ${unsure} von ${n} geschätzt, wahrer Wert immer drin, Stammposition genau`);
  }
}
