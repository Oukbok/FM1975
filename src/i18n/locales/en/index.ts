// Wörterbuch en (Deutsch → en), aufgeteilt nach Bereichen. Erzeugt von scripts/i18n/index-gen.mjs.
import type { Dict } from '../../engine';
import _common from './common.json';
import _components from './components.json';
import _mgr_skills from './mgr-skills.json';
import _screens from './screens.json';
import _shell from './shell.json';
import _ui from './ui.json';
const dicts: Dict[] = [_common, _components, _mgr_skills, _screens, _shell, _ui];
export default dicts;
