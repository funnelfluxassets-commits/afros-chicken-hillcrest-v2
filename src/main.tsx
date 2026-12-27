import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { initAutoVersionCheck } from './services/versionCheck';

initAutoVersionCheck();
if (typeof window !== 'undefined') {
  (window as any).__AFROS_V2_BUILD__ = '2026.12.27.2';
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
