import { AppSettings } from '../../engine/save';
import type { Game } from '../../game/state';
import { pressFreq, setPressFreq, pressFreqOf } from '../../game/pressConf/freq';
import { coachGuideOn, setCoachGuide } from '../../game/coachGuide';
import { SettingsScreen } from '../../screens/SettingsScreen';
import { SaveBrowser } from '../../components/SaveBrowser';

// --- EINSTELLUNGEN (als Overlay) --------------------------------------------
export function SettingsModal({ g, settings, onClose, onSave }: {
  g: Game; settings: AppSettings; onClose: () => void; onSave: (s: AppSettings) => void;
}) {
  // Interview-Häufigkeit gehört dem Manager (game/pressConf/freq.ts): im Fenster der Wert des Spielstands,
  // beim Speichern in den Spielstand; die Vorgabe für neue Spiele bleibt unberührt.
  // Ebenso die Co-Trainer-Hinweise der ersten Saison (game/coachGuide.ts).
  const shown: AppSettings = { ...settings, pressConf: pressFreq(g), coachGuide: coachGuideOn(g) };
  const save = (s: AppSettings) => {
    setPressFreq(g, pressFreqOf(s.pressConf));
    if (!!s.coachGuide !== coachGuideOn(g)) setCoachGuide(g, !!s.coachGuide);
    onSave({ ...s, pressConf: settings.pressConf, coachGuide: settings.coachGuide });
  };
  return (
    <div className="modal-overlay stw-overlay" onClick={onClose}>
      {/* Papierfenster mit Reitern, feste Größe (screens/SettingsScreen.tsx, CSS 31-settings.css). */}
      <SettingsScreen settings={shown} onBack={onClose} onSave={save} inGame />
    </div>
  );
}

// --- SPEICHERN / LADEN (gemeinsames Overlay) --------------------------------
// Dasselbe Fenster wie Startbildschirm › Spiel laden (components/SaveBrowser.tsx).
export function SaveLoadModal({ mode, currentSlot, onClose, onSave, onLoad }: {
  mode: 'save' | 'load';
  currentSlot: string | null;
  onClose: () => void;
  onSave: (slot: string, name: string) => void;
  onLoad: (slot: string) => void;
}) {
  return (
    <div className="modal-overlay svb-overlay" onClick={onClose}>
      <SaveBrowser mode={mode} currentSlot={currentSlot} onClose={onClose} onSave={onSave} onLoad={onLoad} />
    </div>
  );
}
