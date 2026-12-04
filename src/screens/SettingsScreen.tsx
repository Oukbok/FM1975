import { AppSettings, DisplayMode } from '../engine/save';
import { RESOLUTION_GROUPS } from '../ui/DisplayFrame';
import { useState } from 'react';
import Select from '../ui/Select';
import { previewClick } from '../ui/clickSound';
import { DESK_DEFAULT, DESK_WOODS, deskThumb } from '../ui/desk';

// -----------------------------------------------------------------------------
// EINSTELLUNGEN
// -----------------------------------------------------------------------------
export function SettingsScreen({ settings, onBack, onSave }: {
  settings: AppSettings; onBack: () => void; onSave: (s: AppSettings) => void;
}) {
  const [s, setS] = useState<AppSettings>(settings);
  const save = () => { onSave(s); onBack(); };
  return (
    <div className="menu-panel wide">
      <div className="row"><h2 style={{ margin: 0 }}>Einstellungen</h2><button className="b3 b3-s" onClick={onBack}>← Zurück</button></div>
      <div className="card mt16">
        <label className="dim mini" style={{ display: 'block' }}>Standard-Spieltempo: <b className="accent-text">{s.speedMs} ms/Tag</b></label>
        <input type="range" min={300} max={1600} step={100} value={s.speedMs} onChange={(e) => setS({ ...s, speedMs: +e.target.value })} style={{ width: '100%' }} />
        <div className="toggle-row mt16">
          <label className="toggle-item">
            <input type="checkbox" checked={s.autosave} onChange={(e) => setS({ ...s, autosave: e.target.checked })} />
            <span className={`toggle ${s.autosave ? 'on' : ''}`}></span>
            Automatisch speichern (Saisonende &amp; Meilensteine)
          </label>
          <label className="toggle-item">
            <input type="checkbox" checked={s.soundEnabled} onChange={(e) => setS({ ...s, soundEnabled: e.target.checked })} />
            <span className={`toggle ${s.soundEnabled ? 'on' : ''}`}></span>
            Ton: Klickgeräusch bei jedem Klick
          </label>
          {s.soundEnabled && (
            <label className="dim mini" style={{ display: 'block', paddingLeft: 4 }}>
              Lautstärke: <b className="accent-text">{s.clickVolume ?? 60}%</b>
              <button type="button" className="b3 b3-s" style={{ marginLeft: 10 }} onClick={() => previewClick(s.clickVolume ?? 60)}>Probe</button>
              <input type="range" min={5} max={100} step={5} value={s.clickVolume ?? 60}
                onChange={(e) => setS({ ...s, clickVolume: +e.target.value })}
                onPointerUp={(e) => previewClick(+(e.target as HTMLInputElement).value)} style={{ width: '100%' }} />
            </label>
          )}
          <label className="toggle-item">
            <input type="checkbox" checked={s.briefingAuto !== false} onChange={(e) => setS({ ...s, briefingAuto: e.target.checked })} />
            <span className={`toggle ${s.briefingAuto !== false ? 'on' : ''}`}></span>
            Saison-Briefing automatisch anzeigen (Spielstart &amp; Saisonwechsel)
          </label>
          <label className="toggle-item">
            <input type="checkbox" checked={s.briefingIntro !== false} onChange={(e) => setS({ ...s, briefingIntro: e.target.checked })} />
            <span className={`toggle ${s.briefingIntro !== false ? 'on' : ''}`}></span>
            Auftakt-Animation vor dem Saison-Briefing zeigen
          </label>
          <label className="toggle-item">
            <input type="checkbox" checked={s.transferWindowShow !== false} onChange={(e) => setS({ ...s, transferWindowShow: e.target.checked })} />
            <span className={`toggle ${s.transferWindowShow !== false ? 'on' : ''}`}></span>
            Top-Transfers und Transferbilanz nach jedem Transferfenster zeigen
          </label>
          <label className="toggle-item">
            <input type="checkbox" checked={s.prematchScreen !== false} onChange={(e) => setS({ ...s, prematchScreen: e.target.checked })} />
            <span className={`toggle ${s.prematchScreen !== false ? 'on' : ''}`}></span>
            Vorschau „Nächstes Spiel“ vor jedem eigenen Spiel zeigen (sonst Knöpfe oben rechts)
          </label>
        </div>
      </div>

      {/* --- Spiel --- */}
      <div className="card mt16">
        <h3 style={{ margin: '0 0 4px' }}>Ereignisse</h3>
        <p className="dim mini" style={{ margin: '0 0 14px' }}>
          Wie oft Zufallsereignisse für Spieler und Verein auftreten (Heimweh, Disziplinfälle, Mäzen, Fanprotest, Grippewelle …).
        </p>
        <div className="seg-group">
          {(['wenige', 'normal', 'viele'] as const).map((f) => (
            <button key={f} type="button" className={`seg-btn ${(s.eventFrequency ?? 'normal') === f ? 'active' : ''}`}
              onClick={() => setS({ ...s, eventFrequency: f })}>{f.charAt(0).toUpperCase() + f.slice(1)}</button>
          ))}
        </div>
      </div>

      {/* --- Spielbericht --- */}
      <div className="card mt16">
        <h3 style={{ margin: '0 0 4px' }}>Spielbericht nach dem Simulieren</h3>
        <p className="dim mini" style={{ margin: '0 0 14px' }}>
          Ob nach „Simulieren“ der Spielbericht als Fenster erscheint. Der Bericht bleibt immer unter Aufstellung › Spielplan abrufbar, das Ergebnis steht auch in der Zeitung.
        </p>
        <div className="seg-group">
          {([['immer', 'Immer'], ['pokal', 'Nur Pokal & Europapokal'], ['nie', 'Nie']] as const).map(([v, l]) => (
            <button key={v} type="button" className={`seg-btn ${(s.matchReport ?? 'immer') === v ? 'active' : ''}`}
              onClick={() => setS({ ...s, matchReport: v })}>{l}</button>
          ))}
        </div>
      </div>

      {/* --- Gehälter --- */}
      <div className="card mt16">
        <h3 style={{ margin: '0 0 4px' }}>Gehälter</h3>
        <p className="dim mini" style={{ margin: '0 0 14px' }}>
          Wie Gehälter im ganzen Spiel angezeigt und in Verhandlungen eingegeben werden. Gerechnet wird intern unverändert.
        </p>
        <div className="seg-group">
          {([['jahr', 'Pro Jahr'], ['woche', 'Pro Woche']] as const).map(([v, l]) => (
            <button key={v} type="button" className={`seg-btn ${(s.wagePeriod ?? 'jahr') === v ? 'active' : ''}`}
              onClick={() => setS({ ...s, wagePeriod: v })}>{l}</button>
          ))}
        </div>
      </div>

      {/* --- Pokalauslosung --- */}
      <div className="card mt16">
        <h3 style={{ margin: '0 0 4px' }}>Pokalauslosung</h3>
        <p className="dim mini" style={{ margin: '0 0 14px' }}>
          Am Auslosungstag zeigt das Spiel die Ziehung als Show (Zeit steht still). Eine Nachricht kommt immer; Wiederholungen findest du unter Wettbewerbe › Pokal und International.
        </p>
        <div className="seg-group">
          {([['immer', 'Immer'], ['eigener', 'Mit eigenem Verein'], ['aus', 'Nur Nachricht']] as const).map(([v, l]) => (
            <button key={v} type="button" className={`seg-btn ${(s.drawShow ?? 'immer') === v ? 'active' : ''}`}
              onClick={() => setS({ ...s, drawShow: v })}>{l}</button>
          ))}
        </div>
      </div>

      {/* --- Hallenturniere --- */}
      <div className="card mt16">
        <h3 style={{ margin: '0 0 4px' }}>Hallenturniere</h3>
        <p className="dim mini" style={{ margin: '0 0 14px' }}>
          Am Turniertag deines Vereins (Winterpause bis 2004) das Hallenturnier als Show spielen – jedes eigene Spiel im kurzen Textmodus oder als Ergebnis, „Alles simulieren“ jederzeit. Aus: Das Turnier läuft im Hintergrund, das Ergebnis kommt als Nachricht.
        </p>
        <div className="seg-group">
          {([['an', 'Als Show spielen'], ['aus', 'Im Hintergrund']] as const).map(([v, l]) => (
            <button key={v} type="button" className={`seg-btn ${(s.indoorShow ?? 'an') === v ? 'active' : ''}`}
              onClick={() => setS({ ...s, indoorShow: v })}>{l}</button>
          ))}
        </div>
        <p className="dim mini" style={{ margin: '14px 0 14px' }}>
          Qualifikation für das Hallenfinale (1988–2001): wie in der Wirklichkeit nach dem Schnitt (Ø Punkte je Spiel über alle besuchten Turniere) oder nach Platzierungspunkten je Turnier (Sieger 10, Zweiter 7, Dritter 5, Vierter 4, dahinter 3/2/1 – wer oft und weit vorne landet, fährt hin; Gleichstand nach Schnitt).
        </p>
        <div className="seg-group">
          {([['schnitt', 'Schnitt (historisch)'], ['platz', 'Platzierungspunkte']] as const).map(([v, l]) => (
            <button key={v} type="button" className={`seg-btn ${(s.indoorScoring ?? 'schnitt') === v ? 'active' : ''}`}
              onClick={() => setS({ ...s, indoorScoring: v })}>{l}</button>
          ))}
        </div>
      </div>

      {/* --- Ehrungen --- */}
      <div className="card mt16">
        <h3 style={{ margin: '0 0 4px' }}>Ehrungen</h3>
        <p className="dim mini" style={{ margin: '0 0 14px' }}>
          Die Besten der Saison (nach dem letzten Ligaspieltag) und die Gala zum Kristallstern (20. Dezember) als Zeremonie zeigen – oder nur als Nachricht. Alle Jahrgänge stehen unter Wettbewerbe › Auszeichnungen.
        </p>
        <div className="seg-group">
          {([['an', 'Zeremonie zeigen'], ['aus', 'Nur Nachricht']] as const).map(([v, l]) => (
            <button key={v} type="button" className={`seg-btn ${(s.awardsShow ?? 'an') === v ? 'active' : ''}`}
              onClick={() => setS({ ...s, awardsShow: v })}>{l}</button>
          ))}
        </div>
      </div>

      {/* --- Bewertungsrunde --- */}
      <div className="card mt16">
        <h3 style={{ margin: '0 0 4px' }}>Bewertungsrunde</h3>
        <p className="dim mini" style={{ margin: '0 0 14px' }}>
          Auf- und Abwertungen deines Kaders als Show mit Begründung je Spieler oder als kompakte Liste. Die Begründungen stehen immer auch im Spielerprofil (Reiter Entwicklung).
        </p>
        <div className="seg-group">
          {([['an', 'Als Show'], ['aus', 'Kompakte Liste']] as const).map(([v, l]) => (
            <button key={v} type="button" className={`seg-btn ${(s.ratingShow ?? 'an') === v ? 'active' : ''}`}
              onClick={() => setS({ ...s, ratingShow: v })}>{l}</button>
          ))}
        </div>
        <div className="seg-group mt8">
          {([['langsam', 'Langsam'], ['normal', 'Normal'], ['schnell', 'Schnell']] as const).map(([v, l]) => (
            <button key={v} type="button" className={`seg-btn ${(s.ratingSpeed ?? 'normal') === v ? 'active' : ''}`}
              onClick={() => setS({ ...s, ratingSpeed: v })}>{l}</button>
          ))}
        </div>
      </div>

      {/* --- Anzeige & Auflösung --- */}
      <div className="card mt16">
        <h3 style={{ margin: '0 0 4px' }}>Anzeige</h3>
        <p className="dim mini" style={{ margin: '0 0 14px' }}>
          Auflösung, Anzeige-Modus und UI-Skalierung. Für die spätere Steam-Version vorbereitet.
        </p>

        <label className="dim mini" style={{ display: 'block' }}>Auflösung</label>
        <Select
          value={s.resolution}
          onChange={(v) => setS({ ...s, resolution: v })}
          style={{ marginTop: 4 }}
        >
          <option value="auto">Automatisch (native Desktop-Auflösung)</option>
          {RESOLUTION_GROUPS.map((g) => (
            <optgroup key={g.label} label={g.label}>
              {g.options.map((o) => (
                <option key={o} value={o}>{o.replace('x', ' × ')}</option>
              ))}
            </optgroup>
          ))}
        </Select>

        <label className="dim mini mt16" style={{ display: 'block' }}>Anzeige-Modus</label>
        <div className="seg-group mt4">
          {([
            ['window', 'Fenster'],
            ['borderless', 'Randlos'],
            ['fullscreen', 'Vollbild'],
          ] as [DisplayMode, string][]).map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={`seg-btn ${s.displayMode === val ? 'active' : ''}`}
              onClick={() => setS({ ...s, displayMode: val })}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="dim mini mt16" style={{ display: 'block' }}>
          UI-Skalierung: <b className="accent-text">{s.uiScale}%</b>
        </label>
        <input
          type="range"
          min={80}
          max={150}
          step={5}
          value={s.uiScale}
          onChange={(e) => setS({ ...s, uiScale: +e.target.value })}
          style={{ width: '100%' }}
        />
        <div className="row-between dim micro" style={{ marginTop: 2 }}>
          <span>80%</span><span>100%</span><span>150%</span>
        </div>
        <p className="dim mini" style={{ margin: '10px 0 0' }}>
          Das Spiel ist für 4K gestaltet und wird auf jedem Bildschirm 1:1 verkleinert – alles behält dieselben Proportionen.
          Wirkt es auf einem kleinen Bildschirm zu klein, hilft eine höhere UI-Skalierung (mehr Platz je Element, weniger Inhalt je Seite).
        </p>
        <label className="dim mini mt16" style={{ display: 'block' }}>Tischplatte (Hintergrund hinter allen Seiten)</label>
        <div className="desk-pick mt4">
          {DESK_WOODS.map((w) => (
            <button key={w.id} type="button" className={`desk-opt ${(s.desk ?? DESK_DEFAULT) === w.id ? 'desk-on' : ''}`} aria-pressed={(s.desk ?? DESK_DEFAULT) === w.id}
              onClick={() => setS({ ...s, desk: w.id })}>
              <img src={deskThumb(w.id)} alt="" draggable={false} />
              <span>{w.label}</span>
            </button>
          ))}
        </div>
        <div className="toggle-row mt16">
          <label className="toggle-item">
            <input type="checkbox" checked={!!s.fontLift} onChange={(e) => setS({ ...s, fontLift: e.target.checked })} />
            <span className={`toggle ${s.fontLift ? 'on' : ''}`}></span>
            Schrift auf kleinen Bildschirmen vergrößern (Laptop, Steam Deck – Spalten werden dann enger)
          </label>
        </div>
      </div>

      {/* --- Textmodus --- */}
      <div className="card mt16">
        <h3 style={{ margin: '0 0 4px' }}>Textmodus</h3>
        <p className="dim mini" style={{ margin: '0 0 14px' }}>
          So läuft dein Spiel im Textmodus ab. Alle Optionen kannst du auch während des Spiels unter „Einstellungen“ ändern.
        </p>
        <label className="dim mini" style={{ display: 'block' }}>Lesetempo</label>
        <div className="seg-group mt4">
          {(['langsam', 'normal', 'schnell', 'rasant'] as const).map((v) => (
            <button key={v} type="button" className={`seg-btn ${(s.matchTextSpeed ?? 'normal') === v ? 'active' : ''}`}
              onClick={() => setS({ ...s, matchTextSpeed: v })}>
              {v === 'langsam' ? 'Langsam' : v === 'normal' ? 'Normal' : v === 'schnell' ? 'Schnell' : 'Rasant'}
            </button>
          ))}
        </div>
        <div className="toggle-row mt16">
          <label className="toggle-item">
            <input type="checkbox" checked={s.matchSuspense !== false} onChange={(e) => setS({ ...s, matchSuspense: e.target.checked })} />
            <span className={`toggle ${s.matchSuspense !== false ? 'on' : ''}`}></span>
            Spannungsmoment bei Großchancen
          </label>
          <label className="toggle-item">
            <input type="checkbox" checked={s.matchHalftimeTalk !== false} onChange={(e) => setS({ ...s, matchHalftimeTalk: e.target.checked })} />
            <span className={`toggle ${s.matchHalftimeTalk !== false ? 'on' : ''}`}></span>
            Zur Halbzeit anhalten (Wechsel-Bildschirm mit Ansprache)
          </label>
          <label className="toggle-item">
            <input type="checkbox" checked={!!s.matchAutoSubs} onChange={(e) => setS({ ...s, matchAutoSubs: e.target.checked })} />
            <span className={`toggle ${s.matchAutoSubs ? 'on' : ''}`}></span>
            Automatische Auswechslungen (Co-Trainer)
          </label>
        </div>
      </div>

      <button className="b3 b3-primary mt16" style={{ alignSelf: 'center', padding: '11px 34px' }} onClick={save}>Speichern</button>
    </div>
  );
}
