// =============================================================================
// Verein › Fans › Fanszene – Gruppen der Kurve je Epoche (engine/fanScene.ts),
// Publikumslieblinge und Identifikationsfiguren (game/rivalryGame.ts).
// =============================================================================
import type { Game } from '../../../game/state';
import { homeCountryOf } from '../../../game/state';
import { ensureFanState, favKindOf, favReasons } from '../../../game/rivalryGame';
import { ensureEnvironment } from '../../../game/environmentGame';
import { FAN_GROUP_CARES, FAN_GROUP_LABEL, groupMoodWord, sceneRisk, upcomingShift } from '../../../engine/fanScene';
import { fanEra } from '../../../engine/environment';
import { seasonsAtClub } from '../../../engine/playerTraits';
import { yearOf } from '../../../engine/economy';
import { PlayerLink } from '../../../components/playerMenu/PlayerLink';
import { DashBox, DashPage, Empty, KV } from '../../../ui/DashPage';

export function FanSceneTab({ g }: { g: Game }) {
  const env = ensureEnvironment(g);
  const st = ensureFanState(g, env);
  const year = yearOf(g.calendar.currentDate);
  const era = fanEra(year);
  const groups = [...st.scene.groups].sort((a, b) => b.share - a.share);
  const risk = sceneRisk(st.scene);
  const next = upcomingShift(year, homeCountryOf(g));
  const favs = st.favs.map((f) => ({ f, p: g.players[f.id] })).filter((x) => x.p)
    .sort((a, b) => (a.f.kind === b.f.kind ? seasonsAtClub(b.p) - seasonsAtClub(a.p) : a.f.kind === 'icon' ? -1 : 1));

  return (
    <DashPage>
      <DashBox title="Die Kurve" info="fanszene" span={2} right={era.name} flush>
        <div className="rl fx-groups">
          {groups.map((gr) => (
            <div key={gr.kind} className="rl-row fx-group">
              <span className="fx-group-main">
                <span className="rl-name"><b>{gr.name}</b></span>
                <span className="rl-dim">{FAN_GROUP_LABEL[gr.kind]} · seit {gr.founded}</span>
              </span>
              <span className="fx-share" title="Anteil an der Kurve"><span style={{ width: `${Math.round(gr.share * 100)}%` }} /></span>
              <span className="rl-num rl-dim">{Math.round(gr.share * 100)} %</span>
              <span className="fx-mood">{groupMoodWord(gr.mood, gr.kind)}</span>
            </div>
          ))}
        </div>
      </DashBox>

      <DashBox title="Publikumslieblinge" info="publikumsliebling" right={favs.length || undefined}>
        {favs.length ? favs.map(({ f, p }) => (
          <KV key={f.id} k={<PlayerLink id={f.id}>{p.fullName}</PlayerLink>}
            v={<span data-nolink title={favReasons(p, g).join(', ')}>{favKindOf(p, g) === 'icon' ? 'Identifikationsfigur' : 'Publikumsliebling'} · {seasonsAtClub(p)} J. · {favReasons(p, g)[0]}</span>} />
        )) : <Empty icon="fans">Noch kein Publikumsliebling. Dafür braucht ein Spieler viele Jahre im Verein und besondere Leistungen.</Empty>}
        <div className="dnote mt8">Lieblinge heben die Stimmung. Verkaufst du einen – erst recht an einen Rivalen –, nehmen die Fans es dir übel.</div>
      </DashBox>

      <DashBox title="Worauf die Gruppen achten" span={2}>
        {groups.map((gr) => <KV key={gr.kind} k={FAN_GROUP_LABEL[gr.kind]} v={<span className="fx-cares">{FAN_GROUP_CARES[gr.kind]}</span>} />)}
      </DashBox>

      <DashBox title="Fankultur der Epoche" info="fanszene">
        <KV k="Epoche" v={era.name} strong />
        <div className="dnote">{era.text}</div>
        <KV k="Sicherheitslage" v={risk >= 1.3 ? 'angespannt' : risk >= 1.08 ? 'unruhig' : risk <= 0.92 ? 'friedlich' : 'normal'} />
        {next && <><div className="dsec">Was kommt</div><div className="dnote">{next}</div></>}
      </DashBox>
    </DashPage>
  );
}
