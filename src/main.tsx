import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { CrashScreen } from './ui/CrashScreen';
import './styles';
import { initI18n } from './i18n';
import { loadSettings } from './engine/save';

// Sprache vor dem ersten Bild laden (src/i18n), sonst blitzt kurz Deutsch auf.
void initI18n(loadSettings().language).finally(() => ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <CrashScreen>
      <App />
    </CrashScreen>
  </React.StrictMode>,
));
