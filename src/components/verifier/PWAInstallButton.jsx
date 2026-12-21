import { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';

export function PWAInstallButton({ className = '', compact = false }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`vrf-btn vrf-btn-install ${className}`.trim()}
      >
        {compact ? 'Pasang' : 'Pasang Aplikasi'}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={`vrf-btn vrf-btn-install ${className}`.trim()}
        >
          {compact ? 'Pasang' : 'Pasang di iPhone'}
        </button>

        {showGuide && (
          <div className="vrf-modal-backdrop" role="dialog" aria-modal="true" aria-label="Panduan pasang aplikasi">
            <div className="vrf-modal-card">
              <h3 className="vrf-modal-title">Pasang Verifikasi PPDB di iPhone / iPad</h3>
              <p className="vrf-muted" style={{ marginTop: '8px', lineHeight: 1.6 }}>
                1. Ketuk tombol <strong>Bagikan (Share)</strong> di Safari.<br />
                2. Pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.<br />
                3. Ketuk <strong>Tambah</strong> untuk membuka seperti aplikasi.
              </p>
              <button
                type="button"
                className="vrf-btn vrf-btn-primary"
                style={{ width: '100%', marginTop: '16px' }}
                onClick={() => setShowGuide(false)}
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="vrf-offline-banner" role="status" aria-live="polite">
      Sedang offline. Perubahan verifikasi memerlukan koneksi internet (data sensitif tidak disimpan di perangkat).
    </div>
  );
}
