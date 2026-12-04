import { SaveBrowser } from '../components/SaveBrowser';

// -----------------------------------------------------------------------------
// SPIEL LADEN (Startbildschirm) – dasselbe Fenster wie im Spiel (components/SaveBrowser.tsx):
// eigene Spielstände + Test-Vorlagen.
// -----------------------------------------------------------------------------
export function LoadGameScreen({ onBack, onLoad }: { onBack: () => void; onLoad: (slot: string) => unknown }) {
  return <SaveBrowser mode="load" onClose={onBack} onLoad={onLoad} closeLabel="Zurück" />;
}
