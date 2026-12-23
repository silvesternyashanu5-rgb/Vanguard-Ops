import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import {
  attachServiceWorkerRegistration,
  startLiveUpdateMonitor,
} from './services/liveUpdateService.ts';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  void (async () => {
    if (!import.meta.env.PROD) {
      try {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(reg => reg.unregister()));
      } catch {
        // Ignore SW cleanup errors inside restricted iframes
      }
      if ('caches' in window) {
        try {
          const cacheNames = await window.caches.keys();
          await Promise.all(
            cacheNames
              .filter(name => name.startsWith('vanguard-dev-'))
              .map(name => window.caches.delete(name))
          );
        } catch {
          // Ignore cache cleanup errors
        }
      }
      return;
    }

    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        regs
          .filter(reg => {
            const scriptUrl =
              reg.active?.scriptURL ||
              reg.waiting?.scriptURL ||
              reg.installing?.scriptURL ||
              '';
            return scriptUrl.length > 0 && !scriptUrl.includes('/pwa-sw.js');
          })
          .map(reg => reg.unregister())
      );
    } catch {
      // Ignore legacy SW cleanup errors inside restricted iframes
    }

    try {
      registerSW({
        immediate: true,
        onRegisteredSW(_swUrl, registration) {
          if (registration) {
            attachServiceWorkerRegistration(registration);
          }
        },
        onRegisterError(err) {
          console.warn('Service worker registration skipped:', err);
        },
      });
    } catch {
      // Ignore registration errors in environments without SW support
    }
  })();
}

startLiveUpdateMonitor();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
