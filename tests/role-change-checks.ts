// =============================================================================
// Prüfungen „Rolle im Gespräch verändern“ (Wunsch Pascal 11/2026), Teil von `npm run test:roles`.
//   1) Rechnung (engine/roleChange.ts): stimmt die Begründung, nehmen Spieler eine
//      Rückstufung deutlich öfter hin; Loyale/Profis öfter als Ehrgeizige; Vertragsrolle
//      kostet Glaubwürdigkeit; vorgeschobene Gründe werden durchschaut.
//   2) Spielablauf (game/roleChange.ts): Rolle, Herkunft, Folgen, Sperre durch Wochenlimit.
// =============================================================================
import { judgeReason, roleChangeReaction, type RoleChangeIn, type RoleFacts } from '../src/engine/roleChange';
import { holdRoleChange, roleChangeOptions, roleReasonOptions } from '../src/game/roleChange';
import { roleTopics } from '../src/game/roleTalk';
import type { Game } from '../src/game/state';
import type { Player } from '../src/types';
import { personOf } from '../src/game/person';

export function roleChangeChecks(g: Game, own: () => Player[], expect: (c: unknown, m: string) => void): void {
  // ------------------------------------------------------------ 1) Rechnung
  const facts: RoleFacts = { age: 26, rating: 5.8, rated: 12, teamRating: 5.3, ratio: 1, better: 0, starters: 2, inPlan: true, growth: 0, newcomer: null, sinceInjury: null };
  const jTrue = judgeReason('leistung', 'down', { ...facts, rating: 4.0 });
  const jFalse = judgeReason('leistung', 'down', facts);
  const jAgeYoung = judgeReason('alter', 'down', facts);
  expect(jTrue.truth >= 0.7 && jFalse.truth < 0.4 && jAgeYoung.truth < 0.2, `Begründung falsch beurteilt (${jTrue.truth}/${jFalse.truth}/${jAgeYoung.truth})`);
  const base: Omit<RoleChangeIn, 'h' | 'judge' | 'pe'> = { from: 'key', to: 'rotation', base: 'key', promise: null, reason: 'leistung', professionalism: 55, age: 26, trust: 70, sinceChange: null, wear: 1 };
  const rate = (judge = jTrue, pe = { ehrgeiz: 50, loyalitaet: 50, rampenlicht: 50 }, extra: Partial<RoleChangeIn> = {}) => {
    let ok = 0, caught = 0, out = 0, trust = 0;
    for (let i = 0; i < 200; i++) {
      const r = roleChangeReaction({ ...base, judge, pe, ...extra, h: (i + 0.5) / 200 });
      if (r.success) ok++; if (r.caught) caught++; if (r.wantsOut) out++; trust += r.trust;
    }
    return { ok: ok / 200, caught: caught / 200, out: out / 200, trust: trust / 200 };
  };
  const t = rate(), f = rate(jFalse);
  const loyal = rate(jTrue, { ehrgeiz: 35, loyalitaet: 80, rampenlicht: 35 }), ego = rate(jTrue, { ehrgeiz: 85, loyalitaet: 30, rampenlicht: 85 });
  const contract = rate(jTrue, undefined, { promise: 'neg' });
  console.log(`Rolle ändern (Stamm → Rotation): stimmt ${Math.round(t.ok * 100)} %, vorgeschoben ${Math.round(f.ok * 100)} % (durchschaut ${Math.round(f.caught * 100)} %), loyal ${Math.round(loyal.ok * 100)} %, ehrgeizig ${Math.round(ego.ok * 100)} % (Wechselwunsch ${Math.round(ego.out * 100)} %), Vertragsrolle ${Math.round(contract.ok * 100)} % / Glaubwürdigkeit ${contract.trust.toFixed(1)}`);
  expect(t.ok > f.ok + 0.3, 'Wahre Begründung wird nicht deutlich öfter angenommen');
  expect(f.caught > 0.3 && t.caught === 0, 'Vorgeschobene Begründung wird nicht durchschaut');
  expect(loyal.ok > ego.ok + 0.2 && ego.out > loyal.out, 'Charakter wirkt nicht');
  expect(contract.ok < t.ok && contract.trust <= -5, 'Vertraglich zugesagte Rolle zurückzunehmen kostet nichts');
  const up = rate(judgeReason('konkurrenz', 'up', facts), undefined, { from: 'rotation', to: 'key', reason: 'konkurrenz' });
  const farUp = rate(judgeReason('vertrauen', 'up', facts), undefined, { from: 'backup', to: 'star', base: 'backup', reason: 'vertrauen', trust: 30 });
  expect(up.ok > 0.8 && farUp.ok < 0.4, `Größere Rolle: realistisch ${up.ok}, Luftschloss ${farUp.ok}`);
  // Hochstufen mit unpassender Begründung: ohne ein einziges Spiel „für Leistung“ → skeptisch.
  const noGames = rate(judgeReason('leistung', 'up', { ...facts, rated: 0, rating: 0 }), undefined, { from: 'rotation', to: 'key', reason: 'leistung' });
  console.log(`Hochstufen „Leistung“ ohne Spiel: glaubt ${Math.round(noGames.ok * 100)} %, durchschaut ${Math.round(noGames.caught * 100)} % (passende Begründung ${Math.round(up.ok * 100)} %)`);
  expect(noGames.ok < 0.5 && noGames.caught > 0.3 && up.ok > noGames.ok + 0.35, `Hochstufen mit unpassender Begründung nicht skeptisch (${noGames.ok}/${noGames.caught})`);

  // ------------------------------------------------------------ 2) Spielablauf
  const ps = own().filter((p) => p.role && p.naturalPosition !== 'TW');
  const p = ps.find((x) => x.role!.r === 'key' || x.role!.r === 'star') ?? ps[0];
  expect(roleTopics(g, p.id).some((x) => x.kind === 'rolle_neu'), 'Thema „Rolle verändern“ fehlt');
  const opts = roleChangeOptions(g, p.id);
  expect(opts.length === 6 && opts.find((o) => o.current)?.disabled, 'Rollenauswahl unvollständig');
  const down = opts.find((o) => !o.disabled && o.r === 'rotation') ?? opts.find((o) => !o.disabled)!;
  const reasons = roleReasonOptions(g, p.id, down.r);
  expect(reasons.length >= 4 && reasons.every((r) => r.judge.fact && r.chance > 0), 'Begründungen ohne Einschätzung');
  const trust0 = personOf(g).promiseTrust ?? 70, from = p.role!.r, src0 = p.role!.src;
  const res = holdRoleChange(g, p.id, down.r, reasons[0].key);
  console.log(`Gespräch ${p.lastName}: ${from} → ${p.role!.r} (${reasons[0].label}): ${res.text} „${res.quote}“ | ${res.effects.join(', ')}`);
  expect(res.ok && p.role!.r === down.r, 'Rolle nicht geändert');
  const isUp = ['backup', 'prospect', 'sub', 'rotation', 'key', 'star'].indexOf(down.r) > ['backup', 'prospect', 'sub', 'rotation', 'key', 'star'].indexOf(from);
  expect(p.role!.src === (isUp ? 'talk' : 'set'), `Herkunft falsch (${p.role!.src})`);
  if (!isUp && (src0 === 'neg' || src0 === 'talk')) expect((personOf(g).promiseTrust ?? 70) < trust0, 'Zurückgenommene Zusage kostet keine Glaubwürdigkeit');
  const again = holdRoleChange(g, p.id, from, reasons[0].key);
  expect(!again.ok, 'Zweites Gespräch am selben Tag möglich');
}
