import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { CrashScreen } from './ui/CrashScreen';
import './styles';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <CrashScreen>
      <App />
    </CrashScreen>
  </React.StrictMode>,
);
