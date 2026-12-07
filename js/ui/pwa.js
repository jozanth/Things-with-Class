export function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const secure = location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  if (!secure) return;

  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register(new URL('../../sw.js', import.meta.url));
      const showUpdate = (worker) => {
        if (!worker) return;
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.setAttribute('role', 'status');
        toast.innerHTML =
          '<p>Nova versão do laboratório disponível.</p>' +
          '<button class="button button--small button--primary" type="button">Recarregar</button>';
        toast.querySelector('button').addEventListener('click', () => {
          worker.postMessage({ type: 'SKIP_WAITING' });
          toast.remove();
        });
        document.body.appendChild(toast);
      };
      if (registration.waiting && navigator.serviceWorker.controller) showUpdate(registration.waiting);
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdate(worker);
        });
      });
    } catch {
      /* sem service worker a aplicação continua utilizável */
    }
  });

  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    window.location.reload();
  });
}
