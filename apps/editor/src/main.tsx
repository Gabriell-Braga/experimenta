import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';
import { ToastProvider } from './ui';

// Deploy novo troca o nome dos arquivos: aba aberta antes não acha mais a tela pedida. Recarrega uma vez.
addEventListener('vite:preloadError', (e) => {
  const last = Number(sessionStorage.getItem('abt.reload') ?? 0);
  if (Date.now() - last < 30_000) return;
  e.preventDefault();
  sessionStorage.setItem('abt.reload', String(Date.now()));
  location.reload();
});

createRoot(document.getElementById('root')!).render(
  <ToastProvider>
    <App />
  </ToastProvider>,
);
