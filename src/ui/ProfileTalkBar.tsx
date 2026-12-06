// Leiste über einem Profil, das aus dem Verhandlungstisch geöffnet wurde (Wunsch Pascal 6.12.2026,
// Mockup „profile-page-mockups/10“): die Verhandlung wartet, die Zeit steht; der Knopf schließt
// alle Profile und zeigt den Tisch wieder. CSS: styles/28-profile-page.css.
import Icon from '../components/Icon';
import { closeAllProfiles } from './closeProfiles';

export function ProfileTalkBar({ label }: { label: string }) {
  return (
    <div className="prof-talkbar" onClick={(e) => e.stopPropagation()}>
      <span className="prof-talkbar-t">Verhandlung läuft</span>
      <span className="prof-talkbar-s">{label ? `${label} · ` : ''}die Zeit steht, bis du zurück bist</span>
      <span className="prof-talkbar-fill" />
      <button type="button" className="b3 b3-primary prof-talkbar-btn" onClick={closeAllProfiles}>
        <Icon name="navPrev" size={18} /><span>Zurück zum Verhandlungstisch</span>
      </button>
    </div>
  );
}
