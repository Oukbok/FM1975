import { AppSettings } from '../../engine/save';
import { SettingsScreen } from '../../screens/SettingsScreen';
import { SaveBrowser } from '../../components/SaveBrowser';

// --- EINSTELLUNGEN (als Overlay) --------------------------------------------
export function SettingsModal({ settings, onClose, onSave }: {
  settings: AppSettings; onClose: () => void; onSave: (s: AppSettings) => void;
}) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      {/* Einstellungen sind länger als der Bildschirm: der Inhalt scrollt im Fenster. */}
      <div className="modal modal-scroll" style={{ maxWidth: 640, width: '100%' }} onClick={(e) => e.stopPropagation()}>
        <SettingsScreen settings={settings} onBack={onClose} onSave={onSave} />
      </div>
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
