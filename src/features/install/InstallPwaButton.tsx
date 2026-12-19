import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface StandaloneNavigator extends Navigator {
  standalone?: boolean;
}

export function InstallPwaButton() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as StandaloneNavigator).standalone === true;

    if (standalone) setInstalled(true);

    function handleBeforeInstallInstall(event: Event) {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    }

    function handleAppInstalled() {
      setInstalled(true);
      setDeferredPrompt(null);
      setShowInstructions(false);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    setIsIos(
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
    );

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  function handleInstall() {
    setShowInstructions(false);

    if (isIos) {
      setShowInstructions(true);
      return;
    }

    if (deferredPrompt) {
      void deferredPrompt
        .prompt()
        .then(() => deferredPrompt.userChoice)
        .catch(() => {
          // Prompt ditolak atau tidak tersedia; sembunyikan tombol setelah mencoba.
        })
        .finally(() => setDeferredPrompt(null));
    }
  }

  if (installed || (!deferredPrompt && !isIos)) return null;

  return (
    <>
      <button
        className="secondary-button install-button"
        type="button"
        onClick={handleInstall}
      >
        <span aria-hidden="true">⤓</span>{' '}
        {deferredPrompt && !isIos ? 'Pasang aplikasi' : 'Cara pasang'}
      </button>

      {showInstructions && isIos && (
        <div className="install-backdrop" role="presentation">
          <div
            className="install-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-title"
          >
            <div className="install-panel-heading">
              <h2 id="install-title">Pasang ke layar utama</h2>
              <button
                className="text-button"
                type="button"
                onClick={() => setShowInstructions(false)}
              >
                Tutup
              </button>
            </div>
            <ol>
              <li>Buka aplikasi di Safari.</li>
              <li>Ketuk ikon <strong>Share</strong> (kotak dengan panah ke atas).</li>
              <li>Pilih <strong>Tambahkan ke Layar Utama</strong>.</li>
              <li>Ketuk <strong>Tambahkan</strong>, lalu buka aplikasi dari ikonnya.</li>
            </ol>
            <p className="form-hint">
              Setelah terpasang, aplikasi bisa dibuka offline dan muncul seperti aplikasi biasa.
            </p>
          </div>
        </div>
      )}
    </>
  );
}