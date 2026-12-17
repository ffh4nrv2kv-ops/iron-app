import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { startSyncLoop } from './lib/sync';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

const splash = document.getElementById('splash');
if (splash) { setTimeout(() => { splash.style.opacity = '0'; setTimeout(() => splash.remove(), 400); }, 350); }

startSyncLoop();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js', { scope: import.meta.env.BASE_URL, updateViaCache: 'none' }).then((reg) => reg.update()).catch(() => {});
  });
}
