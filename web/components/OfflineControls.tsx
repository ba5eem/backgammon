'use client';

import { useEffect, useState } from 'react';

type InstallPrompt = Event & {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

type Status = 'idle' | 'downloading' | 'ready' | 'update' | 'error';

export function OfflineControls() {
  const [status, setStatus] = useState<Status>('idle');
  const [install, setInstall] = useState<InstallPrompt>();
  const [size, setSize] = useState<number>();
  const [supportsOffline, setSupportsOffline] = useState(false);

  useEffect(() => {
    let active = true;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then(registration => {
        if (!active) return;
        setSupportsOffline(true);
        if (registration?.waiting) setStatus('update');
        else if (registration?.active) setStatus('ready');
      }).catch(() => {});
      fetch('/offline-manifest.json').then(response => response.ok ? response.json() : null).then(data => {
        if (active && typeof data?.engineBytes === 'number') setSize(data.engineBytes);
      }).catch(() => {});
    }
    const pending = (event: Event) => {
      event.preventDefault();
      setInstall(event as InstallPrompt);
    };
    window.addEventListener('beforeinstallprompt', pending);
    return () => {
      active = false;
      window.removeEventListener('beforeinstallprompt', pending);
    };
  }, []);

  async function prepare() {
    setStatus('downloading');
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
      if (registration.waiting) { setStatus('update'); return; }
      const observe = (worker: ServiceWorker | null) => {
        if (!worker) return;
        const inspect = () => {
          if (worker.state === 'activated') setStatus('ready');
          if (worker.state === 'installed' && registration.active) setStatus('update');
          if (worker.state === 'redundant') setStatus('error');
        };
        worker.addEventListener('statechange', inspect);
        inspect();
      };
      observe(registration.installing ?? registration.active);
      registration.addEventListener('updatefound', () => observe(registration.installing));
      if (registration.active && !registration.installing) {
        setStatus('ready');
        void registration.update().catch(() => {});
      }
    } catch {
      setStatus('error');
    }
  }

  return (
    <details className="offline-controls">
      <summary>Offline & installation</summary>
      {supportsOffline && (status === 'idle' || status === 'error') && (
        <button type="button" onClick={() => void prepare()}>
          Download for offline play{size ? ` · ${Math.ceil(size / 1_000_000)} MB engine` : ''}
        </button>
      )}
      {install && <button type="button" onClick={async () => {
        await install.prompt();
        await install.userChoice;
        setInstall(undefined);
      }}>Install Matchroom</button>}
      <p aria-live="polite">{
        status === 'downloading' ? 'Downloading game assets…'
          : status === 'ready' ? 'Ready to play offline.'
          : status === 'update' ? 'Update ready. It applies after all Matchroom tabs and windows close.'
          : status === 'error' ? 'The offline download could not finish. Try again while connected.'
          : ''
      }</p>
      <p>On iPhone, open in Safari, tap Share, choose Add to Home Screen, then turn on Open as Web App. On Chrome or Edge, use Install from the browser menu when available.</p>
    </details>
  );
}
