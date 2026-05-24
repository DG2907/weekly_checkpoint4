/**
 * Registers the Service Worker for Progressive Web Application capabilities.
 */
export function registerServiceWorker(): void {
  if ('serviceWorker' in navigator) {
    if (import.meta.env.PROD) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/sw.js')
          .then((registration) => {
            console.log('[PWA] ServiceWorker successfully registered with scope: ', registration.scope);
          })
          .catch((error) => {
            console.error('[PWA] ServiceWorker registration failed: ', error);
          });
      });
    } else if (import.meta.env.DEV) {
      // In development, automatically unregister any active service worker
      // to prevent cached TSX/TS files from breaking Vite HMR and causing blank pages!
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        let didUnregister = false;
        for (const registration of registrations) {
          registration.unregister().then((success) => {
            if (success) {
              console.log('[PWA] [DEV] Unregistered active service worker to prevent Vite caching conflicts.');
              didUnregister = true;
            }
          });
        }
        if (didUnregister) {
          // Wait a brief moment and reload to clean the page lifecycle
          setTimeout(() => window.location.reload(), 100);
        }
      });
    }
  }
}

